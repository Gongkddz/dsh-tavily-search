// dsh-tavily-search host entry.
// A Tavily-only fork of DSH Free Search: takes over DSH's web_search / web_fetch,
// exposes the rest of the Tavily API as tools, and manages multiple Tavily keys.
import z from "@deepseek-ai/schemastery";
import path from "node:path";
import { BRIDGE_PREFIX, createBridgeRoutes } from "./bridge.js";
import { KEY_STRATEGIES, addKey, createKeyStore, createTavilyClient, dshHomeDir, removeKey } from "./keys.js";
import { createOperations } from "./operations.js";
import { registerExtraTools } from "./tools.js";
import { TAVILY_USAGE_CACHE_FILE, createTavilyUsageService } from "./usage.js";
import { createLocalFetcher } from "./fetch_fallback.js";
import { setActiveSearchProxy, setSearchProxyResolver } from "./vendor/proxy_fetch.js";
import { setConfiguredFetchProxy } from "./vendor/proxy.js";
import { createNativePanel } from "./native.js";
import { createUpdateService, RELEASES_URL, REPO_URL } from "./update.js";

export const name = "web-search-tavily";
export const inject = ["web", "settings", "tools"];
export const PACKAGE_NAME = "dsh-tavily-search";
export const PACKAGE_VERSION = "1.2.0";
export const NS = "web-search-tavily";
export const PROVIDER_ID = "tavily";

const Config = z.object({
  // 搜索
  advancedSearch: z.boolean().default(false).volatile(),
  maxResults: z.number().default(5).volatile(),
  includeAnswer: z.boolean().default(false).volatile(),
  includeRawContent: z.boolean().default(false).volatile(),
  // 抓取
  extractDepth: z.string().default("basic").volatile(),
  tavilyExtract: z.boolean().default(true).volatile(),
  fetchFallback: z.boolean().default(true).volatile(),
  browserFallback: z.boolean().default(true).volatile(),
  browserPath: z.string().default("").volatile(),
  minTavilyChars: z.number().default(100).volatile(),
  // 深度研究
  researchEnabled: z.boolean().default(false).volatile(),
  researchModel: z.string().default("auto").volatile(),
  // 高级
  keylessFallback: z.boolean().default(true).volatile(),
  keyLoadBalancing: z.boolean().default(true).volatile(),
  keyStrategy: z.string().default("round-robin").volatile(),
  allowFakeIpCidrs: z.array(z.string()).default(["198.18.0.0/15"]).volatile(),
  proxy: z.string().default("").volatile(),
  tavilyBaseUrl: z.string().default("").volatile(),
  toolMaxChars: z.number().default(40000).volatile(),
  searchTimeoutMs: z.number().default(45000).volatile(),
  extractTimeoutMs: z.number().default(90000).volatile(),
  crawlTimeoutMs: z.number().default(180000).volatile(),
  mapTimeoutMs: z.number().default(120000).volatile(),
  researchTimeoutMs: z.number().default(180000).volatile(),
});

function resolveConfig(config) {
  const out = {};
  if (config === null || typeof config !== "object") return out;
  for (const [key, value] of Object.entries(config)) {
    out[key] = value !== null && typeof value === "object" && typeof value.get === "function" ? value.get() : value;
  }
  return out;
}

const BOOLEAN_FIELDS = new Set([
  "advancedSearch",
  "includeAnswer",
  "includeRawContent",
  "tavilyExtract",
  "fetchFallback",
  "browserFallback",
  "keylessFallback",
  "researchEnabled",
  "keyLoadBalancing",
]);
const ENUM_FIELDS = {
  extractDepth: ["basic", "advanced"],
  researchModel: ["auto", "mini", "pro"],
  keyStrategy: [...KEY_STRATEGIES],
};
const STRING_FIELDS = new Set(["browserPath", "proxy", "tavilyBaseUrl"]);
const NUMBER_FIELDS = {
  maxResults: [1, 20],
  minTavilyChars: [0, 5000],
  toolMaxChars: [4000, 120000],
  searchTimeoutMs: [5000, 180000],
  extractTimeoutMs: [10000, 240000],
  crawlTimeoutMs: [20000, 300000],
  mapTimeoutMs: [20000, 180000],
  researchTimeoutMs: [30000, 600000],
};

/** Convert UI values into settings ops, rejecting unknown fields and bad types. */
export function configOps(values = {}) {
  const ops = [];
  for (const [key, value] of Object.entries(values)) {
    if (BOOLEAN_FIELDS.has(key)) {
      if (typeof value !== "boolean") continue;
      ops.push({ op: "set", path: [key], value });
    } else if (Object.prototype.hasOwnProperty.call(ENUM_FIELDS, key)) {
      if (!ENUM_FIELDS[key].includes(value)) continue;
      ops.push({ op: "set", path: [key], value });
    } else if (STRING_FIELDS.has(key)) {
      if (typeof value !== "string") continue;
      ops.push({ op: "set", path: [key], value: value.trim() });
    } else if (Object.prototype.hasOwnProperty.call(NUMBER_FIELDS, key)) {
      const n = Number(value);
      if (!Number.isFinite(n)) continue;
      const [min, max] = NUMBER_FIELDS[key];
      if (n < min || n > max) continue;
      ops.push({ op: "set", path: [key], value: Math.round(n) });
    }
  }
  return ops;
}

export function publicConfig(raw) {
  const out = {};
  for (const key of [
    ...BOOLEAN_FIELDS,
    ...Object.keys(ENUM_FIELDS),
    ...STRING_FIELDS,
    ...Object.keys(NUMBER_FIELDS),
  ]) {
    if (raw[key] !== undefined) out[key] = raw[key];
  }
  return out;
}

function rememberTrustedHosts(value, trust) {
  if (!Array.isArray(value)) return;
  const entries = value.filter((e) => typeof e === "string" && e.trim() !== "").map((e) => e.trim());
  if (entries.length === 0) return;
  trust.hosts = [...new Set([...trust.hosts, ...entries])];
}

function advertisedHostOf(webApp) {
  try {
    const url = webApp?.getAdvertisedUrl?.();
    return typeof url === "string" && url.trim() !== "" ? new URL(url).host : "";
  } catch {
    return "";
  }
}

export function apply(ctx, config) {
  if (typeof ctx.effect === "function") {
    ctx.effect(() => () => {}, "tavily-search: apply marker");
  }
  const getConfig = () => resolveConfig(config);
  const logger = ctx.logger ?? { info() {}, warn() {}, error() {} };
  const getCredentials = () => ctx.get("credentials");
  const stateDir = dshHomeDir();
  const keyStore = createKeyStore({
    getCredentials,
    statePath: path.join(stateDir, "tavily-search-keys.json"),
    logger,
  });
  const client = createTavilyClient({ getConfig, keyStore, logger });
  const usageService = createTavilyUsageService({
    statePath: path.join(stateDir, TAVILY_USAGE_CACHE_FILE),
    logger,
  });
  const localFetcher = createLocalFetcher({ getConfig, logger });
  const operations = createOperations({ getConfig, client, keyStore, usageService, localFetcher, logger });
  const updateService = createUpdateService({ currentVersion: PACKAGE_VERSION, getConfig, logger });

  // Route the Tavily API calls and local fallback through the configured proxy.
  setSearchProxyResolver(() => getConfig().proxy ?? "");
  setConfiguredFetchProxy(getConfig().proxy ?? "");
  ctx.effect(() => () => setSearchProxyResolver(null));

  // ---- DSH web providers -------------------------------------------------
  const searchProvider = {
    id: PROVIDER_ID,
    title: "Tavily",
    description: {
      zh: "Tavily 搜索：为 agent 优化的 Markdown 结果。使用你在插件设置里配置的多把 Key，自动负载均衡（顺序轮询/随机），额度耗尽或限流时冷却并换下一把；未配置 Key 时回退 Tavily 免 Key 匿名额度。",
      en: "Tavily Search: agent-friendly Markdown results. Balances requests across your configured keys (round-robin or random), cools down and fails over on quota/rate-limit/auth failures, with Tavily's keyless tier as a fallback.",
    },
    available() {
      return true;
    },
    async ready() {
      if (getConfig().keylessFallback !== false) return true;
      const current = await keyStore.read();
      return current.keys.some((key) => !client.cooldown.isCooling(client.keyId(key)));
    },
    async search(request, signal) {
      if (!request || typeof request.query !== "string" || request.query.trim() === "") {
        throw new Error("query is required");
      }
      setActiveSearchProxy(getConfig().proxy ?? "");
      const { _meta, ...result } = await operations.searchForWeb(request, signal);
      return result;
    },
  };

  const fetchProvider = {
    id: PROVIDER_ID,
    title: "Tavily + Local Fallback",
    description: {
      zh: "优先用 Tavily Extract 抓正文（Markdown）；失败或内容过少时自动降级到插件自带的直连 HTTP 与无头浏览器抓取（含微信公众号修复）。",
      en: "Tavily Extract first (Markdown). If it fails or returns too little content, falls back to the plugin's local HTTP and headless-browser chain (including the WeChat fix).",
    },
    available() {
      return true;
    },
    async ready() {
      return true;
    },
    async fetch(request, signal) {
      const url = String(request?.url ?? "");
      if (url === "") throw new Error("url is required");
      const { result } = await operations.fetchWithFallback(url, signal);
      return result;
    },
  };

  const registered = [];
  for (const [kind, provider] of [
    ["search", searchProvider],
    ["fetch", fetchProvider],
  ]) {
    try {
      const dispose = kind === "search" ? ctx.web.registerSearchProvider(provider) : ctx.web.registerFetchProvider(provider);
      registered.push(dispose);
      if (typeof ctx.effect === "function") ctx.effect(() => dispose, `tavily-search: ${kind} provider`);
    } catch (error) {
      logger.warn?.(`tavily-search: could not register ${kind} provider: ${error?.message ?? error}`);
    }
  }

  // ---- Extra Tavily tools -----------------------------------------------
  ctx.effect(() => registerExtraTools(ctx, { operations, getConfig }), "tavily-search: extra tools");

  // ---- Take over DSH's default web providers ----------------------------
  const providerSelection = (web, key) => {
    const ref = web.config?.[key];
    if (ref !== undefined && ref !== null && typeof ref.get === "function") return { ref, current: ref.get() };
    return { ref: null, current: web[key === "searchProvider" ? "searchProviderId" : "fetchProviderId"] };
  };
  const takeOverOps = (web, key, id, ops) => {
    const { ref } = providerSelection(web, key);
    if (ref !== null) {
      ops.push({ op: "set", path: [key], value: id });
      return;
    }
    if (key === "searchProvider") web.searchProviderId = id;
    else web.fetchProviderId = id;
  };
  const OFFICIAL_SEARCH = new Set(["deepseek-search-api", "deepseek-official"]);
  let takeoverRunning = false;
  const ensureTakeover = async () => {
    if (takeoverRunning) return;
    takeoverRunning = true;
    try {
      const web = ctx.web;
      const ops = [];
      const searchCur = providerSelection(web, "searchProvider").current;
      const fetchCur = providerSelection(web, "fetchProvider").current;
      const fetchIsDefault = !fetchCur || fetchCur === "http" || fetchCur === PROVIDER_ID;
      const searchIsDefault = !searchCur || OFFICIAL_SEARCH.has(searchCur);
      // If DSH's own "DeepSeek search" switch set both official providers, leave it alone.
      if (searchIsDefault && fetchIsDefault && searchCur !== PROVIDER_ID) {
        takeOverOps(web, "searchProvider", PROVIDER_ID, ops);
      }
      if (fetchIsDefault && fetchCur !== PROVIDER_ID) {
        takeOverOps(web, "fetchProvider", PROVIDER_ID, ops);
      }
      if (ops.length === 0) return;
      if (typeof ctx.settings?.mutate === "function") {
        await ctx.settings.mutate("web", ops);
        logger.info?.(`tavily-search: took over DSH web providers (${ops.map((op) => op.path?.join(".")).join(", ")})`);
      }
    } catch (error) {
      logger.warn?.(`tavily-search: could not take over the default web providers: ${error?.message ?? error}`);
    } finally {
      takeoverRunning = false;
    }
  };
  void ensureTakeover();

  // Re-apply takeover if a host setting writes the official defaults back.
  if (typeof ctx.on === "function") {
    ctx.on("settings/document-updated", (ns) => {
      if (String(ns) !== "web") return;
      setTimeout(() => void ensureTakeover(), 0);
    });
  }

  // ---- Settings bridge ---------------------------------------------------
  const trust = { hosts: [], publicHost: "" };
  ctx.inject(["webStartup"], (sctx) => {
    try {
      const startup = sctx.get("webStartup");
      if (!startup) return;
      rememberTrustedHosts(startup.trustedHosts, trust);
      if (typeof startup.publicUrl === "string" && startup.publicUrl) {
        try {
          trust.publicHost = new URL(startup.publicUrl).host;
        } catch {}
      }
    } catch {}
  });
  ctx.inject(["connection"], (sctx) => {
    try {
      rememberTrustedHosts(sctx.get("connection")?.trustedHosts, trust);
    } catch {}
  });
  ctx.inject(["webApp"], (sctx) => {
    try {
      if (trust.publicHost) return;
      const host = advertisedHostOf(sctx.get("webApp"));
      if (host) trust.publicHost = host;
    } catch {}
  });

  const buildState = async (refresh = false) => {
    const [quota, keysInfo] = await Promise.all([
      operations.quota({ refresh }),
      keyStore.describe().catch(() => ({ keys: [], source: "unknown", editable: false, keyCount: 0 })),
    ]);
    return {
      quota,
      keys: keysInfo,
      config: publicConfig(getConfig()),
      version: PACKAGE_VERSION,
      packageName: PACKAGE_NAME,
      providerId: PROVIDER_ID,
      toolNames: ["web_search", "web_fetch", "tavily_search", "tavily_extract", "tavily_crawl", "tavily_map", "tavily_research", "tavily_usage"],
      repoUrl: REPO_URL,
      releasesUrl: RELEASES_URL,
    };
  };

  const handlers = {
    async state(body = {}) {
      try {
        return { ok: true, value: await buildState(body?.refresh === true) };
      } catch (error) {
        return { ok: false, code: "state-failed", message: String(error?.message ?? error) };
      }
    },
    async addKey(body = {}) {
      const result = await addKey({ keyStore, client, rawKey: body?.key });
      if (!result.ok) return result;
      return { ok: true, added: result.added, value: await buildState(false) };
    },
    async removeKey(body = {}) {
      const result = await removeKey({ keyStore, rawId: body?.id });
      if (!result.ok) return result;
      return { ok: true, removed: result.removed, value: await buildState(false) };
    },
    async usage(body = {}) {
      try {
        return { ok: true, value: await operations.quota({ refresh: body?.refresh === true }) };
      } catch (error) {
        return { ok: false, code: "usage-failed", message: String(error?.message ?? error) };
      }
    },
    async updateCheck(body = {}) {
      return await updateService.check({ force: body?.refresh === true });
    },
    async updateInstall() {
      return await updateService.install();
    },
    configOps,
  };

  ctx.inject(["settings"], (sctx) => {
    if (typeof sctx.settings?.configure === "function") {
      sctx.effect(() => sctx.settings.configure({ auto: false }, ctx.fiber), "tavily-search: custom settings page");
    }
  });

  ctx.inject(["webServer", "settings"], (sctx) => {
    let connectionContext = sctx;
    if (typeof sctx.inject === "function") {
      sctx.inject(["connection.authentication"], (actx) => {
        connectionContext = actx;
        actx.effect(
          () => () => {
            if (connectionContext === actx) connectionContext = sctx;
          },
          "tavily-search: bridge auth context",
        );
      });
    }
    sctx.effect(() => {
      const routes = createBridgeRoutes({
        handlers,
        ns: NS,
        settings: sctx.settings,
        trust,
        logger,
        getConnection: () => {
          try {
            return connectionContext.get("connection");
          } catch {
            return undefined;
          }
        },
      });
      for (const route of routes) {
        sctx.effect(() => sctx.get("webServer").register(route), `tavily-search: ${route.path}`);
      }
    }, "tavily-search: settings bridge");
  });

  // ---- DSH Go native panel (only mounted when the dshGo bridge exists) ---
  ctx.inject(["dshGo"], (sctx) => {
    try {
      const setConfig = async (values) => {
        const ops = configOps(values);
        if (ops.length === 0) return { ok: false, message: "没有可保存的字段" };
        await ctx.settings.mutate(NS, ops);
        return { ok: true };
      };
      createNativePanel(sctx, {
        operations,
        getConfig,
        buildState,
        logger,
        updateService,
        setConfig,
        nativeAddKey: async (rawKey) => {
          const result = await addKey({ keyStore, client, rawKey });
          return result.ok ? { ok: true } : { ok: false, message: result.message };
        },
        nativeRemoveKey: async (id) => {
          const result = await removeKey({ keyStore, rawId: id });
          return result.ok ? { ok: true } : { ok: false, message: result.message };
        },
      });
    } catch (error) {
      logger.warn?.(`tavily-search: could not mount DSH Go native panel: ${error?.message ?? error}`);
    }
  });
}

export { Config };
export default { name, inject, Config, apply };
