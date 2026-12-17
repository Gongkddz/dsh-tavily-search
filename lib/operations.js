// All Tavily-backed operations used by the DSH web providers and extra tools.
// Keeping them here makes the provider adapter thin and the tools testable
// without a running DSH host.
import { assertPublicUrl } from "./vendor/ssrf.js";
import { stripLoneSurrogates, truncateText } from "./vendor/safe_text.js";
import { describeTavilyError, TavilyError } from "./tavily.js";

const DEPTHS = new Set(["basic", "advanced", "fast", "ultra-fast"]);
const TOPICS = new Set(["general", "news", "finance"]);
const EXTRACT_DEPTHS = new Set(["basic", "advanced"]);
const RESEARCH_MODELS = new Set(["auto", "mini", "pro"]);
const CITATION_FORMATS = new Set(["numbered", "mla", "apa", "chicago"]);

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stringList(value, max = 30) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => cleanString(item)).filter(Boolean))].slice(0, max);
}

function positiveInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function pickDefined(object) {
  const out = {};
  for (const [key, value] of Object.entries(object)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

function cleanText(value, max = 100_000) {
  const text = stripLoneSurrogates(String(value ?? ""));
  return text.length > max ? text.slice(0, max) : text;
}

function usageOf(payload) {
  const credits = payload && typeof payload === "object" ? payload.usage?.credits ?? payload.credits : null;
  return typeof credits === "number" && Number.isFinite(credits) ? credits : null;
}

export function normalizeSearchResponse(payload, requested = {}) {
  const data = payload && typeof payload === "object" ? payload : {};
  const results = Array.isArray(data.results) ? data.results : [];
  const sources = results
    .filter((r) => r && typeof r.url === "string" && r.url !== "")
    .map((r) => ({
      url: r.url,
      ...(typeof r.title === "string" && r.title ? { title: r.title } : {}),
      ...(typeof r.content === "string" && r.content ? { snippet: cleanText(r.content, 1200) } : {}),
      ...(typeof r.raw_content === "string" && r.raw_content ? { summary: cleanText(r.raw_content, 12_000) } : {}),
      ...(typeof r.published_date === "string" && r.published_date ? { publishedAt: r.published_date } : {}),
      ...(typeof r.score === "number" && Number.isFinite(r.score) ? { score: r.score } : {}),
    }));
  const answer = typeof data.answer === "string" && data.answer.trim() !== "" ? cleanText(data.answer, 20_000) : "";
  return {
    answer,
    sources,
    results: sources.map(({ score, ...rest }) => rest),
    raw: data,
    usage: usageOf(data),
    responseTime: typeof data.response_time === "number" ? data.response_time : null,
    requestId: typeof data.request_id === "string" ? data.request_id : "",
    requested,
  };
}

export function normalizeExtractResponse(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  const results = (Array.isArray(data.results) ? data.results : [])
    .filter((r) => r && typeof r === "object")
    .map((r) => ({
      url: typeof r.url === "string" ? r.url : "",
      content: typeof r.raw_content === "string" ? cleanText(r.raw_content, 120_000) : "",
      ...(Array.isArray(r.images) && r.images.length > 0 ? { images: r.images.filter((x) => typeof x === "string") } : {}),
      ...(typeof r.favicon === "string" && r.favicon ? { favicon: r.favicon } : {}),
      ...(typeof r.published_date === "string" && r.published_date ? { publishedDate: r.published_date } : {}),
    }));
  const failed = (Array.isArray(data.failed_results) ? data.failed_results : []).map((r) => ({
    url: typeof r?.url === "string" ? r.url : "",
    error: typeof r?.error === "string" ? r.error : "extract failed",
  }));
  return { results, failed, usage: usageOf(data), responseTime: typeof data.response_time === "number" ? data.response_time : null };
}

export function normalizeCrawlResponse(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  const results = (Array.isArray(data.results) ? data.results : [])
    .filter((r) => r && typeof r === "object")
    .map((r) => ({
      url: typeof r.url === "string" ? r.url : "",
      content: typeof r.raw_content === "string" ? cleanText(r.raw_content, 120_000) : "",
    }));
  const failed = (Array.isArray(data.failed_results) ? data.failed_results : []).map((r) => ({
    url: typeof r?.url === "string" ? r.url : "",
    error: typeof r?.error === "string" ? r.error : "crawl failed",
  }));
  return {
    baseUrl: typeof data.base_url === "string" ? data.base_url : "",
    results,
    failed,
    usage: usageOf(data),
    responseTime: typeof data.response_time === "number" ? data.response_time : null,
    requestId: typeof data.request_id === "string" ? data.request_id : "",
  };
}

export function normalizeMapResponse(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  return {
    baseUrl: typeof data.base_url === "string" ? data.base_url : "",
    urls: (Array.isArray(data.results) ? data.results : []).filter((u) => typeof u === "string" && u !== ""),
    usage: usageOf(data),
    responseTime: typeof data.response_time === "number" ? data.response_time : null,
    requestId: typeof data.request_id === "string" ? data.request_id : "",
  };
}

export function createOperations({ getConfig, client, keyStore, usageService, localFetcher, logger, now = Date.now }) {
  const cfg = () => getConfig() ?? {};

  async function rawSearch(params = {}, signal) {
    const c = cfg();
    const query = cleanString(params.query);
    if (query === "") throw new TavilyError("query is required", { code: "bad_request" });
    const base = positiveInt(c.maxResults, 5, 1, 20);
    const advanced = c.advancedSearch === true;
    const depth = DEPTHS.has(params.search_depth) ? params.search_depth : advanced ? "advanced" : "basic";
    const defaultMax = advanced ? Math.min(20, base * 2) : base;
    const max = positiveInt(params.max_results, defaultMax, 1, 20);
    let timeRange = cleanString(params.time_range);
    if (!["day", "week", "month", "year"].includes(timeRange)) timeRange = "";
    const body = pickDefined({
      query,
      search_depth: depth,
      max_results: max,
      topic: TOPICS.has(params.topic) ? params.topic : "general",
      time_range: timeRange || undefined,
      start_date: cleanString(params.start_date) || undefined,
      end_date: cleanString(params.end_date) || undefined,
      include_answer:
        params.include_answer !== undefined ? params.include_answer === true || ["basic", "advanced"].includes(params.include_answer) ? params.include_answer : false : c.includeAnswer === true,
      include_raw_content:
        params.include_raw_content !== undefined
          ? params.include_raw_content === true || ["markdown", "text"].includes(params.include_raw_content)
            ? params.include_raw_content
            : false
          : c.includeRawContent === true,
      include_domains: stringList(params.include_domains),
      exclude_domains: stringList(params.exclude_domains),
      include_published_date: params.include_published_date === true || params.topic === "news" ? true : undefined,
      include_usage: true,
      chunks_per_source:
        depth === "advanced" || depth === "basic" || depth === "fast"
          ? positiveInt(params.chunks_per_source, 3, 1, 3)
          : undefined,
      country: cleanString(params.country) || undefined,
      language: cleanString(params.language) || undefined,
      filter_by_language: params.filter_by_language === true ? true : undefined,
      exact_match: params.exact_match === true ? true : undefined,
      auto_parameters: params.auto_parameters === true ? true : undefined,
      safe_search: params.safe_search === true ? true : undefined,
      include_images: params.include_images === true ? true : undefined,
      include_image_descriptions: params.include_image_descriptions === true ? true : undefined,
      include_favicon: params.include_favicon === true ? true : undefined,
      max_age_hours: params.max_age_hours !== undefined ? Math.round(Number(params.max_age_hours)) : undefined,
    });
    if (body.topic !== "news" && body.include_published_date === undefined && c.includePublishedDate === true) {
      body.include_published_date = true;
    }
    const response = await client.request("/search", body, {
      keyless: c.keylessFallback !== false,
      timeoutMs: positiveInt(c.searchTimeoutMs, 45_000, 5_000, 180_000),
      signal,
    });
    return {
      ...normalizeSearchResponse(response.data, { query, search_depth: depth, max_results: max, topic: body.topic }),
      keyless: response.keyless === true,
      keyHint: response.key ? `····${response.key.slice(-4)}` : "",
    };
  }

  async function searchForWeb(request = {}, signal) {
    const c = cfg();
    const base = positiveInt(c.maxResults, 5, 1, 20);
    const cap = Number.isFinite(Number(request.maxResults)) ? Math.max(1, Math.round(Number(request.maxResults))) : null;
    const wanted = c.advancedSearch === true ? base * 2 : base;
    const max = Math.min(wanted, cap ?? wanted, 20);
    const result = await rawSearch({ query: request.query, max_results: max }, signal);
    return {
      ...(result.answer ? { content: result.answer } : {}),
      // DSH's WebSearchSource shape is closed to url/title/snippet/summary/publishedAt.
      sources: result.sources.map((s) => ({
        url: s.url,
        ...(s.title ? { title: s.title } : {}),
        ...(s.snippet ? { snippet: s.snippet } : {}),
        ...(s.summary ? { summary: s.summary } : {}),
        ...(s.publishedAt ? { publishedAt: s.publishedAt } : {}),
      })),
      truncated: result.sources.length < result.results.length,
      _meta: { keyless: result.keyless, keyHint: result.keyHint, depth: result.requested.search_depth, usage: result.usage },
    };
  }

  async function extract(urls, options = {}, signal) {
    const list = stringList(Array.isArray(urls) ? urls : urls ? [urls] : [], 20);
    if (list.length === 0) throw new TavilyError("urls is required (1–20 URLs)", { code: "bad_request" });
    const c = cfg();
    const depth = EXTRACT_DEPTHS.has(options.extract_depth) ? options.extract_depth : c.extractDepth === "advanced" ? "advanced" : "basic";
    const query = cleanString(options.query);
    const body = pickDefined({
      urls: list,
      query: query || undefined,
      chunks_per_source: query ? positiveInt(options.chunks_per_source, 3, 1, 5) : undefined,
      extract_depth: depth,
      format: options.format === "text" ? "text" : "markdown",
      include_images: options.include_images === true ? true : undefined,
      include_favicon: options.include_favicon === true ? true : undefined,
      include_published_date: options.include_published_date === true ? true : undefined,
      timeout: options.timeout !== undefined ? positiveInt(options.timeout, 30, 1, 60) : undefined,
      include_usage: true,
    });
    const response = await client.request("/extract", body, {
      keyless: c.keylessFallback !== false,
      timeoutMs: positiveInt(c.extractTimeoutMs, 90_000, 10_000, 240_000),
      signal,
    });
    return { ...normalizeExtractResponse(response.data), keyless: response.keyless === true, keyHint: response.key ? `····${response.key.slice(-4)}` : "", extractDepth: depth };
  }

  async function crawl(options = {}, signal) {
    const c = cfg();
    const url = cleanString(options.url);
    if (url === "") throw new TavilyError("url is required", { code: "bad_request" });
    const body = pickDefined({
      url,
      instructions: cleanString(options.instructions) || undefined,
      chunks_per_source: options.chunks_per_source !== undefined ? positiveInt(options.chunks_per_source, 3, 1, 5) : undefined,
      max_depth: options.max_depth !== undefined ? positiveInt(options.max_depth, 1, 1, 5) : undefined,
      max_breadth: options.max_breadth !== undefined ? positiveInt(options.max_breadth, 20, 1, 100) : undefined,
      limit: options.limit !== undefined ? positiveInt(options.limit, 10, 1, 50) : 10,
      select_paths: stringList(options.select_paths, 20),
      select_domains: stringList(options.select_domains, 20),
      exclude_paths: stringList(options.exclude_paths, 20),
      exclude_domains: stringList(options.exclude_domains, 20),
      allow_external: options.allow_external === true ? true : undefined,
      include_images: options.include_images === true ? true : undefined,
      extract_depth: EXTRACT_DEPTHS.has(options.extract_depth) ? options.extract_depth : c.extractDepth === "advanced" ? "advanced" : "basic",
      format: options.format === "text" ? "text" : "markdown",
      include_favicon: options.include_favicon === true ? true : undefined,
      timeout: options.timeout !== undefined ? positiveInt(options.timeout, 60, 10, 150) : undefined,
      include_usage: true,
    });
    const response = await client.request("/crawl", body, {
      timeoutMs: positiveInt(c.crawlTimeoutMs, 180_000, 20_000, 300_000),
      signal,
    });
    return { ...normalizeCrawlResponse(response.data), keyHint: response.key ? `····${response.key.slice(-4)}` : "" };
  }

  async function map(options = {}, signal) {
    const c = cfg();
    const url = cleanString(options.url);
    if (url === "") throw new TavilyError("url is required", { code: "bad_request" });
    const body = pickDefined({
      url,
      instructions: cleanString(options.instructions) || undefined,
      max_depth: options.max_depth !== undefined ? positiveInt(options.max_depth, 1, 1, 5) : undefined,
      max_breadth: options.max_breadth !== undefined ? positiveInt(options.max_breadth, 20, 1, 100) : undefined,
      limit: options.limit !== undefined ? positiveInt(options.limit, 50, 1, 200) : 50,
      select_paths: stringList(options.select_paths, 20),
      select_domains: stringList(options.select_domains, 20),
      exclude_paths: stringList(options.exclude_paths, 20),
      exclude_domains: stringList(options.exclude_domains, 20),
      allow_external: options.allow_external === true ? true : undefined,
      timeout: options.timeout !== undefined ? positiveInt(options.timeout, 30, 10, 150) : undefined,
      include_usage: true,
    });
    const response = await client.request("/map", body, {
      timeoutMs: positiveInt(c.mapTimeoutMs, 120_000, 20_000, 180_000),
      signal,
    });
    return { ...normalizeMapResponse(response.data), keyHint: response.key ? `····${response.key.slice(-4)}` : "" };
  }

  function sanitizeResearchSchema(schema) {
    if (!schema || typeof schema !== "object" || Array.isArray(schema)) return undefined;
    if (schema.type !== "object") return undefined;
    return schema;
  }

  async function research(options = {}, signal) {
    const c = cfg();
    if (c.researchEnabled !== true) {
      throw new TavilyError("Tavily 深度研究已在设置里关闭。请先在插件设置中打开「深度研究」再调用。", { code: "disabled" });
    }
    const input = cleanString(options.input);
    if (input === "") throw new TavilyError("input is required", { code: "bad_request" });
    const selected = RESEARCH_MODELS.has(options.model) ? options.model : RESEARCH_MODELS.has(c.researchModel) ? c.researchModel : "auto";
    const body = pickDefined({
      input,
      model: selected,
      citation_format: CITATION_FORMATS.has(options.citation_format) ? options.citation_format : "numbered",
      include_domains: stringList(options.include_domains, 20),
      exclude_domains: stringList(options.exclude_domains, 20),
      output_length: ["short", "medium", "long", "standard", "comprehensive"].includes(options.output_length)
        ? options.output_length
        : undefined,
      output_schema: sanitizeResearchSchema(options.output_schema),
    });
    const response = await client.request("/research", body, {
      timeoutMs: positiveInt(c.researchTimeoutMs, 180_000, 30_000, 600_000),
      signal,
    });
    return { ...normalizeResearchTask(response.data), keyHint: response.key ? `····${response.key.slice(-4)}` : "" };
  }

  async function researchStatus(requestId, signal) {
    const id = cleanString(requestId);
    if (id === "") throw new TavilyError("request_id is required", { code: "bad_request" });
    if (!/^[A-Za-z0-9._:-]{4,200}$/.test(id)) throw new TavilyError("request_id is invalid", { code: "bad_request" });
    const response = await client.request(`/research/${encodeURIComponent(id)}`, undefined, {
      method: "GET",
      timeoutMs: 45_000,
      signal,
    });
    return { ...normalizeResearchTask(response.data), keyHint: response.key ? `····${response.key.slice(-4)}` : "" };
  }

  async function waitResearch(requestId, { waitMs = 120_000, signal, pollMs = 2_500 } = {}) {
    const deadline = Date.now() + Math.max(0, Math.min(waitMs, 300_000));
    let task = await researchStatus(requestId, signal);
    while (task.status === "pending" || task.status === "in_progress") {
      if (Date.now() >= deadline) break;
      await new Promise((resolve) => setTimeout(resolve, pollMs));
      signal?.throwIfAborted?.();
      task = await researchStatus(requestId, signal);
    }
    return task;
  }

  async function quota({ refresh = false } = {}) {
    const current = await keyStore.read();
    const c = cfg();
    const snapshot = await usageService.getUsage({ keys: current.keys, baseUrl: c.tavilyBaseUrl ?? "", refresh: refresh === true });
    const byId = new Map(snapshot.keys.map((item) => [item.id, item]));
    const keys = current.keys.map((key, index) => {
      const id = client.keyId(key);
      const fingerprint = id.split(":").pop();
      const view = byId.get(fingerprint) ?? {};
      const cool = client.cooldownInfo(key);
      const data = view.data ?? null;
      let state = "unknown";
      if (cool.cooling) state = cool.reason && /401|403|invalid|rejected/i.test(cool.reason) ? "invalid" : "cooling";
      else if (data?.exhausted === true || (Number.isFinite(data?.remaining) && data.remaining <= 0)) state = "exhausted";
      else if (view.error) state = "error";
      else if (data) state = "ready";
      return {
        id: view.id ?? fingerprint,
        label: `Key ${index + 1}`,
        index: index + 1,
        hint: `····${view.hint || key.slice(-4)}`,
        tail: key.slice(-4),
        state,
        source: current.source,
        usage: data,
        error: view.error ?? null,
        checkedAt: view.checkedAt ?? null,
        lastAttemptAt: view.lastAttemptAt ?? null,
        nextAutoAt: view.nextAutoAt ?? null,
        nextManualAt: view.nextManualAt ?? null,
        cooldownUntil: cool.cooling && Number.isFinite(cool.remainingMs) ? now() + cool.remainingMs : null,
        cooldownRemainingMs: cool.cooling ? cool.remainingMs : 0,
        cooldownReason: cool.cooling ? cool.reason : "",
      };
    });
    return {
      ...snapshot,
      keys,
      source: current.source,
      editable: current.source !== "env",
      summary: {
        ...snapshot.summary,
        keyCount: keys.length,
        readyCount: keys.filter((k) => k.state === "ready").length,
        coolingCount: keys.filter((k) => k.state === "cooling" || k.state === "invalid").length,
        exhaustedCount: keys.filter((k) => k.state === "exhausted").length,
        errorCount: keys.filter((k) => k.error !== null).length,
      },
    };
  }

  async function fetchWithFallback(url, signal) {
    const c = cfg();
    const target = cleanString(url);
    if (target === "") throw new TavilyError("url is required", { code: "bad_request" });
    let parsed;
    try {
      parsed = new URL(target);
    } catch {
      throw new Error(`invalid URL: ${target}`);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error(`unsupported URL scheme: ${parsed.protocol}`);
    // Do not leak intranet URLs to Tavily; the local chain checks every redirect hop again.
    await assertPublicUrl(target, { allowedCidrs: Array.isArray(c.allowFakeIpCidrs) ? c.allowFakeIpCidrs : [] });

    const errors = [];
    let tavilyShort = false;
    if (c.tavilyExtract !== false) {
      try {
        const extracted = await extract([target], { extract_depth: c.extractDepth === "advanced" ? "advanced" : "basic" }, signal);
        const hit = extracted.results.find((r) => r.url === target) ?? extracted.results[0];
        const minChars = positiveInt(c.minTavilyChars, 100, 0, 5000);
        if (hit && hit.content.trim().length >= minChars) {
          return {
            result: { url: hit.url || target, statusCode: 200, body: { kind: "text", content: hit.content }, truncated: false },
            via: "tavily",
            notes: [],
          };
        }
        tavilyShort = true;
        const failed = extracted.failed.find((f) => f.url === target) ?? extracted.failed[0];
        errors.push(
          failed
            ? `Tavily Extract: ${failed.error}`
            : `Tavily Extract 只返回了 ${hit ? hit.content.trim().length : 0} 个字符（少于 ${minChars}），内容过少`,
        );
      } catch (error) {
        if (signal?.aborted) throw error;
        errors.push(`Tavily Extract: ${describeTavilyError(error)}`);
      }
    } else {
      errors.push("Tavily Extract 已在设置里关闭");
    }

    if (c.fetchFallback !== false) {
      try {
        const local = await localFetcher.fetchLocal(target, signal);
        return {
          result: { url: local.url || target, statusCode: local.statusCode, body: local.body, truncated: local.truncated === true },
          via: local.via === "browser" ? "browser" : "direct",
          notes: errors,
        };
      } catch (error) {
        if (signal?.aborted) throw error;
        errors.push(`本地抓取: ${error?.message ?? error}`);
      }
    } else {
      errors.push("本地抓取兜底已在设置里关闭");
    }

    const failure = new Error(`Unable to fetch ${target}. ${errors.join("；")}`);
    failure.code = "fetch_failed";
    throw failure;
  }

  return {
    rawSearch,
    searchForWeb,
    extract,
    crawl,
    map,
    research,
    researchStatus,
    waitResearch,
    quota,
    fetchWithFallback,
  };
}

export function normalizeResearchTask(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  const status = typeof data.status === "string" ? data.status : "unknown";
  return {
    requestId: typeof data.request_id === "string" ? data.request_id : "",
    status,
    createdAt: typeof data.created_at === "string" ? data.created_at : "",
    model: typeof data.model === "string" ? data.model : "",
    input: typeof data.input === "string" ? data.input : "",
    content: typeof data.content === "string" ? cleanText(data.content, 200_000) : data.content && typeof data.content === "object" ? data.content : null,
    sources: (Array.isArray(data.sources) ? data.sources : [])
      .filter((s) => s && typeof s.url === "string")
      .map((s) => ({ url: s.url, ...(typeof s.title === "string" && s.title ? { title: s.title } : {}) })),
    error: typeof data.error === "string" ? data.error : data.error ? JSON.stringify(data.error) : "",
    usage: usageOf(data),
    responseTime: typeof data.response_time === "number" ? data.response_time : null,
  };
}
