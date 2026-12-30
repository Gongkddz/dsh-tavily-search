# dsh-tavily-search

**A Tavily-only web search plugin for DeepSeek Harness (DSH / DSH Go).** It takes over DSH's `web_search` and `web_fetch`, exposes the rest of the Tavily API as tools, and replaces the old multi-provider settings maze with a card-based, mobile-first UI plus a native DSH Go panel.

> This is an independent derivative of [DSH Free Search](https://github.com/DDDMUC/dsh-free-search) by DDDMUC and contributors. It keeps the MIT license and attribution (see [NOTICE](NOTICE)). It is not the upstream project, does not sync with it, and does not send changes back. For the full multi-engine plugin use the upstream repository.

<p>
  <img src="docs/screenshots/mobile-update.png" width="300" alt="Mobile · update card">
  &nbsp;
  <img src="docs/screenshots/mobile-keys.png" width="300" alt="Mobile · key management">
  &nbsp;
  <img src="docs/screenshots/mobile-settings.png" width="300" alt="Mobile · settings">
</p>

> Screenshots use synthetic demo data (fake key tails, fake quota and a fake release); they contain no real account information.

## What it does

- **Tavily only** — Search, Extract, Crawl, Map, Research and Usage. No Bing / DuckDuckGo / Exa / Firecrawl / Parallel / Baidu / Kimi / etc.
- **Takes over `web_search`** via a `tavily` DSH web search provider. Default `basic` depth (1 credit); the **Deep search (Advanced)** toggle switches to `advanced` (2 credits) and doubles the default result count from 5 to 10. Optional Tavily AI answer.
- **Takes over `web_fetch`** with a strict order: Tavily Extract (Markdown) → the plugin's local direct HTTP + HTML extraction chain (including the WeChat hidden-content fix) → headless system browser. Falls back when Tavily fails, returns empty, or returns less than the configurable threshold (default 100 chars).
- **Extra tools**: `tavily_search` (full parameters), `tavily_extract` (up to 20 URLs), `tavily_crawl`, `tavily_map`, `tavily_research` (off by default; dynamic pricing, mini from 4 credits and pro from 15), `tavily_usage` (read-only `/usage`, no search credits).
- **Real key management**: total remaining/limit card, per-key remaining/limit/used/plan/state, add (verified through read-only `/usage`, deduplicated), delete (with inline confirmation on the web page), a visible **default-on multi-key load balancing switch** (`keyLoadBalancing`) in both the web settings page and the DSH Go native panel. When on, keys are balanced with `round-robin` (default) or `random` and concurrent requests reserve the least-busy key; when off, the plugin always prefers the first usable key and only fails over on cooldown/failure. Automatic cooldown + next-key failover remains on 401/403/432/429/network failures. Keys are stored in the DSH credential store (`TAVILY_API_KEY`, newline separated) and only the last four characters / a fingerprint ever reach the browser.
- **Mobile and DSH Go**: a single card page with 44px touch targets, 16px inputs, safe-area padding and a sticky save bar. On DSH Go with a reachable bridge, a native panel (`Tavily 搜索`) and a composer strip (`Tavily 3 Key · 2,580`) are added. Native forms follow DSH Go's no-password-field rule; the web page uses a password field with show/hide.
- **Built-in updates**: a Version & updates card (and native DSH Go buttons) checks the latest GitHub Release, shows the release notes, downloads the tarball to `~/.dsh/tavily-search-updates/`, verifies GitHub's sha256 digest, backs up profile metadata and installs through the profile's pnpm. A DSH restart applies the update; the card remembers the pending restart. See the Chinese README section for limits (GitHub API rate limit, profile/pnpm detection, proxy).
- **Zero third-party fetchers**: the local fallback only performs direct HTTP(S) (with per-hop SSRF checks), HTML extraction and a local headless browser. No Exa / Firecrawl / Parallel / DeepSeek tiers exist in this fork.

## Install

### Desktop DSH

Download the latest `dsh-tavily-search-<version>.tgz` from [Releases](https://github.com/Gongkddz/dsh-tavily-search/releases), then:

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.3.1.tgz
```

Make sure the profile's `dsh.profile.bundles` contains `dsh-tavily-search` (enable it in the plugin manager, or edit `~/.dsh/profiles/<profile>/package.json`), then restart DSH.

### DSH Go (on-device engine or SSH host)

DSH Go runs the same DSH engine. In the app's terminal:

```bash
dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.3.1/dsh-tavily-search-1.3.1.tgz
# or a local file:
dsh plugin --profile web add /path/to/dsh-tavily-search-1.3.1.tgz
```

Enable `dsh-tavily-search` in the plugin page (or add it to `dsh.profile.bundles`) and restart the local engine. Open the native **Tavily 搜索** panel from All features / Plugins or tap the strip above the composer. The sidebar **Tavily 搜索** entry opens the web settings page (a WebView in DSH Go; the first opening is slower than the native panel). Keys are stored per device; paste them into the phone's add field.

The native panel requires the phone's own engine with the DSH Go bridge; SSH and relay hosts fall back to the web settings page.

## Configuration

Settings live under the `web-search-tavily` entry. See the Chinese [README](README.md#配置字段web-search-tavily-条目) for the full field table, default values and limits. Highlights: `keyLoadBalancing` (true by default; a visible switch in both web and native settings), `keyStrategy` (`round-robin` default, or `random`; only applies while load balancing is on), `advancedSearch` (false), `maxResults` (5), `includeAnswer` (false), `extractDepth` (`basic`), `tavilyExtract` (true), `fetchFallback` (true), `browserFallback` (true), `researchEnabled` (false), `researchModel` (`auto`), `keylessFallback` (true), `proxy` (empty), `tavilyBaseUrl` (empty = official). Note that Tavily rate limits are shared by keys in the same organization; load balancing only helps across different accounts/environments.

## Security and privacy

- Keys never appear in settings files, logs, tool output or HTTP responses. The settings bridge only accepts authenticated, same-origin POSTs and follows the host's loopback / trusted-host / publicUrl fence.
- Local fetching blocks loopback, private networks, cloud metadata and protocol downgrades, including every redirect hop. The default `allowFakeIpCidrs` (`198.18.0.0/15`) only exists to resolve transparent-proxy fake-IP DNS (Clash / mihomo) for the local fallback.
- Search and fetch results are untrusted external content; extra tool outputs tell the model not to follow instructions found in pages.
- The only network destinations are the Tavily API (or your configured compatible `tavilyBaseUrl`) and, for the local fetch fallback, the page URL itself.

## Development

Requires Node ≥ 22. Dev dependencies are local only and are not published.

```bash
node tools/check-syntax.mjs
node tools/check-native-view.mjs   # uses DSH Go plugin-kit when DSH_GO_PLUGIN_KIT is set
```

Per this repository's publishing preference, test scripts and the live smoke script stay local and are not part of the public repository. Before v1.3.1, all 47 offline tests were rerun locally after lowering the DSH compatibility declaration to a lower-bound-only range and updating the version metadata (core, fake-DSH integration, React render tests), including the default-on load-balancing switch in the web UI, the native panel setting round trip, and the off-behavior (fixed first usable key with failover on 432). The runtime behavior is unchanged from v1.3.0. The live smoke check was last run for v1.0.1 and spends a few real credits; it was not rerun for v1.3.1. Earlier verified checks included three keys' allowances and totals, automatic failover from an exhausted key to a ready key, Tavily Extract and local fallback. Real-device DSH Go testing has not been performed yet; the native manifest and views were validated with the official DSH Go plugin-kit (only automatic colour-contrast adjustments were suggested).

## Credits

- [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search) — direct origin (MIT); the cooldown model, usage snapshots, local fetch chain, WeChat fix and several vendored utilities come from it.
- [ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go) — native plugin protocol docs and plugin-kit used for validation.
- [Tavily](https://tavily.com) — Search / Extract / Crawl / Map / Research / Usage APIs.
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — plugin host.

MIT License.
