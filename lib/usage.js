// Tavily key allowance snapshots.
//
// The search path deliberately consumes a key, so the settings page must never
// use /search to discover the free allowance. Tavily exposes a separate read-only
// GET /usage endpoint with account and per-key counters. Calling it after every
// page open would still be noisy, so snapshots live on disk and every key gets
// its own refresh deadline. The cache stores fingerprints and usage counters,
// never an API key.
import fs from "node:fs";
import path from "node:path";
import { keyFingerprint } from "./cooldown.js";
import { proxyFetch } from "./vendor/proxy_fetch.js";

export const TAVILY_USAGE_TTL_MS = 6 * 60 * 60 * 1000;
export const TAVILY_USAGE_MIN_REFRESH_MS = 5 * 60 * 1000;
export const TAVILY_USAGE_ERROR_RETRY_MS = 15 * 60 * 1000;
export const TAVILY_USAGE_CACHE_FILE = "tavily-search-usage.json";
export const TAVILY_USAGE_URL = "https://api.tavily.com/usage";

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** Convert a configured search base URL to the corresponding usage URL. */
export function tavilyUsageEndpoint(baseUrl = "") {
  const raw = String(baseUrl ?? "").trim();
  if (raw === "") return TAVILY_USAGE_URL;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Tavily endpoint is invalid");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Tavily endpoint must be http(s)");
  }
  url.search = "";
  url.hash = "";
  let pathname = url.pathname.replace(/\/+$/, "");
  if (pathname.endsWith("/search")) pathname = pathname.slice(0, -"/search".length);
  if (!pathname.endsWith("/usage")) pathname = `${pathname}/usage`;
  url.pathname = pathname === "" ? "/usage" : pathname;
  return url.toString().replace(/\/$/, "");
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function optionalText(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Normalize the official /usage response. The product shows the account's
 * monthly plan allowance, so that value wins when present (the usual free
 * tier has key.limit = null and plan_limit = 1000). A per-key limit is only a
 * fallback for responses that do not expose a plan quota.
 */
export function normalizeTavilyUsage(payload, now = Date.now()) {
  const key = payload && typeof payload === "object" ? payload.key ?? {} : {};
  const account = payload && typeof payload === "object" ? payload.account ?? {} : {};
  const keyUsage = finiteNumber(key.usage);
  const keyLimit = finiteNumber(key.limit);
  const planUsage = finiteNumber(account.plan_usage);
  const planLimit = finiteNumber(account.plan_limit);
  const keyRemaining = keyUsage !== null && keyLimit !== null ? keyLimit - keyUsage : null;
  const accountRemaining = planUsage !== null && planLimit !== null ? planLimit - planUsage : null;

  if ([keyUsage, keyLimit, planUsage, planLimit].every((value) => value === null)) {
    throw new Error("Tavily usage response has no usage figures");
  }

  let remainingScope = null;
  let usage = null;
  let limit = null;
  let remaining = null;
  if (accountRemaining !== null) {
    remainingScope = "account";
    usage = planUsage;
    limit = planLimit;
    remaining = accountRemaining;
  } else if (keyRemaining !== null) {
    remainingScope = "key";
    usage = keyUsage;
    limit = keyLimit;
    remaining = keyRemaining;
  }

  return {
    checkedAt: now,
    keyUsage,
    keyLimit,
    keyRemaining,
    accountUsage: planUsage,
    accountLimit: planLimit,
    accountRemaining,
    plan: optionalText(account.current_plan),
    paygoUsage: finiteNumber(account.paygo_usage),
    paygoLimit: finiteNumber(account.paygo_limit),
    usage,
    limit,
    remaining,
    remainingScope,
    exhausted: remaining !== null && remaining <= 0,
  };
}

function usageError(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
}

function retryAfterMs(response, nowMs = Date.now()) {
  let raw;
  try {
    raw = response?.headers?.get?.("retry-after");
  } catch {
    return null;
  }
  if (raw === null || raw === undefined || raw === "") return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const at = Date.parse(String(raw));
  if (Number.isFinite(at)) return Math.max(0, at - nowMs);
  return null;
}

async function queryOne(key, { endpoint, fetchImpl, timeoutMs, now }) {
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "GET",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${key}`,
        "user-agent": "deepseek-harness/tavily-search",
      },
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw usageError("network", `Tavily usage request failed: ${error?.message ?? String(error)}`);
  }

  if (!response?.ok) {
    const status = Number(response?.status ?? 0);
    const code = status === 401 || status === 403
      ? "auth"
      : status === 429
        ? "rate-limit"
        : status === 432
          ? "quota"
          : status >= 500
            ? "upstream"
            : "http";
    const retry = retryAfterMs(response, now());
    throw usageError(code, `Tavily usage API returned HTTP ${status}`, {
      httpStatus: status,
      ...(retry !== null ? { retryAfterMs: retry } : {}),
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw usageError("invalid-response", "Tavily usage API returned invalid JSON");
  }
  try {
    return normalizeTavilyUsage(payload, now());
  } catch (error) {
    throw usageError("invalid-response", error?.message ?? String(error));
  }
}

function keyList(keys) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(keys) ? keys : []) {
    const key = String(raw ?? "").trim();
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function keyTail(key) {
  return key.length >= 4 ? key.slice(-4) : "";
}

function errorRetryMs(error, { ttlMs, minRefreshMs }) {
  let delay;
  if (error?.code === "auth") delay = ttlMs;
  else if (error?.code === "rate-limit" || error?.code === "quota") delay = error?.retryAfterMs ?? 30 * MINUTE_MS;
  else delay = TAVILY_USAGE_ERROR_RETRY_MS;
  return Math.max(minRefreshMs, Math.min(ttlMs, Number.isFinite(delay) ? delay : TAVILY_USAGE_ERROR_RETRY_MS));
}

async function runWithConcurrency(items, limit, run) {
  let next = 0;
  const workers = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    for (;;) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      await run(items[index], index);
    }
  });
  await Promise.all(workers);
}

/**
 * Disk-backed Tavily usage cache. `getUsage()` returns cached snapshots plus
 * any due refreshes; it never polls in the background.
 */
export function createTavilyUsageService({
  statePath = null,
  now = Date.now,
  ttlMs = TAVILY_USAGE_TTL_MS,
  minRefreshMs = TAVILY_USAGE_MIN_REFRESH_MS,
  fetchImpl = proxyFetch,
  timeoutMs = 12_000,
  logger = null,
  concurrency = 2,
} = {}) {
  const records = new Map();
  const inFlight = new Map();
  let loaded = false;

  const load = () => {
    if (loaded) return;
    loaded = true;
    if (statePath === null) return;
    try {
      const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
      if (parsed?.version !== 1 || parsed.records === null || typeof parsed.records !== "object") return;
      for (const [id, entry] of Object.entries(parsed.records)) {
        if (entry === null || typeof entry !== "object") continue;
        records.set(id, {
          hint: typeof entry.hint === "string" ? entry.hint : "",
          data: entry.data && typeof entry.data === "object" ? entry.data : null,
          error: entry.error && typeof entry.error === "object" ? entry.error : null,
          checkedAt: finiteNumber(entry.checkedAt),
          lastAttemptAt: finiteNumber(entry.lastAttemptAt),
          nextAutoAt: finiteNumber(entry.nextAutoAt),
          nextManualAt: finiteNumber(entry.nextManualAt),
        });
      }
    } catch {
      // A missing or corrupt cache means "no snapshots yet".
    }
  };

  const persist = () => {
    if (statePath === null) return;
    try {
      fs.mkdirSync(path.dirname(statePath), { recursive: true });
      const temp = `${statePath}.${process.pid}.tmp`;
      const body = Object.fromEntries(records.entries());
      fs.writeFileSync(temp, JSON.stringify({ version: 1, savedAt: now(), records: body }), "utf8");
      fs.renameSync(temp, statePath);
    } catch (error) {
      logger?.warn?.(`tavily-search: could not persist Tavily usage (${error?.message ?? error})`);
    }
  };

  const refreshOne = async (key, endpoint) => {
    const id = keyFingerprint(key);
    const previous = records.get(id);
    try {
      const data = await queryOne(key, { endpoint, fetchImpl, timeoutMs, now });
      const checkedAt = now();
      records.set(id, {
        hint: keyTail(key),
        data,
        error: null,
        checkedAt,
        lastAttemptAt: checkedAt,
        nextAutoAt: checkedAt + ttlMs,
        nextManualAt: checkedAt + minRefreshMs,
      });
    } catch (error) {
      const at = now();
      const retry = errorRetryMs(error, { ttlMs, minRefreshMs });
      records.set(id, {
        hint: keyTail(key),
        data: previous?.data ?? null,
        error: {
          code: String(error?.code ?? "network"),
          message: String(error?.message ?? error).slice(0, 240),
          at,
        },
        checkedAt: previous?.checkedAt ?? null,
        lastAttemptAt: at,
        nextAutoAt: at + retry,
        nextManualAt: at + retry,
      });
    }
  };

  const snapshot = (keys, { refreshed, throttled }) => {
    const stamp = now();
    const items = keys.map((key, index) => {
      const id = keyFingerprint(key);
      const entry = records.get(id);
      return {
        id,
        label: `Key ${index + 1}`,
        hint: entry?.hint || keyTail(key),
        data: entry?.data ?? null,
        error: entry?.error ?? null,
        checkedAt: entry?.checkedAt ?? null,
        lastAttemptAt: entry?.lastAttemptAt ?? null,
        nextAutoAt: entry?.nextAutoAt ?? null,
        nextManualAt: entry?.nextManualAt ?? null,
      };
    });
    const known = items.filter((item) => item.data !== null);
    const quotaKnown = known.filter((item) => Number.isFinite(item.data.remaining));
    const updatedAt = Math.max(0, ...known.map((item) => item.checkedAt ?? 0));
    const lastAttemptAt = Math.max(0, ...items.map((item) => item.lastAttemptAt ?? 0));
    const allAutoTimes = items.map((item) => item.nextAutoAt);
    const allManualTimes = items.map((item) => item.nextManualAt);
    return {
      configured: items.length > 0,
      keys: items,
      summary: {
        keyCount: items.length,
        checkedCount: known.length,
        quotaKnown: quotaKnown.length,
        totalRemaining: quotaKnown.length === 0
          ? null
          : quotaKnown.reduce((sum, item) => sum + Math.max(0, item.data.remaining), 0),
        totalLimit: quotaKnown.length === 0
          ? null
          : quotaKnown.reduce((sum, item) => sum + (item.data.limit ?? 0), 0),
        exhaustedCount: known.filter((item) => item.data.exhausted === true).length,
        errorCount: items.filter((item) => item.error !== null).length,
      },
      updatedAt: updatedAt > 0 ? updatedAt : null,
      lastAttemptAt: lastAttemptAt > 0 ? lastAttemptAt : null,
      nextAutoRefreshAt: items.length > 0 && allAutoTimes.every(Number.isFinite) ? Math.min(...allAutoTimes) : stamp,
      nextManualRefreshAt: items.length > 0 && allManualTimes.every(Number.isFinite) ? Math.max(...allManualTimes) : null,
      refreshed,
      throttled,
      ttlMs,
      minRefreshMs,
    };
  };

  const getUsage = async ({ keys = [], baseUrl = "", refresh = false } = {}) => {
    load();
    const currentKeys = keyList(keys);
    if (currentKeys.length === 0) return snapshot([], { refreshed: false, throttled: false });
    const endpoint = tavilyUsageEndpoint(baseUrl);
    const stamp = now();
    const due = [];
    for (const key of currentKeys) {
      const entry = records.get(keyFingerprint(key));
      if (entry === undefined) {
        due.push(key);
        continue;
      }
      const allowAt = refresh === true ? entry.nextManualAt : entry.nextAutoAt;
      if (!Number.isFinite(allowAt) || stamp >= allowAt) due.push(key);
    }

    if (due.length > 0) {
      await runWithConcurrency(due, concurrency, async (key) => {
        const id = keyFingerprint(key);
        let work = inFlight.get(id);
        if (work === undefined) {
          work = refreshOne(key, endpoint).finally(() => inFlight.delete(id));
          inFlight.set(id, work);
        }
        await work;
      });
      persist();
    }

    return snapshot(currentKeys, {
      refreshed: due.length > 0,
      throttled: refresh === true && due.length === 0,
    });
  };

  return { getUsage };
}
