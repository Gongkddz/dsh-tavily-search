// Tavily key storage, rotation and quota-aware cooldown.
//
// Keys live in the DSH credential store under TAVILY_API_KEY (newline separated),
// never in config, logs or the browser. A local state file is used only when the
// host has no credentials service. API responses, the settings bridge and the UI
// only ever receive a short fingerprint and the last four characters.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cooldownDelayFor, createCooldownStore, keyCooldownId, keyFingerprint } from "./cooldown.js";
import { maskKey, normalizeTavilyKey, splitKeys, TavilyError, tavilyRequest, describeTavilyError } from "./tavily.js";

export const TAVILY_ENV = "TAVILY_API_KEY";
export const COOLDOWN_FILE = "tavily-search-cooldowns.json";
export const KEYS_FILE = "tavily-search-keys.json";

export function dshHomeDir() {
  const fromEnv = String(process.env.DSH_HOME ?? "").trim();
  return fromEnv !== "" ? fromEnv : path.join(os.homedir(), ".dsh");
}

function readStateFile(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return splitKeys(parsed?.keys);
  } catch {
    return [];
  }
}

function writeStateFile(file, keys) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify({ version: 1, keys }), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(temp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {}
}

/**
 * Storage adapter. `read()` returns keys in display/rotation order plus where
 * they came from. `write()` keeps the winning layer in sync (the credential
 * store when present, otherwise the private state file).
 */
export function createKeyStore({ getCredentials = () => undefined, statePath = path.join(dshHomeDir(), KEYS_FILE), env = process.env, logger = null } = {}) {
  async function read() {
    const credentials = getCredentials();
    if (credentials && typeof credentials.resolve === "function") {
      try {
        const hit = await credentials.resolve(TAVILY_ENV);
        if (hit && typeof hit.value === "string" && hit.value.trim() !== "") {
          return { keys: splitKeys(hit.value), source: "credentials" };
        }
      } catch (error) {
        logger?.warn?.(`tavily-search: could not read credential ${TAVILY_ENV} (${error?.message ?? error})`);
      }
    }
    const stored = readStateFile(statePath);
    if (stored.length > 0) return { keys: stored, source: "state" };
    const fromEnv = splitKeys(env?.[TAVILY_ENV] ?? "");
    if (fromEnv.length > 0) return { keys: fromEnv, source: "env" };
    return { keys: [], source: "none" };
  }

  async function write(keys) {
    const clean = splitKeys(keys.join("\n"));
    const credentials = getCredentials();
    if (credentials && typeof credentials.set === "function" && typeof credentials.unset === "function") {
      if (clean.length === 0) await credentials.unset(TAVILY_ENV);
      else await credentials.set(TAVILY_ENV, clean.join("\n"));
      return { source: "credentials", keys: clean };
    }
    writeStateFile(statePath, clean);
    return { source: "state", keys: clean };
  }

  async function describe() {
    const current = await read();
    return {
      keys: current.keys.map((key, index) => ({
        id: keyFingerprint(key),
        index: index + 1,
        hint: maskKey(key),
        tail: key.slice(-4),
      })),
      source: current.source,
      // Environment-provided keys are displayable but cannot be edited here.
      editable: current.source === "credentials" || current.source === "state" || (current.source === "none" && true),
      keyCount: current.keys.length,
    };
  }

  return { read, write, describe };
}

export function createTavilyClient({
  getConfig = () => ({}),
  keyStore,
  cooldown = createCooldownStore({ statePath: path.join(dshHomeDir(), COOLDOWN_FILE) }),
  logger = null,
  now = Date.now,
  fetchImpl,
} = {}) {
  let cursor = 0;
  const keyId = (key) => keyCooldownId(TAVILY_ENV, key);

  function cooldownInfo(key) {
    const id = keyId(key);
    return {
      cooling: cooldown.isCooling(id),
      remainingMs: cooldown.remaining(id),
      reason: cooldown.reasonFor(id),
    };
  }

  function noteFailure(key, error) {
    const code = error?.code ?? "error";
    let delay = null;
    if (code === "auth") delay = 6 * 3600_000;
    else if (code === "quota") delay = error.retryAfterMs ?? 45 * 60_000;
    else if (code === "rate_limit") delay = error.retryAfterMs ?? 60_000;
    else if (code === "network" || code === "timeout" || code === "upstream") delay = 60_000;
    else if (code === "bad_request" || code === "aborted") return false;
    else delay = cooldownDelayFor(code, error?.message ?? "");
    if (delay === null || !Number.isFinite(delay)) return false;
    cooldown.set(keyId(key), delay, { reason: String(error?.message ?? code).slice(0, 240), cls: code });
    return true;
  }

  async function requestWithKey(key, path, { method = "POST", body, keyless = false, timeoutMs = 90_000, signal, headers } = {}) {
    const cfg = getConfig() ?? {};
    return await tavilyRequest({
      baseUrl: cfg.tavilyBaseUrl ?? "",
      path,
      method,
      body,
      key,
      keyless: !key && keyless === true,
      timeoutMs,
      signal,
      fetchImpl,
      headers,
    });
  }

  /**
   * Send one request, rotating through usable keys on key-level failures.
   * Search and Extract fall back to Tavily's keyless tier when no key succeeds.
   * Other endpoints require a key.
   */
  async function request(path, body, { method = "POST", keyless = false, timeoutMs = 90_000, signal, headers } = {}) {
    const current = await keyStore.read();
    const keys = current.keys;
    const usable = [];
    let firstUsable = 0;
    for (let i = 0; i < keys.length; i += 1) {
      if (!cooldown.isCooling(keyId(keys[i]))) {
        if (usable.length === 0) firstUsable = i;
        usable.push(keys[i]);
      }
    }
    const ordered = [];
    if (usable.length > 0) {
      const start = Math.max(0, cursor - firstUsable) % usable.length;
      for (let i = 0; i < usable.length; i += 1) ordered.push(usable[(start + i) % usable.length]);
    }

    const failures = [];
    let lastError = null;
    for (const key of ordered) {
      signal?.throwIfAborted?.();
      try {
        const result = await requestWithKey(key, path, { method, body, timeoutMs, signal, headers });
        cooldown.clear(keyId(key));
        cursor = (keys.indexOf(key) + 1) % Math.max(1, keys.length);
        return { data: result, key, keyless: false };
      } catch (error) {
        lastError = error;
        const classCode = error?.code ?? "error";
        if (classCode === "bad_request" || classCode === "aborted") throw error;
        noteFailure(key, error);
        failures.push(describeTavilyError(error));
        logger?.warn?.(`tavily-search: ${keyId(key)} failed (${classCode}); ${ordered.length > 1 ? "trying next key" : "no other key"}: ${error?.message ?? error}`);
      }
    }

    if (keyless === true) {
      try {
        const result = await requestWithKey("", path, { method, body, keyless: true, timeoutMs, signal, headers });
        return { data: result, key: "", keyless: true };
      } catch (error) {
        if (error?.code === "bad_request" || error?.code === "aborted") throw error;
        failures.push(`keyless: ${describeTavilyError(error)}`);
        lastError = error;
      }
    }

    if (ordered.length === 0 && keys.length > 0) {
      throw new TavilyError("所有 Tavily Key 都在冷却中（额度耗尽或连续失败），可稍后重试或更换 Key。", { code: "quota" });
    }
    if (lastError) {
      const summary = failures.length > 0 ? failures.join("；") : describeTavilyError(lastError);
      throw new TavilyError(summary, { code: lastError.code ?? "error", status: lastError.status ?? 0, retryAfterMs: lastError.retryAfterMs ?? null });
    }
    throw new TavilyError("还没有添加 Tavily API Key，请到插件设置中添加。", { code: "no_keys" });
  }

  /** Verify a candidate key with the read-only /usage endpoint without spending credits. */
  async function verifyKey(key) {
    const data = await requestWithKey(key, "/usage", { method: "GET", timeoutMs: 15_000 });
    return data;
  }

  return { request, requestWithKey, verifyKey, cooldownInfo, cooldown, keyId };
}

/** Add a key after validating it against /usage; deduplicates and clears old cooldown. */
export async function addKey({ keyStore, client, rawKey }) {
  const checked = normalizeTavilyKey(rawKey);
  if (!checked.ok) return { ok: false, code: "invalid-key", message: checked.reason };
  const current = await keyStore.read();
  if (current.source === "env") {
    return { ok: false, code: "read-only", message: "当前 Key 来自环境变量 TAVILY_API_KEY，不能在设置页里修改；请先移除该环境变量。" };
  }
  if (current.keys.includes(checked.key)) {
    return { ok: false, code: "duplicate", message: "这条 Key 已经添加过了" };
  }
  let usage;
  try {
    usage = await client.verifyKey(checked.key);
  } catch (error) {
    const code = error?.code ?? "error";
    const message =
      code === "auth"
        ? "Tavily 不接受这条 Key（401/403），请检查是否复制完整或已被撤销。"
        : code === "network" || code === "timeout"
          ? `无法连接 Tavily 验证这条 Key：${error?.message ?? error}`
          : `验证 Key 失败：${describeTavilyError(error)}`;
    return { ok: false, code, message };
  }
  const next = [...current.keys, checked.key];
  try {
    await keyStore.write(next);
  } catch (error) {
    return { ok: false, code: "write-failed", message: `保存 Key 失败：${error?.message ?? error}` };
  }
  try {
    client.cooldown.clear(client.keyId(checked.key));
  } catch {}
  return { ok: true, added: { id: keyFingerprint(checked.key), hint: maskKey(checked.key), index: next.length }, usage };
}

export async function removeKey({ keyStore, rawId }) {
  const id = String(rawId ?? "").trim();
  if (id === "") return { ok: false, code: "invalid-id", message: "缺少要删除的 Key 标识" };
  const current = await keyStore.read();
  if (current.source === "env") {
    return { ok: false, code: "read-only", message: "当前 Key 来自环境变量 TAVILY_API_KEY，不能在设置页里删除。" };
  }
  const kept = current.keys.filter((key) => keyFingerprint(key) !== id);
  if (kept.length === current.keys.length) return { ok: false, code: "not-found", message: "这条 Key 已经不存在了" };
  try {
    await keyStore.write(kept);
  } catch (error) {
    return { ok: false, code: "write-failed", message: `删除 Key 失败：${error?.message ?? error}` };
  }
  return { ok: true, removed: id, remaining: kept.length };
}
