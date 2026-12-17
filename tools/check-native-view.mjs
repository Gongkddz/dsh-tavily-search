// Validate the DSH Go manifest and native views. When the DSH Go plugin-kit is
// available (DSH_GO_PLUGIN_KIT=/path/to/sdk/plugin-kit or node_modules/@dsh-go/plugin-kit),
// run its own checker. Otherwise fall back to the structural checks below.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const manifest = pkg.dshGo;
const problems = [];
if (!manifest || manifest.v !== 1) problems.push("dshGo.v must be 1");
if (!manifest?.contributes || typeof manifest.contributes !== "object") problems.push("dshGo.contributes is missing");
if (JSON.stringify(manifest ?? {}).length > 16 * 1024) problems.push("dshGo manifest is over 16 KiB");
const strip = manifest?.contributes?.["composer.strip"] ?? [];
const panels = manifest?.contributes?.panels ?? [];
if (strip.length > 1) problems.push("at most one composer.strip per plugin");
if (panels.length > 4) problems.push("at most four panels per plugin");
const panelIds = new Set(panels.map((p) => p.id));
for (const s of strip) {
  if (s.panel && !panelIds.has(s.panel)) problems.push(`strip ${s.id} points at unknown panel ${s.panel}`);
  if (s.text && String(s.text).length > 24) problems.push(`strip ${s.id} text exceeds 24 chars`);
}
if (!panelIds.has("keys")) problems.push("missing keys panel");

const { nativeData } = await import(pathToFileURL(path.join(root, "lib/native.js")).href);

function walk(node, depth, count) {
  if (depth > 8) problems.push("view nesting exceeds 8 levels");
  count.n += 1;
  if (count.n > 120) return;
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, depth, count);
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "options" && Array.isArray(value) && value.length > 24) problems.push("select/options > 24 entries");
    walk(value, depth + 1, count);
  }
}

for (const locale of ["zh-CN", "en-US"]) {
  const data = nativeData(
    {
      quota: {
        keys: [
          { id: "a", index: 1, hint: "····1111", state: "ready", usage: { remaining: 900, limit: 1000, usage: 100, plan: "Researcher" } },
          { id: "b", index: 2, hint: "····2222", state: "exhausted", usage: { remaining: 0, limit: 1000, usage: 1000, plan: "Researcher" } },
        ],
        summary: { keyCount: 2, readyCount: 1, totalRemaining: 900, totalLimit: 2000 },
      },
      config: { advancedSearch: false, includeAnswer: false, researchModel: "auto", researchEnabled: false },
    },
    locale,
  );
  if (data.metrics.keyCount !== "2" || data.rows.length !== 2) problems.push(`nativeData(${locale}) did not produce two keys`);
  if (typeof data.form.key !== "string" || typeof data.settings.researchEnabled !== "boolean") problems.push(`nativeData(${locale}) is missing form/settings fields`);
  const bytes = Buffer.byteLength(JSON.stringify(data), "utf8");
  if (bytes > 16 * 1024) problems.push(`native data(${locale}) exceeds 16 KiB`);
}

const kitCandidates = [
  process.env.DSH_GO_PLUGIN_KIT,
  path.join(root, "node_modules", "@dsh-go", "plugin-kit"),
].filter(Boolean);
const kit = kitCandidates.find((dir) => fs.existsSync(path.join(dir, "bin", "check.mjs")));
if (kit) {
  const run = spawnSync(process.execPath, [path.join(kit, "bin", "check.mjs"), root, "--load", "--lang", "zh"], { stdio: "inherit" });
  if (run.status !== 0) problems.push("DSH Go plugin-kit check failed");
  console.log("Validated with DSH Go plugin-kit at", kit);
} else {
  console.log("DSH Go plugin-kit not found; used built-in structural checks (set DSH_GO_PLUGIN_KIT to run the official checker)");
}

if (problems.length > 0) {
  console.error("Native view problems:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Native manifest + view/data checks passed");
