// GitHub Release updater for dsh-tavily-search.
//
// The plugin is distributed through its own GitHub Releases, never through an
// npm package of the same name. "Install" downloads and verifies the release
// tarball, then lets the profile's package manager install it. The running
// process keeps the old code until DSH restarts.
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dshHomeDir } from "./keys.js";
import { proxyFetch } from "./vendor/proxy_fetch.js";

export const REPO_OWNER = "Gongkddz";
export const REPO_NAME = "dsh-tavily-search";
export const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const RELEASE_API_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`;
export const RELEASE_DOWNLOAD_PREFIX = `${REPO_URL}/releases/download/`;
export const PACKAGE_NAME = "dsh-tavily-search";
export const UPDATE_CACHE_DIR_NAME = "tavily-search-updates";
export const MAX_ASSET_BYTES = 20 * 1024 * 1024;
const CHECK_CACHE_MS = 5 * 60 * 1000;
const ASSET_NAME_RE = /^dsh-tavily-search-[0-9A-Za-z][0-9A-Za-z._+-]*\.tgz$/;

/** Numeric semver comparison; a release is newer than its own prereleases. */
export function compareVersions(a, b) {
  const parse = (value) => {
    const text = String(value ?? "").trim().replace(/^v/i, "").split("+")[0];
    const [core, pre = ""] = text.split("-", 2);
    const nums = core.split(".").map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isFinite(n) ? n : 0;
    });
    return { nums, pre };
  };
  const left = parse(a);
  const right = parse(b);
  const len = Math.max(left.nums.length, right.nums.length, 3);
  for (let i = 0; i < len; i += 1) {
    const x = left.nums[i] ?? 0;
    const y = right.nums[i] ?? 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  if (left.pre === right.pre) return 0;
  if (left.pre === "") return 1;
  if (right.pre === "") return -1;
  const lp = left.pre.split(".");
  const rp = right.pre.split(".");
  for (let i = 0; i < Math.max(lp.length, rp.length); i += 1) {
    const x = lp[i];
    const y = rp[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const nx = /^\d+$/.test(x);
    const ny = /^\d+$/.test(y);
    if (nx && ny) return Number(x) > Number(y) ? 1 : -1;
    if (nx !== ny) return nx ? -1 : 1;
    return x > y ? 1 : -1;
  }
  return 0;
}

export function normalizeVersion(tag) {
  return String(tag ?? "").trim().replace(/^v/i, "");
}

export function normalizeRelease(data) {
  if (!data || typeof data !== "object") throw new Error("GitHub Release 响应无效");
  const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
  const version = normalizeVersion(tag);
  if (version === "" || !/^[0-9][0-9A-Za-z.+-]*$/.test(version)) throw new Error("GitHub Release 缺少可识别的版本号");
  const assets = (Array.isArray(data.assets) ? data.assets : [])
    .filter((a) => a && typeof a.name === "string" && typeof a.browser_download_url === "string")
    .map((a) => ({
      name: a.name,
      size: Number.isFinite(Number(a.size)) ? Number(a.size) : 0,
      contentType: typeof a.content_type === "string" ? a.content_type : "",
      digest: typeof a.digest === "string" ? a.digest : "",
      browserDownloadUrl: a.browser_download_url,
    }));
  return {
    tag,
    version,
    name: typeof data.name === "string" ? data.name : tag,
    body: typeof data.body === "string" ? data.body : "",
    htmlUrl: typeof data.html_url === "string" ? data.html_url : `${RELEASES_URL}/tag/${encodeURIComponent(tag)}`,
    publishedAt: typeof data.published_at === "string" ? data.published_at : "",
    prerelease: data.prerelease === true,
    draft: data.draft === true,
    assets,
  };
}

export async function fetchLatestRelease({ fetchImpl = proxyFetch, signal, timeoutMs = 15_000, userAgent = "deepseek-harness/tavily-search" } = {}) {
  const parts = [AbortSignal.timeout(timeoutMs)];
  if (signal) parts.push(signal);
  let response;
  try {
    response = await fetchImpl(RELEASE_API_URL, {
      method: "GET",
      headers: { accept: "application/vnd.github+json", "user-agent": userAgent },
      redirect: "follow",
      signal: parts.length === 1 ? parts[0] : AbortSignal.any(parts),
    });
  } catch (error) {
    const err = new Error(`无法连接 GitHub Releases：${error?.message ?? error}`);
    err.code = "network";
    throw err;
  }
  if (!response.ok) {
    const err = new Error(
      response.status === 404
        ? "仓库还没有已发布的 GitHub Release"
        : response.status === 403
          ? "GitHub API 暂时限流（HTTP 403），请稍后再试"
          : `GitHub API 返回 HTTP ${response.status}`,
    );
    err.code = response.status === 403 ? "rate-limit" : "http";
    throw err;
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("GitHub Release 返回了无法解析的 JSON");
  }
  return normalizeRelease(data);
}

/** Pick the installable tarball for this plugin, and only from this repo's release path. */
export function selectUpdateAsset(release) {
  if (!release || !Array.isArray(release.assets)) throw new Error("Release 中没有可用的资产列表");
  const preferred = `${PACKAGE_NAME}-${release.version}.tgz`;
  const asset = release.assets.find((a) => a.name === preferred) ?? release.assets.find((a) => ASSET_NAME_RE.test(a.name) && a.browserDownloadUrl.startsWith(RELEASE_DOWNLOAD_PREFIX));
  if (!asset) throw new Error(`Release ${release.tag} 中没有找到 ${PACKAGE_NAME}-*.tgz 安装包`);
  if (!ASSET_NAME_RE.test(asset.name)) throw new Error("Release 资产文件名不合法");
  if (!asset.browserDownloadUrl.startsWith(`${RELEASE_DOWNLOAD_PREFIX}${encodeURIComponent(release.tag)}/`) && !asset.browserDownloadUrl.startsWith(`${RELEASE_DOWNLOAD_PREFIX}${release.tag}/`)) {
    throw new Error("Release 资产下载地址不属于本仓库的 Release");
  }
  const digest = String(asset.digest ?? "");
  if (!/^sha256:[0-9a-f]{64}$/i.test(digest)) throw new Error("Release 资产缺少 sha256 校验摘要，已拒绝安装");
  return asset;
}

function abortSignal(signal, timeoutMs) {
  const parts = [AbortSignal.timeout(timeoutMs)];
  if (signal) parts.push(signal);
  return parts.length === 1 ? parts[0] : AbortSignal.any(parts);
}

/**
 * Download the release asset into the per-user update cache and verify the
 * GitHub-provided sha256 digest before returning its local path.
 */
export async function downloadAsset(asset, { destDir = path.join(dshHomeDir(), UPDATE_CACHE_DIR_NAME), fetchImpl = proxyFetch, signal, timeoutMs = 120_000, maxBytes = MAX_ASSET_BYTES } = {}) {
  if (!asset || typeof asset.browserDownloadUrl !== "string" || !asset.browserDownloadUrl.startsWith(RELEASE_DOWNLOAD_PREFIX)) {
    throw new Error("拒绝下载：不是本仓库的 Release 资产");
  }
  if (!ASSET_NAME_RE.test(String(asset.name ?? ""))) throw new Error("拒绝下载：资产文件名不合法");
  if (!/^sha256:[0-9a-f]{64}$/i.test(String(asset.digest ?? ""))) throw new Error("Release 资产缺少 sha256 校验摘要");
  if (Number(asset.size) > maxBytes) throw new Error(`Release 资产超过大小上限（${maxBytes} 字节）`);
  let response;
  try {
    response = await fetchImpl(asset.browserDownloadUrl, {
      method: "GET",
      headers: { accept: "application/octet-stream", "user-agent": "deepseek-harness/tavily-search" },
      redirect: "follow",
      signal: abortSignal(signal, timeoutMs),
    });
  } catch (error) {
    const err = new Error(`下载更新包失败：${error?.message ?? error}`);
    err.code = "download-failed";
    throw err;
  }
  if (!response.ok) {
    const err = new Error(`下载更新包失败：GitHub 返回 HTTP ${response.status}`);
    err.code = "download-failed";
    throw err;
  }
  let buffer;
  try {
    buffer = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const err = new Error(`读取更新包失败：${error?.message ?? error}`);
    err.code = "download-failed";
    throw err;
  }
  if (buffer.length === 0) throw new Error("下载的更新包为空");
  if (buffer.length > maxBytes) throw new Error(`下载的更新包超过大小上限（${maxBytes} 字节）`);
  if (Number(asset.size) > 0 && buffer.length !== Number(asset.size)) throw new Error("下载的更新包大小与 Release 记录不一致");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const expected = String(asset.digest).slice("sha256:".length).toLowerCase();
  if (sha256 !== expected) throw new Error("更新包校验失败：sha256 与 GitHub Release 不一致");
  fs.mkdirSync(destDir, { recursive: true });
  const target = path.join(destDir, asset.name);
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, buffer, { mode: 0o600 });
  fs.renameSync(temp, target);
  return { path: target, bytes: buffer.length, sha256, verified: true };
}

function samePath(a, b) {
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/** Locate the DSH profile that contains this running copy of the plugin. */
export function detectProfileDir({ env = process.env, dshHome = dshHomeDir(), selfDir = null } = {}) {
  const hasPlugin = (profileDir) => {
    try {
      return fs.existsSync(path.join(profileDir, "node_modules", PACKAGE_NAME, "package.json"));
    } catch {
      return false;
    }
  };
  const candidates = [];
  if (typeof env.DSH_PROFILE_DIR === "string" && env.DSH_PROFILE_DIR.trim() !== "") candidates.push(path.resolve(env.DSH_PROFILE_DIR));
  if (typeof env.DSH_PROFILE === "string" && env.DSH_PROFILE.trim() !== "") candidates.push(path.join(dshHome, "profiles", env.DSH_PROFILE.trim()));
  for (const candidate of candidates) {
    if (hasPlugin(candidate)) return candidate;
  }
  let self = selfDir;
  if (self === null) {
    try {
      self = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
    } catch {
      return null;
    }
  }
  try {
    self = fs.realpathSync(self);
  } catch {}
  const root = path.join(dshHome, "profiles");
  let names = [];
  try {
    names = fs.readdirSync(root);
  } catch {
    return null;
  }
  for (const name of names) {
    const profileDir = path.join(root, name);
    if (!hasPlugin(profileDir)) continue;
    try {
      const real = fs.realpathSync(path.join(profileDir, "node_modules", PACKAGE_NAME));
      if (samePath(real, self)) return profileDir;
    } catch {}
  }
  return null;
}

/** Find a pnpm entry script bundled with DSH, or report that only PATH pnpm is available. */
export function resolvePnpm({ dshHome = dshHomeDir(), env = process.env } = {}) {
  const candidates = [];
  const runtimesDir = path.join(dshHome, "dsh-runtimes");
  let entries = [];
  try {
    entries = fs.readdirSync(runtimesDir, { withFileTypes: true });
  } catch {}
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    candidates.push(
      path.join(runtimesDir, entry.name, "dependencies", "pnpm", "bin", "pnpm.cjs"),
      path.join(runtimesDir, entry.name, "dependencies", "pnpm", "dist", "pnpm.mjs"),
    );
  }
  const pnpmHome = String(env?.PNPM_HOME ?? "").trim();
  if (pnpmHome !== "") candidates.push(path.join(pnpmHome, "pnpm.cjs"), path.join(pnpmHome, "pnpm.mjs"));
  for (const script of candidates) {
    try {
      if (fs.existsSync(script)) return { executable: process.execPath, script };
    } catch {}
  }
  return { executable: null, script: null };
}

function quoteCmdArg(value) {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function pnpmInvocation(argv, platform = process.platform, resolved = null) {
  if (resolved && typeof resolved.script === "string") {
    return { command: resolved.executable ?? process.execPath, args: [resolved.script, ...argv], shell: false };
  }
  if (platform === "win32") {
    return {
      command: process.env.ComSpec || "cmd.exe",
      args: ["/d", "/s", "/c", `pnpm ${argv.map(quoteCmdArg).join(" ")}`],
      shell: false,
    };
  }
  return { command: "pnpm", args: argv.slice(), shell: false };
}

function runCommand(command, args, { cwd, timeoutMs, env }) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { cwd, timeout: timeoutMs, env, maxBuffer: 2 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
      const out = String(stdout ?? "");
      const err = String(stderr ?? "");
      if (error) {
        const wrapped = new Error(`${error.message}\n${err || out}`.trim().slice(0, 1200));
        wrapped.stdout = out;
        wrapped.stderr = err;
        wrapped.code = error.code;
        reject(wrapped);
      } else {
        resolve({ stdout: out, stderr: err });
      }
    });
  });
}

function installedVersion(profileDir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, "node_modules", PACKAGE_NAME, "package.json"), "utf8"));
    return typeof pkg.version === "string" ? pkg.version : null;
  } catch {
    return null;
  }
}

/**
 * Download, verify and install a release into a profile. `runPnpm` is
 * injectable for tests; production uses the profile's package manager.
 */
export async function installReleaseToProfile({
  release,
  profileDir,
  dshHome = dshHomeDir(),
  env = process.env,
  logger = null,
  fetchImpl = proxyFetch,
  runPnpm = null,
  signal,
  timeoutMs = 180_000,
  now = Date.now,
}) {
  let isLink = false;
  try {
    isLink = fs.lstatSync(path.join(profileDir, "node_modules", PACKAGE_NAME)).isSymbolicLink();
  } catch {}
  if (isLink) {
    return { ok: false, code: "local-link-mode", message: "当前 profile 是本地链接（开发模式）安装，不能用界面自动更新；请改用 Release 安装包，或在源码目录 git pull 后重启。" };
  }
  const asset = selectUpdateAsset(release);
  const updateDir = path.join(dshHome, UPDATE_CACHE_DIR_NAME);
  const downloaded = await downloadAsset(asset, { destDir: path.join(updateDir, release.version), fetchImpl, signal });
  const previous = installedVersion(profileDir);
  const backupDir = path.join(updateDir, "backups", `${release.version}-${now()}`);
  try {
    fs.mkdirSync(backupDir, { recursive: true });
    for (const file of ["package.json", "pnpm-lock.yaml", "cordis.patch.yml"]) {
      const source = path.join(profileDir, file);
      if (fs.existsSync(source)) fs.copyFileSync(source, path.join(backupDir, file));
    }
  } catch (error) {
    logger?.warn?.(`tavily-search: could not back up profile files: ${error?.message ?? error}`);
  }

  const pnpmArgv = (target) => ["add", target, "--config.minimum-release-age=0", "--ignore-scripts"];
  const resolved = resolvePnpm({ dshHome, env });
  const run = runPnpm ?? (async (argv) => {
    const call = pnpmInvocation(pnpmArgv(argv), process.platform, resolved);
    return await runCommand(call.command, call.args, { cwd: profileDir, timeoutMs, env });
  });

  const attempts = [];
  let lastError = null;
  for (const target of [asset.browserDownloadUrl, downloaded.path]) {
    try {
      await run(target);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      attempts.push(String(error?.message ?? error).slice(0, 400));
      logger?.warn?.(`tavily-search: pnpm install from ${target === asset.browserDownloadUrl ? "release URL" : "local tarball"} failed: ${error?.message ?? error}`);
    }
  }
  if (lastError) {
    return {
      ok: false,
      code: "install-failed",
      message: "更新包已下载并校验，但安装失败。",details: attempts.join("\n---\n").slice(0, 1200),
      downloadedPath: downloaded.path,
      backupDir,
    };
  }
  const after = installedVersion(profileDir);
  if (after === null) {
    return { ok: false, code: "install-unknown", message: "安装命令已结束，但读不到安装后的插件版本，请检查 DSH profile。", downloadedPath: downloaded.path, backupDir };
  }
  if (compareVersions(after, release.version) !== 0) {
    return { ok: false, code: "version-mismatch", message: `安装命令已结束，但安装到的是 v${after}，不是 v${release.version}。`, installed: after, previous, downloadedPath: downloaded.path, backupDir, details: attempts.join("\n---\n").slice(0, 1200) };
  }
  return { ok: true, previous, installed: after, requiresRestart: true, downloadedPath: downloaded.path, sha256: downloaded.sha256, bytes: downloaded.bytes, assetName: asset.name, backupDir, release: { version: release.version, tag: release.tag, name: release.name, body: release.body, htmlUrl: release.htmlUrl, publishedAt: release.publishedAt } };
}

/** Stateful facade shared by the web bridge and the DSH Go native panel. */
export function createUpdateService({ currentVersion, getConfig = () => ({}), env = process.env, dshHome = dshHomeDir(), selfDir = null, fetchImpl = proxyFetch, logger = null, now = Date.now, runPnpm = null } = {}) {
  let cached = null;
  let pendingRestart = null;
  let installing = false;

  async function check({ force = false } = {}) {
    const stamp = now();
    if (!force && cached && stamp - cached.at < CHECK_CACHE_MS) return { ...cached.result, cached: true };
    let release;
    try {
      release = await fetchLatestRelease({ fetchImpl });
    } catch (error) {
      return { ok: false, code: "update-check-failed", message: String(error?.message ?? error), current: currentVersion, repoUrl: REPO_URL, releasesUrl: RELEASES_URL };
    }
    const cmp = compareVersions(release.version, currentVersion);
    const result = {
      ok: true,
      current: currentVersion,
      latest: release.version,
      hasUpdate: cmp > 0,
      upToDate: cmp <= 0,
      behind: cmp < 0,
      release: {
        tag: release.tag,
        version: release.version,
        name: release.name,
        body: release.body,
        htmlUrl: release.htmlUrl,
        publishedAt: release.publishedAt,
        prerelease: release.prerelease,
        assets: release.assets,
      },
      repoUrl: REPO_URL,
      releasesUrl: RELEASES_URL,
      restartRequired: pendingRestart !== null,
      installedVersion: pendingRestart?.version ?? null,
      checkedAt: stamp,
    };
    cached = { at: stamp, release, result };
    return result;
  }

  async function install() {
    if (installing) return { ok: false, code: "busy", message: "已有更新正在安装，请稍候。" };
    if (pendingRestart) return { ok: true, alreadyInstalled: true, installed: pendingRestart.version, requiresRestart: true, message: `v${pendingRestart.version} 已安装，重启 DSH 后生效。` };
    installing = true;
    try {
      const state = await check({ force: true });
      if (!state.ok) return state;
      if (!state.hasUpdate) return { ok: false, code: "up-to-date", message: "当前已经是最新版本，无需安装。" };
      const profileDir = detectProfileDir({ env, dshHome, selfDir });
      if (!profileDir) {
        return { ok: false, code: "profile-not-found", message: "无法确定当前运行的是哪个 DSH profile。请让 DSH 进程提供 DSH_PROFILE_DIR，或手动下载 Release 安装包。", release: state.release, repoUrl: REPO_URL };
      }
      const release = cached.release;
      const result = await installReleaseToProfile({ release, profileDir, dshHome, env, logger, fetchImpl, runPnpm });
      if (!result.ok) return { ...result, release: state.release };
      pendingRestart = { version: result.installed, at: now() };
      cached = null;
      return { ...result, ok: true, alreadyInstalled: false, release: state.release };
    } catch (error) {
      return { ok: false, code: "install-failed", message: String(error?.message ?? error), release: cached?.release ?? null };
    } finally {
      installing = false;
    }
  }

  return { check, install, currentVersion, get pendingRestart() { return pendingRestart; } };
}
