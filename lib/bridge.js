// HTTP bridge used by the web settings page. It is same-origin, requires the
// host's own request admission, and never returns a full API key.
import { SettingsConflictError } from "@deepseek-ai/dsh-settings";

export const BRIDGE_PREFIX = "/api/dsh-tavily-search";
const MAX_JSON_BODY_BYTES = 64 * 1024;

export function parseAuthority(authority) {
  try {
    return new URL("http://" + authority);
  } catch {
    return null;
  }
}

function isLoopbackAddress(address) {
  const value = String(address ?? "");
  return value === "127.0.0.1" || value === "::1" || value === "::ffff:127.0.0.1" || /^127\./.test(value);
}

function isLoopbackHostname(hostname) {
  if (hostname === "localhost" || hostname === "[::1]" || hostname === "::1") return true;
  const parts = hostname.split(".");
  return parts.length === 4 && parts[0] === "127" && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function matchesTrustedAuthority(hostUrl, entry) {
  const entryUrl = parseAuthority(entry);
  if (entryUrl === null) return false;
  return entryUrl.port === "" ? entryUrl.hostname === hostUrl.hostname : entryUrl.host === hostUrl.host;
}

/** Same rules as the host /api admission where the plugin can see them. */
export function isBridgeRequestAllowed(request, trust) {
  const host = request.headers.host;
  if (typeof host !== "string") return false;
  const hostUrl = parseAuthority(host);
  if (hostUrl === null) return false;
  if (request.headers["sec-fetch-site"] === "cross-site") return false;
  const origin = request.headers.origin;
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== hostUrl.host) return false;
    } catch {
      return false;
    }
  }
  if (isLoopbackHostname(hostUrl.hostname)) return isLoopbackAddress(request.socket.remoteAddress);
  if (trust.hosts.some((entry) => matchesTrustedAuthority(hostUrl, entry))) return true;
  if (trust.publicHost && matchesTrustedAuthority(hostUrl, trust.publicHost)) return true;
  const localAddress = request.socket.localAddress;
  if (typeof localAddress === "string" && localAddress !== "0.0.0.0" && localAddress !== "::") {
    const local = parseAuthority(localAddress.includes(":") ? `[${localAddress}]` : localAddress);
    if (local !== null && local.hostname === hostUrl.hostname) return true;
  }
  return false;
}

/** Ask the host connection service whether this request is authenticated. */
export function bridgeAuthRejection(request, connection) {
  if (connection === undefined || connection === null) return 503;
  const admit = connection.admit;
  if (typeof admit === "function") {
    try {
      const admission = admit.call(connection, request);
      if (admission && typeof admission === "object" && "rejection" in admission) return admission.rejection;
      if (admission && typeof admission === "object" && "peer" in admission) return undefined;
      return 503;
    } catch {
      return 503;
    }
  }
  const reject = connection.requestRejection;
  if (typeof reject !== "function") return 503;
  try {
    return reject.call(connection, request) ?? undefined;
  } catch {
    return 503;
  }
}

export function writeJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "referrer-policy": "no-referrer", "cache-control": "no-store" });
  res.end(payload);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    size += buffer.length;
    if (size > MAX_JSON_BODY_BYTES) return undefined;
    chunks.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return undefined;
  }
}

/**
 * Build the route table. `handlers` is a map of name → async (body) => result;
 * every route receives a JSON POST and returns the handler's JSON.
 */
export function createBridgeRoutes({ handlers, getConnection, trust, settings, ns, logger = null }) {
  const guard = (req, res) => {
    const rejection = bridgeAuthRejection(req, getConnection());
    if (rejection !== undefined) {
      writeJson(res, rejection === 401 || rejection === 403 ? rejection : 503, {
        ok: false,
        error: rejection === 401 || rejection === 403 ? "host authentication required" : "bridge admission unavailable",
      });
      return false;
    }
    if (!isBridgeRequestAllowed(req, trust)) {
      writeJson(res, 403, { ok: false, error: "requests must come from the local host or a configured trusted host" });
      return false;
    }
    if (req.method !== "POST") {
      writeJson(res, 405, { ok: false, error: "method not allowed" });
      return false;
    }
    return true;
  };

  const route = (path, handler) => ({
    kind: "exact",
    path: `${BRIDGE_PREFIX}${path}`,
    handler: async (req, res) => {
      if (!guard(req, res)) return;
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        body = undefined;
      }
      if (body === undefined) body = {};
      try {
        writeJson(res, 200, await handler(body));
      } catch (error) {
        logger?.warn?.(`tavily-search: bridge ${path} failed: ${error?.message ?? error}`);
        writeJson(res, 200, { ok: false, code: "internal", message: String(error?.message ?? error) });
      }
    },
  });

  return [
    route("/state", (body) => handlers.state(body)),
    route("/keys/add", (body) => handlers.addKey(body)),
    route("/keys/remove", (body) => handlers.removeKey(body)),
    route("/settings", async (body) => {
      const values = body && typeof body.values === "object" && body.values !== null ? body.values : {};
      const ops = handlers.configOps(values);
      if (ops.length === 0) return handlers.state({});
      try {
        await settings.mutate(ns, ops);
      } catch (error) {
        if (error instanceof SettingsConflictError) return { ok: false, code: "settings-conflict", message: error.message };
        return { ok: false, code: "settings-failed", message: String(error?.message ?? error) };
      }
      return handlers.state({});
    }),
    route("/usage", (body) => handlers.usage(body)),
    route("/update/check", (body) => handlers.updateCheck(body)),
    route("/update/install", (body) => handlers.updateInstall(body)),
  ];
}
