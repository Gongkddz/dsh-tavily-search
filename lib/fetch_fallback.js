// Local web_fetch fallback: direct HTTP(S) → headless system browser.
// No third-party extraction/search provider is involved here. Tavily Extract is
// tried by lib/index.js first; this chain only runs when Tavily fails or returns
// too little content, and keeps the WeChat / PDF-viewer-shell / SSRF fixes from
// DSH Free Search (MIT, https://github.com/DDDMUC/dsh-free-search).
import {
  T1_MIN_CHARS,
  TEXTUAL,
  browserDumpDom,
  browserishHeaders,
  findSystemBrowser,
  httpsGetFollow,
  isPdfContentType,
  isPdfTarget,
  looksLikePdfViewerShell,
  revealWeChatContent,
  slimHtml,
} from "./fetch_local.js";
import { extractMainHtml } from "./vendor/html_extract.js";
import { assertPublicUrl, makeSafeLookup } from "./vendor/ssrf.js";
import { agentForUrl, proxyForTarget, setConfiguredFetchProxy } from "./vendor/proxy.js";
import { stripLoneSurrogates } from "./vendor/safe_text.js";

const MAX_BODY_CHARS = 200_000;

function capBody(text) {
  const clean = stripLoneSurrogates(String(text ?? ""));
  if (clean.length <= MAX_BODY_CHARS) return { content: clean, truncated: false };
  return { content: clean.slice(0, MAX_BODY_CHARS), truncated: true };
}

export function createLocalFetcher({ getConfig = () => ({}), logger = null } = {}) {
  const cfg = () => getConfig() ?? {};
  const proxyAgents = new Map();

  async function direct(url, signal) {
    const c = cfg();
    const allowed = Array.isArray(c.allowFakeIpCidrs) ? c.allowFakeIpCidrs : [];
    const target = await assertPublicUrl(url, { allowedCidrs: allowed });
    const r = await httpsGetFollow(url, {
      headers: browserishHeaders(c.acceptLanguage || "en-US,en;q=0.9"),
      signal,
      lookup: makeSafeLookup(allowed),
      agent: (t) => agentForUrl(t, { cache: proxyAgents }),
    });
    return { ...r, target };
  }

  /** Best-effort local fetch. Returns a WebFetchResult plus a `via` hint. */
  async function fetchLocal(url, signal) {
    const c = cfg();
    const errors = [];
    let shortHtml = null;
    let directContentType = "";
    let targetIsPdf = isPdfTarget(url);

    setConfiguredFetchProxy(typeof c.proxy === "string" ? c.proxy.trim() : "");

    try {
      const r = await direct(url, signal);
      directContentType = r.contentType || "";
      if (isPdfContentType(directContentType)) targetIsPdf = true;
      if (r.status < 400 && TEXTUAL.test(r.contentType) && r.text.length >= T1_MIN_CHARS) {
        const slim = revealWeChatContent(slimHtml(r.text), r.url || url);
        const body = extractMainHtml(slim) ?? slim;
        const capped = capBody(body);
        const result = {
          url: r.url,
          statusCode: r.status,
          body: { kind: "html", content: capped.content },
          truncated: capped.truncated,
          via: "direct",
        };
        // A JS-only shell often has a long HTML but almost no readable text.
        // Keep it as a candidate and let the browser tier try to improve it.
        if (!/html/i.test(r.contentType) || extractMainHtml(slim) === null || body.length >= T1_MIN_CHARS) return result;
        shortHtml = result;
      } else if (r.status < 400 && TEXTUAL.test(r.contentType) && r.text.length > 0) {
        const slim = revealWeChatContent(slimHtml(r.text), r.url || url);
        const capped = capBody(slim);
        shortHtml = {
          url: r.url,
          statusCode: r.status,
          body: { kind: "html", content: capped.content },
          truncated: capped.truncated,
          via: "direct",
        };
        errors.push(`direct: short page ${r.text.length}B`);
      } else if (r.status >= 400) {
        errors.push(`direct HTTP ${r.status}`);
      } else {
        errors.push(`direct: unsupported content-type ${r.contentType || "unknown"} ${r.text.length}B`);
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      errors.push(`direct: ${error?.message ?? error}`);
    }

    const browserEnabled = c.browserFallback !== false;
    const browserPath = browserEnabled ? findSystemBrowser(c.browserPath || "") : "";
    if (!browserEnabled) errors.push("browser: disabled in settings");
    else if (targetIsPdf) errors.push("browser: skipped for PDF (needs Tavily Extract or another parser)");
    else if (!browserPath) errors.push(String(c.browserPath || "").trim() ? "browser: configured path not found" : "browser: no system browser found");

    if (browserEnabled && !targetIsPdf && browserPath) {
      try {
        const html = await browserDumpDom(browserPath, url, {
          signal,
          proxy: proxyForTarget(url).replace(/\/$/, ""),
          proxyMode: c.browserProxy || "system",
        });
        if (html && html.length >= T1_MIN_CHARS && !/403 Forbidden|\bcaptcha\b/i.test(html.slice(0, 3000))) {
          if (looksLikePdfViewerShell(html)) {
            errors.push(`browser: dump is a PDF viewer shell (${html.length}B)`);
          } else {
            const slim = revealWeChatContent(slimHtml(html), url);
            const body = extractMainHtml(slim) ?? slim;
            const capped = capBody(body);
            return {
              url,
              statusCode: 200,
              body: { kind: "html", content: capped.content },
              truncated: capped.truncated,
              via: "browser",
            };
          }
        } else {
          errors.push(html ? `browser: short or challenge page (${html.length}B)` : "browser: no output");
        }
      } catch (error) {
        if (signal?.aborted) throw error;
        errors.push(`browser: ${error?.message ?? error}`);
      }
    }

    if (shortHtml) {
      const { via, ...result } = shortHtml;
      return result;
    }
    const failure = new Error(`local fetch failed: ${errors.join("; ") || "no tier produced content"}`);
    failure.code = "fetch_failed";
    failure.details = errors.join("; ");
    throw failure;
  }

  return { fetchLocal };
}
