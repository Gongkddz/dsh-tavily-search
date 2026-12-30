# Changelog

## 1.3.1 — 2026-12-31

### Compatibility

- Changed `engines.dsh` (and the mirrored `dsh.engines.dsh`) to the lower-bound-only range `>=0.2.1-rc.2`. The old `<0.4.0-0` split and `^0.4.0-rc.2` cap are gone, so future DSH releases (including prereleases, which DSH's loader matches with `includePrerelease: true`) pass the version gate without another plugin release.
- Removed the obsolete static `dsh.compatibility.dshReleases` whitelist. The declared SemVer range is the single source of truth; the plugin will be updated only when a DSH change actually breaks it.
- No runtime search, key, settings, update, or native-panel behavior changed. The supported floor `0.2.1-rc.2` is unchanged.
- Updated package version, README install examples, and release notes to `1.3.1`.

### Verified

- Re-ran 47 offline tests after the compatibility and version changes: all pass.
- Syntax check: 18 JS files pass; built-in native view/data checks pass.
- SemVer check: `>=0.2.1-rc.2` accepts `0.4.0-rc.2`, `0.4.0`, `0.5.0-rc.1`, and `1.0.0` with `includePrerelease: true`. Real Tavily credits were not spent for this release.

## 1.3.0 — 2026-12-30

### Compatibility

- Declared support for DSH `0.4.0-rc.2` in both `engines.dsh` and `dsh.engines.dsh`:
  `>=0.2.1-rc.2 <0.4.0-0 || ^0.4.0-rc.2`. Existing DSH 0.2/0.3 support is unchanged.
- Added DSH `0.4.0-rc.1` and `0.4.0-rc.2` as compatible releases in the package compatibility map.
- No runtime search, key, settings, or update behavior changed. DSH's `rc.1 → rc.2` change concerns POSIX file modes only and does not affect this Windows-verified plugin.
- Updated package version, README install examples, and release notes to `1.3.0`.

### Verified

- Re-ran 47 offline tests after the compatibility and version changes: all pass.
- Syntax check: 18 JS files pass; built-in native view/data checks pass.
- Verified against DSH `0.4.0-rc.2` bundle listing with zero incompatibility errors. Real Tavily credits were not spent for this release.

## 1.2.0 — 2026-12-24

### Added

- Multi-key load balancing is now an explicit, visible switch instead of an invisible behavior change. `keyLoadBalancing` defaults to `true` and can be turned off by the user.
- The web settings page shows “多 Key 负载均衡” as a switch (on by default); the strategy selector (round-robin / random) only appears while load balancing is on.
- The DSH Go native panel now exposes the same load-balancing switch and strategy selector in its settings form, saved through the same whitelisted config path.
- Turning load balancing off keeps quota/failure cooldown and failover, but always prefers the first usable key (in configured order) instead of spreading requests across the pool.

### Verified

- 47 offline tests pass, covering the default-on switch in the web UI, the native panel setting round trip, and the off-behavior (fixed first usable key, failover on 432 still works).

## 1.1.0 — 2026-12-24

### Added

- Multi-key pool load balancing with a configurable `keyStrategy`: `round-robin` (default, sequential rotation) or `random`. Switch it in the web settings page under “多 Key 负载均衡”.
- Concurrent requests are balanced by least in-flight requests: each request reserves a key as soon as it starts and releases it when it finishes, so three simultaneous searches spread across three idle keys instead of landing on the same one.
- Cooling keys (quota exhausted, rate-limited, invalid or repeatedly failing) are skipped; a key-level failure cools that key and retries the next usable key within the same request. `Retry-After` and quota reset hints continue to be honoured.
- New tests cover sequential rotation, concurrent reservation and release, random strategy and unknown-strategy fallback.

### Notes

- Tavily applies rate limits per account/organization. Keys in the same organization share that limit, so rotating them cannot exceed it; load balancing helps when keys belong to different accounts or environments.

## 1.0.1 — 2026-12-18

### Added

- Version & updates card in the web settings page and in the DSH Go native panel.
- Checks the latest GitHub Release (`Gongkddz/dsh-tavily-search`), shows version, publish date and the full release notes.
- Download & install: downloads the release tarball to `~/.dsh/tavily-search-updates/`, verifies GitHub's sha256 digest, backs up the profile metadata and installs via the profile's pnpm. Asks for a DSH restart and remembers the pending restart state.
- Update check is cached for 5 minutes in the host; failures (offline, rate limit, missing digest/profile/pnpm) are reported without affecting search.
- Linked development installs (`link:`) are refused explicitly instead of reporting a false success.


## 1.0.0 — 2026-12-18

First release of the independent Tavily-only fork.

### Added / changed

- `tavily` search provider takes over DSH `web_search`; Basic by default (1 credit), Advanced toggle (2 credits, default results 5 → 10).
- `tavily` fetch provider takes over DSH `web_fetch`: Tavily Extract first, then local direct HTTP + HTML extraction (including the WeChat hidden-content fix) and a headless system browser fallback.
- Extra Tavily tools: `tavily_search`, `tavily_extract`, `tavily_crawl`, `tavily_map`, `tavily_research` (off by default), `tavily_usage`.
- Multi-key store in the DSH credential center (`TAVILY_API_KEY`, newline separated) with read-only `/usage` verification on add, duplicate rejection, delete by fingerprint, round-robin rotation, key-level cooldown on 401/403/432/429/network failures, and keyless fallback for search/extract.
- Per-key and total monthly credit cards from Tavily `GET /usage`; server-side caching/throttling, no background polling.
- New card-based web settings page, mobile-first with 44px+ targets, 16px inputs, safe areas and a sticky save bar.
- Native DSH Go panel (`Tavily 搜索`) and composer strip (`Tavily <n> Key · <remaining>`), validated against the DSH Go plugin-kit.
- Removed every non-Tavily provider, language pool, external engine, MCP server, academic/vertical/weather tools and updater from the previous fork work.

### Attribution

Derived from DSH Free Search (https://github.com/DDDMUC/dsh-free-search, MIT) and the author's earlier fork work; see `NOTICE`.

### Verified

- 29 offline tests (core, fake-DSH integration, React render) pass.
- Real DSH 0.3.0-rc.3 web boot in an isolated test profile writes `web.searchProvider=tavily` and `web.fetchProvider=tavily`; settings bridge returns the three configured keys and their monthly allowances.
- Live Tavily smoke: 3 search results (1 credit) with failover from an exhausted key to a ready key, Extract success, local direct fallback success.
- Real-device DSH Go not yet tested; native manifest/views validated with plugin-kit.
