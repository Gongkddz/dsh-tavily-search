// Minimal, dependency-free Tavily REST client.
// Docs: https://docs.tavily.com/documentation/api-reference
// Covers /search, /extract, /crawl, /map, /research, /research/{id}, /usage.
import { proxyFetch } from "./vendor/proxy_fetch.js";
import { stripLoneSurrogates } from "./vendor/safe_text.js";

export const TAVILY_DEFAULT_BASE = "https://api.tavily.com";

export class TavilyError extends Error {
  constructor(message, { code = "error", status = 0, retryAfterMs = null, details = "" } = {}) {
    super(message);
    this.name = "TavilyError";
    this.code = code;
    this.status = status;
    this.httpStatus = status;
    this.retryAfterMs = retryAfterMs;
    this.details = details;
  }
}

/** Normalize a configured base URL. An empty value means the official endpoint. */
export function tavilyBaseUrl(value = "") {
  const raw = String(value ?? "").trim();
  if (raw === "") return TAVILY_DEFAULT_BASE;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new TavilyError("Tavily endpoint is invalid", { code: "config" });
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new TavilyError("Tavily endpoint must be http(s)", { code: "config" });
  }
  url.search = "";
  url.hash = "";
  let path = url.pathname.replace(/\/+$/, "");
  for (const suffix of ["/search", "/extract", "/crawl", "/map", "/research", "/usage"]) {
    if (path.endsWith(suffix)) path = path.slice(0, -suffix.length);
    else if (suffix === "/research" && /\/research\/[^/]+$/.test(path)) path = path.replace(/\/research\/[^/]+$/, "");
  }
  url.pathname = path === "" ? "/" : path;
  return url.toString().replace(/\/+$/, "");
}

export function tavilyEndpoint(baseUrl, path) {
  const base = tavilyBaseUrl(baseUrl);
  const clean = "/" + String(path).replace(/^\/+/, "");
  return base + clean;
}

export function retryAfterMsFrom(response, now = Date.now()) {
  let raw;
  try {
    raw = response?.headers?.get?.("retry-after");
  } catch {
    return null;
  }
  if (raw === null || raw === undefined || raw === "") return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 24 * 3600 * 1000);
  const at = Date.parse(String(raw));
  if (Number.isFinite(at)) return Math.max(0, Math.min(at - now, 24 * 3600 * 1000));
  return null;
}

/** Map Tavily HTTP responses onto the failure classes the key pool acts on. */
export function classifyTavilyStatus(status, details = "") {
  const text = String(details ?? "");
  if (status === 401 || status === 403) return "auth";
  // Tavily uses 432 for "exceeds your plan's set usage limit".
  if (status === 432 || status === 402) return "quota";
  if (status === 429) return /usage limit|credits?|quota|plan/i.test(text) ? "quota" : "rate_limit";
  if (status === 400 || status === 404 || status === 422) return "bad_request";
  if (status >= 500) return "upstream";
  return "http";
}

function extractErrorDetail(text) {
  const raw = String(text ?? "").trim();
  if (raw === "") return "";
  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.detail;
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
      return String(detail.error ?? detail.message ?? JSON.stringify(detail));
    }
    return String(parsed?.error ?? parsed?.message ?? raw);
  } catch {
    return raw;
  }
}

function abortSignal(signal, timeoutMs) {
  const parts = [];
  if (signal !== undefined) parts.push(signal);
  if (Number.isFinite(timeoutMs) && timeoutMs > 0) parts.push(AbortSignal.timeout(timeoutMs));
  return parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : AbortSignal.any(parts);
}

/** One HTTP request. Key selection / rotation lives in lib/keys.js. */
export async function tavilyRequest({
  baseUrl = "",
  path,
  method = "POST",
  body,
  key = "",
  keyless = false,
  timeoutMs = 60_000,
  signal,
  fetchImpl = proxyFetch,
  headers = {},
  userAgent = "deepseek-harness/tavily-search",
}) {
  const url = tavilyEndpoint(baseUrl, path);
  const requestHeaders = {
    accept: "application/json",
    "user-agent": userAgent,
    ...headers,
  };
  if (key) requestHeaders.authorization = `Bearer ${key}`;
  else if (keyless) requestHeaders["x-tavily-access-mode"] = "keyless";
  let payload;
  if (body !== undefined) {
    requestHeaders["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetchImpl(url, {
      method,
      headers: requestHeaders,
      ...(payload !== undefined ? { body: payload } : {}),
      signal: abortSignal(signal, timeoutMs),
      redirect: "error",
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    const timeout = error?.name === "TimeoutError" || error?.name === "AbortError";
    throw new TavilyError(`Tavily request failed: ${error?.message ?? String(error)}`, {
      code: timeout ? "timeout" : "network",
    });
  }

  const text = await response.text().catch(() => "");
  if (!response.ok) {
    const status = Number(response.status ?? 0);
    const detail = extractErrorDetail(text).slice(0, 600);
    const code = classifyTavilyStatus(status, detail);
    const retryAfterMs = retryAfterMsFrom(response);
    const message =
      status === 401
        ? "Tavily rejected this API key (HTTP 401). Check the key and try again."
        : status === 403
          ? "Tavily refused this API key (HTTP 403)."
          : status === 432
            ? "Tavily plan allowance is exhausted (HTTP 432)."
            : status === 429
              ? "Tavily rate limit (HTTP 429)."
              : `Tavily API error (HTTP ${status})${detail ? `: ${detail}` : ""}`;
    throw new TavilyError(message, { code, status, retryAfterMs, details: detail });
  }

  if (text.trim() === "") return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new TavilyError("Tavily returned invalid JSON", { code: "invalid_response", status: response.status });
  }
}

/** Friendly text for a failure, safe to show in chat and settings. */
export function describeTavilyError(error) {
  if (!error) return "Tavily request failed";
  const code = error.code ?? "error";
  const labels = {
    auth: "API Key 无效或没有权限",
    quota: "额度已耗尽",
    rate_limit: "请求过于频繁",
    bad_request: "请求参数有误",
    upstream: "Tavily 服务暂时不可用",
    network: "网络请求失败",
    timeout: "请求超时",
    invalid_response: "Tavily 返回了无法解析的响应",
    no_keys: "没有可用的 Tavily Key",
    aborted: "请求已取消",
  };
  const label = labels[code] ?? "请求失败";
  const details = String(error.details ?? "").trim();
  const base = String(error.message ?? error);
  const message = details && !base.includes(details) ? `${base} (${details.slice(0, 200)})` : base;
  return `${label}：${stripLoneSurrogates(message)}`;
}

/** Validate the shape of a Tavily API key before it is stored. */
export function normalizeTavilyKey(raw) {
  let key = String(raw ?? "").trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1).trim();
  }
  key = key.replace(/^Bearer\s+/i, "").trim();
  if (key === "") return { ok: false, reason: "请粘贴 Tavily API Key" };
  if (/\s/.test(key)) return { ok: false, reason: "Key 中不应包含空格或换行；一次只添加一条" };
  if (key.length < 12 || key.length > 200) return { ok: false, reason: "Key 长度不正确，请检查是否复制完整" };
  if (!/^[A-Za-z0-9._-]+$/.test(key)) return { ok: false, reason: "Key 含有无法识别的字符，请检查是否复制完整" };
  return { ok: true, key };
}

/** Split a multi-key value: newlines, commas, semicolons and whitespace all work. */
export function splitKeys(raw) {
  const out = [];
  const seen = new Set();
  for (const part of String(raw ?? "").split(/[\s,;]+/)) {
    const key = part.trim();
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

export function maskKey(key) {
  const text = String(key ?? "");
  return text.length >= 4 ? `····${text.slice(-4)}` : "····";
}
