window.__ModuleLoader__.load({
  id: "dsh-tavily-search",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const { useState, useEffect, useCallback, useMemo, useRef } = React;
    const API = "/api/dsh-tavily-search";

    const STR = {
      zh: {
        brand: "Tavily 搜索",
        tagline: "只用 Tavily · 为 agent 优化的 Markdown 搜索与网页获取",
        refresh: "刷新额度",
        refreshing: "刷新中…",
        totalRemaining: "总剩余",
        credits: "credits",
        keyCount: "Key 数量",
        readyCount: "可用",
        used: "已用",
        limit: "上限",
        remaining: "剩余",
        monthly: "本月额度",
        noQuota: "还没有额度数据",
        updated: "更新于",
        never: "尚未更新",
        sumNote: "不同账号的 Key 额度可直接相加；同一账号的多把 Key 共享额度，合计会重复计算。",
        keysTitle: "Key 管理",
        keysUnit: "把",
        addTitle: "添加 Key",
        addPlaceholder: "粘贴 Tavily API Key（tvly-…）",
        addButton: "添加并验证",
        adding: "验证中…",
        addHint: "添加时调用只读 /usage 验证并读取额度，不消耗搜索 credits；Key 只保存在本机凭据里，不会回传到页面。",
        show: "显示",
        hide: "隐藏",
        emptyTitle: "还没有添加 Key",
        emptyText: "添加一把 Tavily API Key 即可开始。未添加时，搜索与提取会尝试 Tavily 的免 Key 匿名额度（限流较严）。",
        readOnlyEnv: "当前 Key 来自环境变量 TAVILY_API_KEY，只能在外部修改；在设置页删除环境变量后即可在这里管理。",
        sourceCredentials: "凭据中心",
        sourceState: "插件本地存储",
        sourceEnv: "环境变量",
        delete: "删除",
        confirmDelete: "确认删除？",
        cancel: "取消",
        cooling: "冷却中",
        exhausted: "额度耗尽",
        invalid: "Key 无效",
        keyError: "查询失败",
        ready: "可用",
        unknown: "未知",
        coolUntil: "冷却至",
        searchSettings: "搜索设置",
        searchHint: "日常搜索的默认行为；每个工具也可以单独传参覆盖。",
        keyStrategy: "分配策略",
        keyStrategyDesc: "仅负载均衡开启时生效：顺序轮询依次轮流最均匀；随机从当前最空闲的可用 Key 中随机挑一把。同一 Tavily 组织下的 Key 共享官方限流，轮换无法突破该限制。",
        keyLoadBalancing: "多 Key 负载均衡",
        keyLoadBalancingDesc: "默认开启。多把 Key 可用时自动分摊请求；关闭后固定优先使用第一把可用 Key，仅在额度耗尽、被限流或失败时切换到下一把。",
        strategyRoundRobin: "顺序轮询（推荐）",
        strategyRandom: "随机选择",
        advancedSearch: "深度搜索（Advanced）",
        advancedSearchDesc: "质量更高，消耗 2 倍 credits；默认结果数从 5 条变 10 条。",
        includeAnswer: "附带 AI 摘要",
        includeAnswerDesc: "让 Tavily 在来源之外再生成一段简短回答。",
        resultsPerSearch: "每次搜索结果数",
        resultsHint: "开启深度搜索时自动翻倍（最多 20 条）。",
        fetchSettings: "网页获取（web_fetch）",
        extractDepth: "Tavily 提取深度",
        depthBasic: "Basic · 1 credit / 5 页",
        depthAdvanced: "Advanced · 2 credits / 5 页",
        tavilyExtract: "优先使用 Tavily Extract",
        tavilyExtractDesc: "返回 Markdown 正文；关闭后直接走本地抓取。",
        fetchFallback: "失败时使用本地抓取兜底",
        fetchFallbackDesc: "Tavily 失败、为空或内容过少时，依次尝试直连 HTTP 与无头浏览器。",
        researchSettings: "深度研究（Research）",
        researchEnabled: "启用深度研究工具",
        researchEnabledDesc: "默认关闭以免误用。开启后模型可调用 tavily_research；费用动态，mini 最低 4 credits、pro 最低 15 credits。",
        researchModel: "默认研究模型",
        modelAuto: "自动（auto）",
        modelMini: "mini · 更快更便宜",
        modelPro: "pro · 更全面更贵",
        advanced: "高级设置",
        showAdvanced: "展开高级设置",
        hideAdvanced: "收起高级设置",
        maxResults: "默认结果数",
        minTavilyChars: "Tavily 内容过少阈值（字符）",
        minTavilyCharsDesc: "Tavily 提取正文少于这个长度时改用本地抓取兜底。",
        includeRawContent: "搜索时附带网页原文",
        includeRawContentDesc: "对应 raw_content，输出会明显变长。",
        keylessFallback: "允许免 Key 匿名额度兜底",
        keylessFallbackDesc: "所有 Key 都不可用时，搜索与提取尝试 Tavily 免费匿名额度。",
        proxy: "代理地址（可选）",
        proxyDesc: "http://、https://、socks5://；留空则跟随环境变量代理。",
        browserFallback: "无头浏览器兜底",
        browserFallbackDesc: "直连也拿不到正文时，尝试本机 Edge / Chrome 渲染。",
        browserPath: "浏览器可执行文件路径（可选）",
        baseUrl: "Tavily 兼容 API 地址（可选）",
        baseUrlDesc: "留空使用官方 https://api.tavily.com。",
        save: "保存设置",
        saving: "保存中…",
        saved: "设置已保存",
        unsaved: "有未保存的更改",
        dismiss: "关闭提示",
        loadFailed: "加载设置失败",
        addFailed: "添加 Key 失败",
        removeFailed: "删除 Key 失败",
        saveFailed: "保存设置失败",
        refreshFailed: "刷新额度失败",
        throttled: "刚刚刷新过，稍后会显示最新额度。",
        added: "Key 已添加，并已验证可用。",
        removed: "Key 已删除。",
        refreshed: "额度已刷新。",
        footer: "dsh-tavily-search · 基于 DSH Free Search 的 Tavily 专属分支 · 本地版本",
        summary: (n, remaining) => (n > 0 ? `${n} 把 Key · 剩余 ${remaining}` : "未添加 Key"),
        quotaUnknown: "—",
        noteAuth: "宿主需要重新认证，请刷新页面或重启 DSH Go。",
        keyIndex: "Key",
        testPending: "正在读取额度…",
        powered: "Data from Tavily",
        updateTitle: "版本与更新",
        updateCheck: "检查更新",
        updateRecheck: "重新检查",
        updateChecking: "检查中…",
        updateCurrent: "当前版本",
        updateLatest: "最新 Release",
        updateUpToDate: "已是最新版本",
        updateBehind: "当前版本高于最新 Release",
        updateFound: "发现新版本",
        updateNotes: "更新内容",
        updateNoNotes: "这个 Release 没有附加说明。",
        updateInstall: "下载并安装",
        updateInstalling: "下载安装中…",
        updateRestart: (v) => `v${v} 已安装，重启 DSH / DSH Go 后生效。`,
        updateInstalled: (v) => `v${v} 已安装，重启 DSH 后生效。`,
        updateCheckFailed: "检查更新失败",
        updateInstallFailed: "安装更新失败",
        updatePublished: "发布于",
        updateViewRelease: "在 GitHub 查看 Release",
        updateHint: "更新来自 GitHub Releases；下载后校验 sha256，再由当前 profile 的 pnpm 安装，重启 DSH 后生效。",
        updateLoading: "正在检查最新 Release…",
        updateCheckedAt: "检查于",
      },
      en: {
        brand: "Tavily Search",
        tagline: "Tavily only · agent-ready Markdown search and web fetch",
        refresh: "Refresh quota",
        refreshing: "Refreshing…",
        totalRemaining: "Remaining",
        credits: "credits",
        keyCount: "Keys",
        readyCount: "Ready",
        used: "Used",
        limit: "Limit",
        remaining: "Left",
        monthly: "Monthly allowance",
        noQuota: "No quota data yet",
        updated: "Updated",
        never: "Never",
        sumNote: "Keys on different accounts add up; keys on the same account share one allowance, so the total would count it more than once.",
        keysTitle: "Key management",
        keysUnit: "",
        addTitle: "Add a key",
        addPlaceholder: "Paste a Tavily API key (tvly-…)",
        addButton: "Add & verify",
        adding: "Verifying…",
        addHint: "Adding calls the read-only /usage endpoint to verify the key and read its allowance; no search credits are spent. Keys stay in this device's credential store and are never sent back to the page.",
        show: "Show",
        hide: "Hide",
        emptyTitle: "No keys yet",
        emptyText: "Add a Tavily API key to get started. Without one, search and extract try Tavily's rate-limited keyless allowance.",
        readOnlyEnv: "Keys come from the TAVILY_API_KEY environment variable and cannot be managed here. Remove the variable to manage keys on this page.",
        sourceCredentials: "Credential store",
        sourceState: "Plugin private store",
        sourceEnv: "Environment",
        delete: "Delete",
        confirmDelete: "Delete this key?",
        cancel: "Cancel",
        cooling: "Cooling down",
        exhausted: "Quota used up",
        invalid: "Invalid key",
        keyError: "Lookup failed",
        ready: "Ready",
        unknown: "Unknown",
        coolUntil: "Cooling until",
        searchSettings: "Search settings",
        searchHint: "Defaults for everyday searches; each tool can override them per call.",
        keyStrategy: "Balancing strategy",
        keyStrategyDesc: "Only applies while load balancing is on: round-robin cycles evenly; random picks among the least-busy usable keys. Keys in the same Tavily organization share the official rate limit, so rotation cannot exceed it.",
        keyLoadBalancing: "Multi-key load balancing",
        keyLoadBalancingDesc: "On by default. Spreads requests across usable keys. When off, always prefers the first usable key and only switches to the next one if it is exhausted, rate-limited or fails.",
        strategyRoundRobin: "Round-robin (recommended)",
        strategyRandom: "Random",
        advancedSearch: "Deep search (Advanced)",
        advancedSearchDesc: "Higher relevance for 2× credits; default results go from 5 to 10.",
        includeAnswer: "Include AI answer",
        includeAnswerDesc: "Ask Tavily for a short generated answer in addition to sources.",
        resultsPerSearch: "Results per search",
        resultsHint: "Doubles automatically with deep search on (max 20).",
        fetchSettings: "Web fetch",
        extractDepth: "Tavily extract depth",
        depthBasic: "Basic · 1 credit / 5 pages",
        depthAdvanced: "Advanced · 2 credits / 5 pages",
        tavilyExtract: "Prefer Tavily Extract",
        tavilyExtractDesc: "Returns Markdown; turn off to go straight to the local fetch chain.",
        fetchFallback: "Fall back to local fetching",
        fetchFallbackDesc: "When Tavily fails, is empty or returns too little, try direct HTTP and a headless browser in order.",
        researchSettings: "Deep research",
        researchEnabled: "Enable the research tool",
        researchEnabledDesc: "Off by default to avoid surprise spending. Enables tavily_research; pricing is dynamic (mini from 4 credits, pro from 15).",
        researchModel: "Default research model",
        modelAuto: "Auto",
        modelMini: "mini · faster, cheaper",
        modelPro: "pro · broader, pricier",
        advanced: "Advanced",
        showAdvanced: "Show advanced settings",
        hideAdvanced: "Hide advanced settings",
        maxResults: "Default results",
        minTavilyChars: "Tavily “too little content” threshold (chars)",
        minTavilyCharsDesc: "When Tavily returns less than this, fall back to local fetching.",
        includeRawContent: "Include raw page content in searches",
        includeRawContentDesc: "Maps to raw_content; outputs get much longer.",
        keylessFallback: "Allow keyless allowance as a fallback",
        keylessFallbackDesc: "When no key is usable, search and extract try Tavily's free keyless tier.",
        proxy: "Proxy URL (optional)",
        proxyDesc: "http://, https:// or socks5://; empty follows the environment proxy.",
        browserFallback: "Headless browser fallback",
        browserFallbackDesc: "If direct HTTP cannot get the page, try a local Edge / Chrome render.",
        browserPath: "Browser executable path (optional)",
        baseUrl: "Tavily-compatible API URL (optional)",
        baseUrlDesc: "Empty uses https://api.tavily.com.",
        save: "Save settings",
        saving: "Saving…",
        saved: "Settings saved",
        unsaved: "Unsaved changes",
        dismiss: "Dismiss",
        loadFailed: "Could not load settings",
        addFailed: "Could not add the key",
        removeFailed: "Could not delete the key",
        saveFailed: "Could not save settings",
        refreshFailed: "Could not refresh quota",
        throttled: "Already refreshed recently; the newest numbers will appear shortly.",
        added: "Key added and verified.",
        removed: "Key deleted.",
        refreshed: "Quota refreshed.",
        footer: "dsh-tavily-search · Tavily-only fork of DSH Free Search · local build",
        summary: (n, remaining) => (n > 0 ? `${n} keys · ${remaining} left` : "No keys yet"),
        quotaUnknown: "—",
        noteAuth: "The host needs authentication again. Reload the page or restart DSH Go.",
        keyIndex: "Key",
        testPending: "Reading allowance…",
        powered: "Data from Tavily",
        updateTitle: "Version & updates",
        updateCheck: "Check for updates",
        updateRecheck: "Check again",
        updateChecking: "Checking…",
        updateCurrent: "Current version",
        updateLatest: "Latest release",
        updateUpToDate: "Up to date",
        updateBehind: "Current version is ahead of the latest release",
        updateFound: "New version available",
        updateNotes: "What's new",
        updateNoNotes: "This release has no notes.",
        updateInstall: "Download & install",
        updateInstalling: "Downloading & installing…",
        updateRestart: (v) => `v${v} installed. Restart DSH / DSH Go to apply.`,
        updateInstalled: (v) => `v${v} installed. Restart DSH to apply.`,
        updateCheckFailed: "Could not check for updates",
        updateInstallFailed: "Could not install the update",
        updatePublished: "Published",
        updateViewRelease: "View release on GitHub",
        updateHint: "Updates come from GitHub Releases: download, verify sha256, install with this profile's pnpm, then restart DSH to apply.",
        updateLoading: "Checking the latest release…",
        updateCheckedAt: "Checked",
      },
    };

    let hostLocale = "";

    function currentLocale() {
      if (hostLocale.toLowerCase().startsWith("zh")) return "zh";
      if (hostLocale.toLowerCase().startsWith("en")) return "en";
      try {
        const htmlLang = document.documentElement?.lang || "";
        if (htmlLang.toLowerCase().startsWith("zh")) return "zh";
        if (htmlLang.toLowerCase().startsWith("en")) return "en";
      } catch {}
      try {
        return navigator.language?.toLowerCase().startsWith("zh") ? "zh" : "en";
      } catch {
        return "zh";
      }
    }

    const CONFIG_KEYS = [
      "advancedSearch",
      "maxResults",
      "includeAnswer",
      "includeRawContent",
      "extractDepth",
      "tavilyExtract",
      "fetchFallback",
      "browserFallback",
      "browserPath",
      "minTavilyChars",
      "researchEnabled",
      "researchModel",
      "keylessFallback",
      "keyLoadBalancing",
      "keyStrategy",
      "proxy",
      "tavilyBaseUrl",
      "toolMaxChars",
    ];

    const CSS = `
.dtv-root{--dtv-bg:#f3f6fc;--dtv-card:#ffffff;--dtv-card2:#f7f9fe;--dtv-ink:#101828;--dtv-sub:#475467;--dtv-muted:#667085;--dtv-line:rgba(16,24,40,.09);--dtv-line2:rgba(16,24,40,.14);--dtv-accent:#2563eb;--dtv-accent-soft:rgba(37,99,235,.10);--dtv-good:#059669;--dtv-good-soft:rgba(5,150,105,.12);--dtv-warn:#b45309;--dtv-warn-soft:rgba(180,83,9,.13);--dtv-bad:#dc2626;--dtv-bad-soft:rgba(220,38,38,.11);--dtv-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px rgba(34,62,120,.08);--dtv-radius:20px;height:100%;min-height:0;overflow-y:auto;overflow-x:hidden;background:radial-gradient(900px 420px at 88% -12%,rgba(37,99,235,.10),transparent 62%),radial-gradient(620px 360px at -8% 12%,rgba(5,150,105,.07),transparent 66%),var(--dtv-bg);color:var(--dtv-ink);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Segoe UI",system-ui,sans-serif;box-sizing:border-box;-webkit-font-smoothing:antialiased}
html[data-theme="dark"] .dtv-root,html.dark .dtv-root,.dtv-root[data-theme="dark"]{--dtv-bg:#0c1018;--dtv-card:#151b26;--dtv-card2:#1a2230;--dtv-ink:#f2f5fb;--dtv-sub:#c3cbd9;--dtv-muted:#8e99ad;--dtv-line:rgba(255,255,255,.09);--dtv-line2:rgba(255,255,255,.16);--dtv-accent:#6ea8ff;--dtv-accent-soft:rgba(110,168,255,.14);--dtv-good:#4ade9f;--dtv-good-soft:rgba(74,222,159,.13);--dtv-warn:#fbbf24;--dtv-warn-soft:rgba(251,191,36,.14);--dtv-bad:#fb7185;--dtv-bad-soft:rgba(251,113,133,.14);--dtv-shadow:0 1px 2px rgba(0,0,0,.3),0 18px 44px rgba(0,0,0,.36);background:radial-gradient(900px 420px at 88% -12%,rgba(59,130,246,.16),transparent 62%),radial-gradient(620px 360px at -8% 12%,rgba(5,150,105,.10),transparent 66%),var(--dtv-bg)}
.dtv-root *{box-sizing:border-box}
.dtv-wrap{max-width:760px;margin:0 auto;padding:20px 16px calc(96px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px}
.dtv-hero{display:flex;align-items:center;gap:12px;padding:4px 4px 2px}
.dtv-mark{flex:none;width:46px;height:46px;border-radius:15px;background:linear-gradient(140deg,#2563eb,#06b6d4);display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 8px 22px rgba(37,99,235,.32)}
.dtv-heroText{min-width:0;flex:1}
.dtv-title{margin:0;font-size:22px;line-height:1.2;font-weight:750;letter-spacing:-.02em}
.dtv-tagline{margin:3px 0 0;font-size:12.5px;line-height:1.45;color:var(--dtv-muted)}
.dtv-iconBtn{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:0 12px;border:1px solid var(--dtv-line);border-radius:13px;background:var(--dtv-card);color:var(--dtv-ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.dtv-iconBtn:hover{border-color:var(--dtv-line2)}
.dtv-iconBtn:disabled{opacity:.55;cursor:default}
.dtv-card{background:var(--dtv-card);border:1px solid var(--dtv-line);border-radius:var(--dtv-radius);box-shadow:var(--dtv-shadow);padding:18px;min-width:0}
.dtv-overview{background:linear-gradient(145deg,rgba(37,99,235,.09),rgba(6,182,212,.05) 55%,transparent 100%),var(--dtv-card)}
.dtv-overviewTop{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
.dtv-bigLabel{font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--dtv-sub)}
.dtv-big{font-size:40px;line-height:1.05;font-weight:800;letter-spacing:-.04em;font-variant-numeric:tabular-nums;margin-top:6px}
.dtv-bigUnit{font-size:14px;font-weight:650;color:var(--dtv-muted);margin-left:5px;letter-spacing:0}
.dtv-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:650;line-height:1.2;background:var(--dtv-accent-soft);color:var(--dtv-accent);white-space:nowrap}
.dtv-pill.good{background:var(--dtv-good-soft);color:var(--dtv-good)}
.dtv-pill.warn{background:var(--dtv-warn-soft);color:var(--dtv-warn)}
.dtv-pill.bad{background:var(--dtv-bad-soft);color:var(--dtv-bad)}
.dtv-pill.mute{background:var(--dtv-card2);color:var(--dtv-muted)}
.dtv-bar{height:8px;border-radius:999px;background:var(--dtv-line);overflow:hidden;margin-top:12px}
.dtv-bar > i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#2563eb,#22c1c3);transition:width .35s ease}
.dtv-bar.warn > i{background:linear-gradient(90deg,#f59e0b,#fb923c)}
.dtv-bar.bad > i{background:linear-gradient(90deg,#ef4444,#f87171)}
.dtv-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.dtv-metric{background:var(--dtv-card2);border:1px solid var(--dtv-line);border-radius:14px;padding:10px 11px;min-width:0}
.dtv-metricLabel{font-size:11px;color:var(--dtv-muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtv-metricValue{font-size:19px;font-weight:750;margin-top:3px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.dtv-meta{font-size:12px;line-height:1.55;color:var(--dtv-muted);margin-top:10px}
.dtv-meta b{color:var(--dtv-sub);font-weight:650}
.dtv-sectionHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.dtv-h2{margin:0;font-size:16.5px;font-weight:750;letter-spacing:-.01em}
.dtv-h2Sub{font-size:12px;color:var(--dtv-muted);font-weight:500;margin-left:6px}
.dtv-fieldLabel{font-size:12.5px;font-weight:650;color:var(--dtv-sub);margin-bottom:6px;display:block}
.dtv-addRow{display:flex;gap:8px;align-items:stretch}
.dtv-addActions{display:flex;gap:8px;align-items:stretch;flex:none}
.dtv-input{width:100%;min-width:0;height:46px;border:1px solid var(--dtv-line2);border-radius:13px;background:var(--dtv-card2);color:var(--dtv-ink);padding:0 13px;font:inherit;font-size:16px;outline:none;transition:border-color .15s,box-shadow .15s}
.dtv-input:focus{border-color:var(--dtv-accent);box-shadow:0 0 0 3px var(--dtv-accent-soft);background:var(--dtv-card)}
.dtv-input::placeholder{color:var(--dtv-muted);opacity:.85}
.dtv-input.small{height:42px;font-size:14px}
.dtv-select{width:100%;height:44px;border:1px solid var(--dtv-line2);border-radius:12px;background:var(--dtv-card2);color:var(--dtv-ink);padding:0 10px;font:inherit;font-size:14px;outline:none}
.dtv-textarea{width:100%;border:1px solid var(--dtv-line2);border-radius:13px;background:var(--dtv-card2);color:var(--dtv-ink);padding:10px 12px;font:inherit;font-size:14px;min-height:44px;outline:none}
.dtv-btn{flex:none;min-height:46px;border-radius:13px;border:1px solid transparent;padding:0 15px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;transition:opacity .15s,transform .08s}
.dtv-btn:active{transform:scale(.985)}
.dtv-btn:disabled{opacity:.5;cursor:default}
.dtv-btn.primary{background:linear-gradient(140deg,#2563eb,#1d4ed8);color:#fff;box-shadow:0 6px 16px rgba(37,99,235,.28)}
.dtv-btn.ghost{background:var(--dtv-card2);border-color:var(--dtv-line2);color:var(--dtv-ink)}
.dtv-btn.danger{background:var(--dtv-bad-soft);color:var(--dtv-bad)}
.dtv-addHelp{font-size:12px;line-height:1.55;color:var(--dtv-muted);margin:8px 0 0}
.dtv-notice{margin-top:10px;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.5;display:flex;gap:8px;align-items:flex-start;justify-content:space-between}
.dtv-notice.good{background:var(--dtv-good-soft);color:var(--dtv-good)}
.dtv-notice.warn{background:var(--dtv-warn-soft);color:var(--dtv-warn)}
.dtv-notice.bad{background:var(--dtv-bad-soft);color:var(--dtv-bad)}
.dtv-notice.info{background:var(--dtv-accent-soft);color:var(--dtv-accent)}
.dtv-notice button{background:none;border:0;color:inherit;font:inherit;font-size:12px;cursor:pointer;opacity:.8;padding:2px 4px;flex:none}
.dtv-keys{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.dtv-key{border:1px solid var(--dtv-line);border-radius:15px;padding:12px 13px;background:var(--dtv-card2);min-width:0}
.dtv-keyTop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dtv-keyName{font-size:14px;font-weight:700;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.dtv-keyHint{font-size:12.5px;color:var(--dtv-muted);font-variant-numeric:tabular-nums;font-weight:500}
.dtv-keyNums{font-size:13px;color:var(--dtv-sub);margin-top:7px;line-height:1.5;font-variant-numeric:tabular-nums}
.dtv-keyNums b{color:var(--dtv-ink);font-weight:700}
.dtv-keyBar{height:5px;border-radius:999px;background:var(--dtv-line);overflow:hidden;margin-top:8px}
.dtv-keyBar > i{display:block;height:100%;border-radius:999px;background:var(--dtv-accent)}
.dtv-keyBar.warn > i{background:var(--dtv-warn)}
.dtv-keyBar.bad > i{background:var(--dtv-bad)}
.dtv-keyFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap}
.dtv-keyNotes{font-size:12px;color:var(--dtv-muted);line-height:1.45;min-width:0;flex:1;word-break:break-word}
.dtv-keyActions{display:flex;gap:6px;flex:none}
.dtv-linkBtn{border:1px solid var(--dtv-line2);background:var(--dtv-card);color:var(--dtv-sub);border-radius:9px;min-height:34px;padding:0 10px;font:inherit;font-size:12px;font-weight:650;cursor:pointer}
.dtv-linkBtn.danger{color:var(--dtv-bad);border-color:var(--dtv-bad-soft);background:var(--dtv-bad-soft)}
.dtv-linkBtn.primary{background:var(--dtv-bad);color:#fff;border-color:transparent}
.dtv-empty{border:1px dashed var(--dtv-line2);border-radius:15px;padding:18px 14px;text-align:center;margin-top:14px;background:var(--dtv-card2)}
.dtv-emptyIcon{width:38px;height:38px;border-radius:12px;margin:0 auto 8px;background:var(--dtv-accent-soft);color:var(--dtv-accent);display:flex;align-items:center;justify-content:center}
.dtv-emptyTitle{font-size:14px;font-weight:700}
.dtv-emptyText{font-size:12.5px;line-height:1.55;color:var(--dtv-muted);margin-top:4px}
.dtv-group{border-top:1px solid var(--dtv-line);padding-top:14px;margin-top:14px}
.dtv-group:first-of-type{border-top:0;padding-top:0;margin-top:0}
.dtv-groupTitle{font-size:13px;font-weight:750;color:var(--dtv-sub);margin:0 0 4px;letter-spacing:.01em}
.dtv-groupHint{font-size:12px;line-height:1.5;color:var(--dtv-muted);margin:0 0 10px}
.dtv-switchRow{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 0;min-width:0}
.dtv-switchText{min-width:0;flex:1}
.dtv-switchTitle{font-size:14px;font-weight:650;line-height:1.35}
.dtv-switchDesc{font-size:12px;line-height:1.5;color:var(--dtv-muted);margin-top:2px}
.dtv-switch{flex:none;position:relative;width:50px;height:30px;border-radius:999px;border:0;padding:0;background:var(--dtv-line2);cursor:pointer;transition:background .18s;margin-top:2px}
.dtv-switch[aria-checked="true"]{background:var(--dtv-accent)}
.dtv-switch::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(16,24,40,.25);transition:transform .18s}
.dtv-switch[aria-checked="true"]::after{transform:translateX(20px)}
.dtv-inline{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;flex-wrap:wrap}
.dtv-inlineLabel{font-size:14px;font-weight:650;min-width:0}
.dtv-inlineDesc{font-size:12px;color:var(--dtv-muted);line-height:1.45;margin-top:2px}
.dtv-inlineControl{flex:none;min-width:132px;max-width:100%}
.dtv-seg{display:flex;gap:4px;background:var(--dtv-card2);border:1px solid var(--dtv-line);padding:3px;border-radius:12px}
.dtv-segBtn{flex:1;border:0;background:transparent;color:var(--dtv-sub);border-radius:9px;min-height:36px;padding:0 10px;font:inherit;font-size:12px;font-weight:650;cursor:pointer;white-space:nowrap}
.dtv-segBtn[aria-pressed="true"]{background:var(--dtv-card);color:var(--dtv-accent);box-shadow:0 1px 3px rgba(16,24,40,.10)}
.dtv-advBtn{width:100%;min-height:44px;border:1px solid var(--dtv-line);border-radius:12px;background:var(--dtv-card2);color:var(--dtv-sub);font:inherit;font-size:13px;font-weight:650;cursor:pointer;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:6px}
.dtv-advBox{border-top:1px solid var(--dtv-line);margin-top:12px;padding-top:4px}
.dtv-field{padding:8px 0}
.dtv-fieldGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dtv-savebar{position:sticky;bottom:0;z-index:5;margin:2px -16px calc(-96px - env(safe-area-inset-bottom,0px));padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:color-mix(in srgb,var(--dtv-bg) 88%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--dtv-line);display:flex;align-items:center;justify-content:space-between;gap:10px}
.dtv-saveText{font-size:12.5px;color:var(--dtv-muted);min-width:0}
.dtv-saveText.dirty{color:var(--dtv-warn);font-weight:650}
.dtv-savebar .dtv-btn{min-width:128px}
.dtv-footer{font-size:11.5px;color:var(--dtv-muted);text-align:center;line-height:1.55;padding:2px 6px 6px}
.dtv-loading{padding:44px 20px;text-align:center;color:var(--dtv-muted);font-size:14px}
.dtv-spinner{width:22px;height:22px;border-radius:50%;border:2.5px solid var(--dtv-line2);border-top-color:var(--dtv-accent);animation:dtvspin .8s linear infinite;margin:0 auto 10px}
@keyframes dtvspin{to{transform:rotate(360deg)}}
.dtv-summary{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid var(--dtv-line);border-radius:15px;background:var(--dtv-card);color:var(--dtv-ink);min-width:0}
.dtv-summaryMark{flex:none;width:34px;height:34px;border-radius:11px;background:linear-gradient(140deg,#2563eb,#06b6d4);color:#fff;display:flex;align-items:center;justify-content:center}
.dtv-summaryMain{min-width:0;flex:1}
.dtv-summaryTitle{font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtv-summarySub{font-size:12px;color:var(--dtv-muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtv-updateHead{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.dtv-updateGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.dtv-updateBox{background:var(--dtv-card2);border:1px solid var(--dtv-line);border-radius:13px;padding:10px 12px;min-width:0}
.dtv-updateLabel{font-size:11px;color:var(--dtv-muted);font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.dtv-updateValue{font-size:18px;font-weight:750;margin-top:3px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.dtv-releaseName{font-size:14px;font-weight:700;margin-top:12px;line-height:1.4}
.dtv-releaseNotes{margin:8px 0 0;max-height:230px;overflow:auto;white-space:pre-wrap;word-break:break-word;background:var(--dtv-card2);border:1px solid var(--dtv-line);border-radius:13px;padding:11px 12px;font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dtv-sub)}
.dtv-updateActions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
.dtv-updateActions .dtv-btn{min-height:44px}
.dtv-updateLink{color:var(--dtv-accent);font-size:12.5px;font-weight:650;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;padding:0 4px}
.dtv-updateLink:hover{text-decoration:underline}
@media (max-width:520px){
.dtv-wrap{padding:14px 12px calc(104px + env(safe-area-inset-bottom,0px));gap:12px}
.dtv-card{padding:15px;border-radius:18px}
.dtv-title{font-size:20px}
.dtv-big{font-size:36px}
.dtv-metrics{gap:6px}
.dtv-metric{padding:9px 8px;border-radius:12px}
.dtv-metricValue{font-size:17px}
.dtv-addRow{flex-wrap:wrap}
.dtv-addRow .dtv-input{flex:1 0 100%}
.dtv-addActions{width:100%}
.dtv-addActions .dtv-btn.primary{flex:1}
.dtv-fieldGrid{grid-template-columns:1fr}
.dtv-savebar{margin:2px -12px calc(-104px - env(safe-area-inset-bottom,0px));padding-left:12px;padding-right:12px}
}
@media (prefers-reduced-motion:reduce){.dtv-root *{animation:none!important;transition:none!important}}
`;

    const ICON_PATHS = {
      search: "M10.5 3a7.5 7.5 0 1 0 4.55 13.46l4.24 4.25 1.42-1.42-4.25-4.24A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z",
      refresh: "M12 5V2L7 6l5 4V7a5 5 0 1 1-4.9 6h-2A7 7 0 1 0 12 5Z",
      key: "M14 3a7 7 0 0 0-6.7 9L2 17.3V22h4.7l1.6-1.6V18.8h1.6l1.3-1.3A7 7 0 1 0 14 3Zm0 2a5 5 0 1 1-4.8 6.4l-.3-.9-1 1v2.2h-1.4l-1 1v.7L4.7 18H4v-1.3L9.6 11.1l.9.3A5 5 0 0 0 14 5Zm1.5 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z",
      plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
      eye: "M12 5C6.5 5 2.7 9.1 1.5 12c1.2 2.9 5 7 10.5 7s9.3-4.1 10.5-7C21.3 9.1 17.5 5 12 5Zm0 2c3.8 0 6.7 2.6 8.4 5-1.7 2.4-4.6 5-8.4 5s-6.7-2.6-8.4-5C5.3 9.6 8.2 7 12 7Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
      eyeOff: "M3.3 2 2 3.3l3 3C3 7.8 2 9.7 1.5 12c1.2 2.9 5 7 10.5 7 1.6 0 3.1-.4 4.4-.9L20.7 22l1.3-1.3L3.3 2Zm8.7 7a3 3 0 0 0-2.8 4.1l4-4A3 3 0 0 0 12 9Zm0-4c3.8 0 6.7 2.6 8.4 5-.7 1-1.7 2.1-2.9 3l1.4 1.4c1.5-1.2 2.6-2.8 3.1-4.4C20.8 9.1 17 5 12 5c-1.1 0-2.2.2-3.2.5l1.7 1.7c.5-.1 1-.2 1.5-.2Z",
      chevron: "M8.6 5.6 7.2 7l5 5-5 5 1.4 1.4L15 12 8.6 5.6Z",
    };

    function Icon({ name, size = 20, stroke = false }) {
      const d = ICON_PATHS[name] || ICON_PATHS.search;
      return h(
        "svg",
        { width: size, height: size, viewBox: "0 0 24 24", fill: stroke ? "none" : "currentColor", stroke: stroke ? "currentColor" : "none", strokeWidth: stroke ? 2 : 0, "aria-hidden": "true", style: { display: "block", flex: "none" } },
        h("path", { d }),
      );
    }

    async function post(path, body) {
      let res;
      try {
        res = await fetch(API + path, {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(body || {}),
        });
      } catch (error) {
        throw new Error(String(error?.message || error));
      }
      let json = null;
      try {
        json = await res.json();
      } catch {}
      if (res.status === 401 || res.status === 403) {
        const err = new Error("AUTH");
        err.auth = true;
        throw err;
      }
      if (!json) throw new Error(`HTTP ${res.status}`);
      if (!res.ok || json.ok === false) {
        const err = new Error(json.message || json.error || `HTTP ${res.status}`);
        err.code = json.code;
        throw err;
      }
      return json;
    }

    function fmtNumber(value, locale) {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
      return Number(value).toLocaleString(locale === "zh" ? "zh-CN" : "en-US");
    }

    function fmtTime(ms, locale) {
      if (!ms) return "—";
      try {
        return new Date(ms).toLocaleString(locale === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      } catch {
        return new Date(ms).toLocaleString();
      }
    }

    function fmtRemaining(ms, locale) {
      if (!Number.isFinite(ms) || ms <= 0) return "";
      const minutes = Math.ceil(ms / 60000);
      if (minutes < 60) return locale === "zh" ? `${minutes} 分钟` : `${minutes} min`;
      const hours = Math.ceil(minutes / 60);
      if (hours < 48) return locale === "zh" ? `${hours} 小时` : `${hours} h`;
      return locale === "zh" ? `${Math.ceil(hours / 24)} 天` : `${Math.ceil(hours / 24)} d`;
    }

    function keyStateOf(k) {
      if (!k) return "unknown";
      if (k.state === "invalid") return "invalid";
      if (k.coolingUntil || k.state === "cooling") return "cooling";
      if (k.state === "exhausted") return "exhausted";
      if (k.usage?.exhausted === true || (Number.isFinite(k.usage?.remaining) && k.usage.remaining <= 0)) return "exhausted";
      if (k.error) return "error";
      if (k.usage) return "ready";
      return k.state || "unknown";
    }

    function stateLabel(k, L) {
      const s = keyStateOf(k);
      return { ready: L.ready, cooling: L.cooling, exhausted: L.exhausted, invalid: L.invalid, error: L.keyError, unknown: L.unknown }[s] || s;
    }

    function stateTone(k) {
      const s = keyStateOf(k);
      return s === "ready" ? "good" : s === "cooling" ? "warn" : s === "unknown" ? "mute" : "bad";
    }

    function Switch({ checked, onChange, label, describedBy }) {
      return h("button", {
        type: "button",
        role: "switch",
        "aria-checked": checked ? "true" : "false",
        "aria-label": label,
        "aria-describedby": describedBy,
        className: "dtv-switch",
        onClick: () => onChange(!checked),
      });
    }

    function Notice({ notice, onClose, L }) {
      if (!notice) return null;
      return h(
        "div",
        { className: `dtv-notice ${notice.tone || "info"}`, role: notice.tone === "bad" ? "alert" : "status" },
        h("span", null, notice.text),
        onClose ? h("button", { type: "button", onClick: onClose, "aria-label": L.dismiss }, "×") : null,
      );
    }

    function draftFrom(config) {
      const out = {};
      for (const key of CONFIG_KEYS) out[key] = config?.[key];
      return out;
    }

    function changedValues(draft, config) {
      const values = {};
      for (const key of CONFIG_KEYS) {
        if (draft[key] !== config?.[key]) values[key] = draft[key];
      }
      return values;
    }

    function UpdateCard({ info, L, lang, onCheck, onInstall, busy, notice, setNotice }) {
      const current = info?.current || "—";
      const latest = info?.latest || "—";
      const checking = busy === "check";
      const installing = busy === "install";
      const ok = info && info.ok !== false;
      return h(
        "section",
        { className: "dtv-card", "aria-label": L.updateTitle },
        h(
          "div",
          { className: "dtv-updateHead" },
          h("h2", { className: "dtv-h2" }, L.updateTitle),
          h("span", { className: "dtv-pill mute" }, `${L.updateCurrent} v${current}`),
        ),
        h(Notice, { notice, onClose: () => setNotice(null), L }),
        !info
          ? h("div", { className: "dtv-meta" }, checking ? L.updateLoading : "")
          : null,
        info && info.ok === false
          ? h(
              "div",
              null,
              h("div", { className: "dtv-notice bad", role: "alert" }, info.message || L.updateCheckFailed),
              h("div", { className: "dtv-updateActions" }, h("button", { type: "button", className: "dtv-btn ghost", onClick: onCheck, disabled: checking }, checking ? L.updateChecking : L.updateCheck)),
            )
          : null,
        ok
          ? h(
              "div",
              null,
              h(
                "div",
                { className: "dtv-updateGrid" },
                h("div", { className: "dtv-updateBox" }, h("div", { className: "dtv-updateLabel" }, L.updateCurrent), h("div", { className: "dtv-updateValue" }, `v${current}`)),
                h("div", { className: "dtv-updateBox" }, h("div", { className: "dtv-updateLabel" }, L.updateLatest), h("div", { className: "dtv-updateValue" }, `v${latest}`)),
              ),
              info.restartRequired
                ? h("div", { className: "dtv-notice good", role: "status", style: { marginTop: "12px" } }, L.updateRestart(info.installedVersion || latest))
                : info.hasUpdate
                  ? h(
                      React.Fragment,
                      null,
                      h("div", { className: "dtv-notice info", role: "status", style: { marginTop: "12px" } }, `${L.updateFound} v${latest}`),
                      info.release?.name ? h("div", { className: "dtv-releaseName" }, info.release.name) : null,
                      h(
                        "div",
                        { className: "dtv-meta", style: { marginTop: "4px" } },
                        `${L.updatePublished} ${fmtTime(info.release?.publishedAt ? Date.parse(info.release.publishedAt) : null, lang)}${info.checkedAt ? ` · ${L.updateCheckedAt} ${fmtTime(info.checkedAt, lang)}` : ""}`,
                      ),
                      h("div", { className: "dtv-fieldLabel", style: { marginTop: "12px" } }, L.updateNotes),
                      h("pre", { className: "dtv-releaseNotes" }, info.release?.body?.trim() ? info.release.body.trim() : L.updateNoNotes),
                    )
                  : h("div", { className: "dtv-notice good", role: "status", style: { marginTop: "12px" } }, info.behind ? L.updateBehind : L.updateUpToDate),
              h(
                "div",
                { className: "dtv-updateActions" },
                info.hasUpdate && !info.restartRequired
                  ? h("button", { type: "button", className: "dtv-btn primary", onClick: onInstall, disabled: installing || checking }, installing ? L.updateInstalling : L.updateInstall)
                  : null,
                info.hasUpdate || info.restartRequired ? null : h("button", { type: "button", className: "dtv-btn ghost", onClick: onCheck, disabled: checking || installing }, checking ? L.updateChecking : L.updateRecheck),
                info.release?.htmlUrl ? h("a", { className: "dtv-updateLink", href: info.release.htmlUrl, target: "_blank", rel: "noopener noreferrer" }, L.updateViewRelease) : null,
              ),
              h("div", { className: "dtv-meta" }, L.updateHint),
            )
          : null,
      );
    }

    function Overview({ data, L, lang, onRefresh, refreshing }) {
      const q = data.quota || {};
      const sum = q.summary || {};
      const total = sum.totalRemaining;
      const limit = sum.totalLimit;
      const hasQuota = total !== null && total !== undefined;
      const pct = hasQuota && Number.isFinite(limit) && limit > 0 ? Math.max(0, Math.min(100, Math.round((Math.max(0, total) / limit) * 100))) : 0;
      const tone = !hasQuota ? "" : pct <= 10 ? "bad" : pct <= 30 ? "warn" : "";
      const keyCount = q.keys?.length ?? sum.keyCount ?? 0;
      const ready = sum.readyCount ?? (q.keys || []).filter((k) => keyStateOf(k) === "ready").length;
      const cooling = sum.coolingCount ?? (q.keys || []).filter((k) => ["cooling", "invalid"].includes(keyStateOf(k))).length;
      const exhausted = sum.exhaustedCount ?? (q.keys || []).filter((k) => keyStateOf(k) === "exhausted").length;
      return h(
        "section",
        { className: "dtv-card dtv-overview", "aria-label": L.totalRemaining },
        h(
          "div",
          { className: "dtv-overviewTop" },
          h(
            "div",
            null,
            h("div", { className: "dtv-bigLabel" }, L.totalRemaining),
            h("div", { className: "dtv-big" }, hasQuota ? fmtNumber(Math.max(0, total), lang) : L.quotaUnknown, hasQuota ? h("span", { className: "dtv-bigUnit" }, `/ ${fmtNumber(limit, lang)} ${L.credits}`) : null),
          ),
          h("span", { className: `dtv-pill ${tone || "good"}` }, hasQuota ? (pct <= 10 ? (lang === "zh" ? "额度紧张" : "Low") : lang === "zh" ? "本月免费额度" : "Monthly allowance") : L.noQuota),
        ),
        h("div", { className: `dtv-bar ${tone}`, role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct }, h("i", { style: { width: `${pct}%` } })),
        h(
          "div",
          { className: "dtv-metrics" },
          h("div", { className: "dtv-metric" }, h("div", { className: "dtv-metricLabel" }, L.keyCount), h("div", { className: "dtv-metricValue" }, String(keyCount))),
          h("div", { className: "dtv-metric" }, h("div", { className: "dtv-metricLabel" }, L.readyCount), h("div", { className: "dtv-metricValue" }, String(ready))),
          h("div", { className: "dtv-metric" }, h("div", { className: "dtv-metricLabel" }, lang === "zh" ? "冷却 / 耗尽" : "Cooling / spent"), h("div", { className: "dtv-metricValue" }, `${cooling} / ${exhausted}`)),
        ),
        h("div", { className: "dtv-meta" }, `${L.updated} ${fmtTime(q.updatedAt, lang)}`, hasQuota ? ` · ${L.sumNote}` : ""),
      );
    }

    function KeyRow({ k, L, lang, disabled, onRemove, confirmId, setConfirmId }) {
      const state = keyStateOf(k);
      const tone = stateTone(k);
      const u = k.usage;
      const remaining = u?.remaining;
      const limit = u?.limit;
      const pct = Number.isFinite(remaining) && Number.isFinite(limit) && limit > 0 ? Math.max(0, Math.min(100, Math.round((Math.max(0, remaining) / limit) * 100))) : 0;
      const notes = [];
      if (u) notes.push(`${L.used} ${fmtNumber(u.usage, lang)} / ${fmtNumber(limit, lang)}`);
      if (k.cooldownUntil) notes.push(`${L.coolUntil} ${fmtTime(k.cooldownUntil, lang)}（${fmtRemaining(k.cooldownRemainingMs, lang)}）`);
      if (u?.plan) notes.push(String(u.plan));
      if (k.error?.message) notes.push(String(k.error.message).slice(0, 140));
      if (k.cooldownReason && state !== "ready" && !k.error?.message) notes.push(String(k.cooldownReason).slice(0, 110));
      const confirming = confirmId === k.id;
      return h(
        "div",
        { className: "dtv-key" },
        h(
          "div",
          { className: "dtv-keyTop" },
          h("div", { className: "dtv-keyName" }, `${L.keyIndex} ${k.index ?? ""}`, h("span", { className: "dtv-keyHint" }, k.hint || "")),
          h("span", { className: `dtv-pill ${tone}` }, stateLabel(k, L)),
        ),
        h(
          "div",
          { className: "dtv-keyNums" },
          u
            ? h(React.Fragment, null, `${L.remaining} `, h("b", null, fmtNumber(Math.max(0, Number(remaining) || 0), lang)), ` / ${fmtNumber(limit, lang)} ${L.credits}`, Number(remaining) < 0 ? `（${lang === "zh" ? "超额" : "over by"} ${fmtNumber(-Number(remaining), lang)}）` : "")
            : h("span", null, k.error?.message ? L.keyError : L.noQuota),
        ),
        u ? h("div", { className: `dtv-keyBar ${pct <= 10 ? "bad" : pct <= 30 ? "warn" : ""}` }, h("i", { style: { width: `${pct}%` } })) : null,
        h(
          "div",
          { className: "dtv-keyFoot" },
          h("div", { className: "dtv-keyNotes" }, notes.join(" · ")),
          disabled
            ? null
            : h(
                "div",
                { className: "dtv-keyActions" },
                confirming
                  ? h(
                      React.Fragment,
                      null,
                      h("button", { type: "button", className: "dtv-linkBtn danger", onClick: () => { setConfirmId(null); onRemove(k); } }, L.confirmDelete),
                      h("button", { type: "button", className: "dtv-linkBtn", onClick: () => setConfirmId(null) }, L.cancel),
                    )
                  : h("button", { type: "button", className: "dtv-linkBtn", onClick: () => setConfirmId(k.id) }, L.delete),
              ),
        ),
      );
    }

    function SettingsSection({ draft, setDraft, data, L, lang, notice, setNotice }) {
      const [showAdv, setShowAdv] = useState(false);
      const update = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));
      const cfg = data.config || {};
      const toggleRow = (key, title, desc, fallback = false) =>
        h(
          "div",
          { className: "dtv-switchRow" },
          h("div", { className: "dtv-switchText" }, h("div", { className: "dtv-switchTitle" }, title), desc ? h("div", { className: "dtv-switchDesc" }, desc) : null),
          h(Switch, { checked: draft[key] === true || (draft[key] === undefined && fallback), onChange: (v) => update(key, v), label: title }),
        );
      return h(
        "section",
        { className: "dtv-card", "aria-label": L.searchSettings },
        h("div", { className: "dtv-sectionHead" }, h("h2", { className: "dtv-h2" }, L.searchSettings)),
        h(Notice, { notice, onClose: () => setNotice(null), L }),
        h(
          "div",
          { className: "dtv-group" },
          h("p", { className: "dtv-groupHint" }, L.searchHint),
          toggleRow("keyLoadBalancing", L.keyLoadBalancing, L.keyLoadBalancingDesc, true),
          draft.keyLoadBalancing !== false
            ? h(
                "div",
                { className: "dtv-inline" },
                h("div", null, h("div", { className: "dtv-inlineLabel" }, L.keyStrategy), h("div", { className: "dtv-inlineDesc" }, L.keyStrategyDesc)),
                h(
                  "div",
                  { className: "dtv-inlineControl", style: { minWidth: "180px" } },
                  h(
                    "select",
                    { className: "dtv-select", value: draft.keyStrategy || "round-robin", onChange: (e) => update("keyStrategy", e.target.value), "aria-label": L.keyStrategy },
                    h("option", { value: "round-robin" }, L.strategyRoundRobin),
                    h("option", { value: "random" }, L.strategyRandom),
                  ),
                ),
              )
            : null,
          toggleRow("advancedSearch", L.advancedSearch, L.advancedSearchDesc),
          toggleRow("includeAnswer", L.includeAnswer, L.includeAnswerDesc),
          h(
            "div",
            { className: "dtv-inline" },
            h("div", null, h("div", { className: "dtv-inlineLabel" }, L.resultsPerSearch), h("div", { className: "dtv-inlineDesc" }, L.resultsHint)),
            h(
              "div",
              { className: "dtv-inlineControl" },
              h(
                "select",
                { className: "dtv-select", value: Number(draft.maxResults ?? 5), onChange: (e) => update("maxResults", Number(e.target.value)), "aria-label": L.resultsPerSearch },
                [3, 5, 8, 10, 15, 20].map((n) => h("option", { key: n, value: n }, `${n}`)),
              ),
            ),
          ),
        ),
        h(
          "div",
          { className: "dtv-group" },
          h("div", { className: "dtv-groupTitle" }, L.fetchSettings),
          h(
            "div",
            { className: "dtv-field" },
            h("div", { className: "dtv-inlineLabel" }, L.extractDepth),
            h(
              "div",
              { className: "dtv-seg", role: "group", "aria-label": L.extractDepth, style: { marginTop: "8px" } },
              ["basic", "advanced"].map((d) =>
                h("button", {
                  key: d,
                  type: "button",
                  className: "dtv-segBtn",
                  "aria-pressed": (draft.extractDepth || "basic") === d ? "true" : "false",
                  onClick: () => update("extractDepth", d),
                }, d === "basic" ? L.depthBasic : L.depthAdvanced),
              ),
            ),
          ),
          toggleRow("tavilyExtract", L.tavilyExtract, L.tavilyExtractDesc),
          toggleRow("fetchFallback", L.fetchFallback, L.fetchFallbackDesc),
        ),
        h(
          "div",
          { className: "dtv-group" },
          h("div", { className: "dtv-groupTitle" }, L.researchSettings),
          toggleRow("researchEnabled", L.researchEnabled, L.researchEnabledDesc),
          h(
            "div",
            { className: "dtv-inline" },
            h("div", null, h("div", { className: "dtv-inlineLabel" }, L.researchModel)),
            h(
              "div",
              { className: "dtv-inlineControl", style: { minWidth: "170px" } },
              h(
                "select",
                { className: "dtv-select", value: draft.researchModel || "auto", onChange: (e) => update("researchModel", e.target.value), "aria-label": L.researchModel },
                h("option", { value: "auto" }, L.modelAuto),
                h("option", { value: "mini" }, L.modelMini),
                h("option", { value: "pro" }, L.modelPro),
              ),
            ),
          ),
        ),
        h(
          "button",
          { type: "button", className: "dtv-advBtn", "aria-expanded": showAdv ? "true" : "false", onClick: () => setShowAdv((v) => !v) },
          showAdv ? L.hideAdvanced : L.showAdvanced,
          h("span", { style: { transform: showAdv ? "rotate(90deg)" : "rotate(0deg)", transition: "transform .15s", display: "inline-flex" } }, h(Icon, { name: "chevron", size: 16 })),
        ),
        showAdv
          ? h(
              "div",
              { className: "dtv-advBox" },
              h(
                "div",
                { className: "dtv-fieldGrid" },
                h(
                  "div",
                  { className: "dtv-field" },
                  h("label", { className: "dtv-fieldLabel", htmlFor: "dtv-minchars" }, L.minTavilyChars),
                  h("input", { id: "dtv-minchars", className: "dtv-input small", type: "number", min: 0, max: 5000, value: draft.minTavilyChars ?? 100, onChange: (e) => update("minTavilyChars", Number(e.target.value)) }),
                  h("div", { className: "dtv-switchDesc" }, L.minTavilyCharsDesc),
                ),
                h(
                  "div",
                  { className: "dtv-field" },
                  h("label", { className: "dtv-fieldLabel", htmlFor: "dtv-maxchars" }, L.maxResults),
                  h("input", { id: "dtv-maxchars", className: "dtv-input small", type: "number", min: 3, max: 20, value: draft.maxResults ?? 5, onChange: (e) => update("maxResults", Number(e.target.value)) }),
                ),
              ),
              toggleRow("keylessFallback", L.keylessFallback, L.keylessFallbackDesc),
              toggleRow("browserFallback", L.browserFallback, L.browserFallbackDesc),
              toggleRow("includeRawContent", L.includeRawContent, L.includeRawContentDesc),
              h(
                "div",
                { className: "dtv-field" },
                h("label", { className: "dtv-fieldLabel", htmlFor: "dtv-proxy" }, L.proxy),
                h("input", { id: "dtv-proxy", className: "dtv-input small", type: "text", inputMode: "url", autoComplete: "off", spellCheck: false, placeholder: "http://127.0.0.1:7890", value: draft.proxy ?? "", onChange: (e) => update("proxy", e.target.value) }),
                h("div", { className: "dtv-switchDesc" }, L.proxyDesc),
              ),
              h(
                "div",
                { className: "dtv-field" },
                h("label", { className: "dtv-fieldLabel", htmlFor: "dtv-base" }, L.baseUrl),
                h("input", { id: "dtv-base", className: "dtv-input small", type: "text", inputMode: "url", autoComplete: "off", spellCheck: false, placeholder: "https://api.tavily.com", value: draft.tavilyBaseUrl ?? "", onChange: (e) => update("tavilyBaseUrl", e.target.value) }),
                h("div", { className: "dtv-switchDesc" }, L.baseUrlDesc),
              ),
              h(
                "div",
                { className: "dtv-field" },
                h("label", { className: "dtv-fieldLabel", htmlFor: "dtv-browser" }, L.browserPath),
                h("input", { id: "dtv-browser", className: "dtv-input small", type: "text", autoComplete: "off", spellCheck: false, placeholder: "C:\\\\Program Files (x86)\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe", value: draft.browserPath ?? "", onChange: (e) => update("browserPath", e.target.value) }),
              ),
            )
          : null,
        h("div", { className: "dtv-meta" }, `v${data.version || ""} · ${L.powered}`),
      );
    }

    function TavilyConsole({ page = false }) {
      const lang = currentLocale();
      const L = STR[lang] || STR.zh;
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState("");
      const [draft, setDraft] = useState({});
      const [busy, setBusy] = useState(false);
      const [refreshing, setRefreshing] = useState(false);
      const [saving, setSaving] = useState(false);
      const [keyInput, setKeyInput] = useState("");
      const [showKey, setShowKey] = useState(false);
      const [notice, setNotice] = useState(null);
      const [settingsNotice, setSettingsNotice] = useState(null);
      const [confirmId, setConfirmId] = useState(null);
      const [updateInfo, setUpdateInfo] = useState(null);
      const [updateBusy, setUpdateBusy] = useState("");
      const [updateNotice, setUpdateNotice] = useState(null);
      const alive = useRef(true);
      useEffect(() => () => { alive.current = false; }, []);

      useEffect(() => {
        let active = true;
        (async () => {
          setUpdateBusy("check");
          try {
            const res = await post("/update/check", { refresh: false });
            if (active) setUpdateInfo(res);
          } catch (err) {
            if (active) setUpdateInfo({ ok: false, current: data?.version, message: err.auth ? L.noteAuth : err.message || L.updateCheckFailed });
          } finally {
            if (active) setUpdateBusy("");
          }
        })();
        return () => { active = false; };
      }, []);

      const applyState = useCallback((value) => {
        if (!alive.current || !value) return;
        setData(value);
        setDraft(draftFrom(value.config));
      }, []);

      const load = useCallback(async (refresh = false, quiet = false) => {
        if (!quiet) setLoading(true);
        try {
          const res = refresh ? await post("/usage", { refresh: true }) : await post("/state", {});
          if (!alive.current) return;
          setError("");
          if (refresh) {
            setData((prev) => (prev ? { ...prev, quota: res.value } : prev));
            if (res.value?.throttled) setNotice({ tone: "info", text: L.throttled });
            else setNotice({ tone: "good", text: L.refreshed });
          } else {
            applyState(res.value);
          }
        } catch (err) {
          if (!alive.current) return;
          setError(err.auth ? L.noteAuth : err.message || L.loadFailed);
        } finally {
          if (alive.current && !quiet) setLoading(false);
        }
      }, [applyState, L]);

      useEffect(() => {
        setLoading(true);
        (async () => {
          try {
            const res = await post("/state", {});
            if (!alive.current) return;
            applyState(res.value);
            setError("");
          } catch (err) {
            if (!alive.current) return;
            setError(err.auth ? L.noteAuth : err.message || L.loadFailed);
          } finally {
            if (alive.current) setLoading(false);
          }
        })();
      }, [applyState, L]);

      const onRefresh = useCallback(async () => {
        setRefreshing(true);
        setNotice(null);
        try {
          await load(true, true);
        } catch (err) {
          setNotice({ tone: "bad", text: err.auth ? L.noteAuth : err.message || L.refreshFailed });
        } finally {
          setRefreshing(false);
        }
      }, [load, L]);

      const onAdd = useCallback(async (e) => {
        if (e?.preventDefault) e.preventDefault();
        const key = keyInput.trim();
        if (!key) {
          setNotice({ tone: "bad", text: L.emptyTitle });
          return;
        }
        setBusy(true);
        setNotice(null);
        try {
          const res = await post("/keys/add", { key });
          applyState(res.value);
          setKeyInput("");
          setShowKey(false);
          setNotice({ tone: "good", text: L.added });
        } catch (err) {
          setNotice({ tone: "bad", text: err.auth ? L.noteAuth : err.message || L.addFailed });
        } finally {
          setBusy(false);
        }
      }, [keyInput, applyState, L]);

      const onRemove = useCallback(async (k) => {
        setBusy(true);
        setNotice(null);
        try {
          const res = await post("/keys/remove", { id: k.id });
          applyState(res.value);
          setNotice({ tone: "good", text: L.removed });
        } catch (err) {
          setNotice({ tone: "bad", text: err.auth ? L.noteAuth : err.message || L.removeFailed });
        } finally {
          setBusy(false);
        }
      }, [applyState, L]);

      const onCheckUpdate = useCallback(async () => {
        setUpdateBusy("check");
        setUpdateNotice(null);
        try {
          const res = await post("/update/check", { refresh: true });
          setUpdateInfo(res);
        } catch (err) {
          setUpdateInfo({ ok: false, current: data?.version, message: err.auth ? L.noteAuth : err.message || L.updateCheckFailed });
        } finally {
          setUpdateBusy("");
        }
      }, [data, L]);

      const onInstallUpdate = useCallback(async () => {
        setUpdateBusy("install");
        setUpdateNotice(null);
        try {
          const res = await post("/update/install", {});
          setUpdateNotice({ tone: "good", text: L.updateInstalled(res.installed || res.installedVersion || updateInfo?.latest || "") });
          try {
            const info = await post("/update/check", { refresh: true });
            setUpdateInfo(info);
          } catch {}
        } catch (err) {
          setUpdateNotice({ tone: "bad", text: err.auth ? L.noteAuth : err.message || L.updateInstallFailed });
        } finally {
          setUpdateBusy("");
        }
      }, [L, updateInfo]);

      const dirtyValues = useMemo(() => (data ? changedValues(draft, data.config || {}) : {}), [draft, data]);
      const dirty = Object.keys(dirtyValues).length > 0;

      const onSave = useCallback(async () => {
        if (!dirty) return;
        setSaving(true);
        setSettingsNotice(null);
        try {
          const res = await post("/settings", { values: dirtyValues });
          applyState(res.value);
          setSettingsNotice({ tone: "good", text: L.saved });
        } catch (err) {
          setSettingsNotice({ tone: "bad", text: err.auth ? L.noteAuth : err.message || L.saveFailed });
        } finally {
          setSaving(false);
        }
      }, [dirty, dirtyValues, applyState, L]);

      if (loading && !data) {
        return h("div", { className: "dtv-root" }, h("style", null, CSS), h("div", { className: "dtv-loading" }, h("div", { className: "dtv-spinner" }), L.testPending));
      }
      if (error && !data) {
        return h(
          "div",
          { className: "dtv-root" },
          h("style", null, CSS),
          h("div", { className: "dtv-wrap" }, h("div", { className: "dtv-card" }, h("div", { className: "dtv-notice bad" }, error), h("div", { style: { marginTop: "12px" } }, h("button", { type: "button", className: "dtv-btn ghost", onClick: () => load(false) }, L.refresh)))),
        );
      }
      if (!data) return null;
      const quota = data.quota || {};
      const keys = quota.keys || [];
      const editable = quota.editable !== false;
      const source = quota.source || data.keys?.source;
      const sourceLabel = source === "env" ? L.sourceEnv : source === "credentials" ? L.sourceCredentials : source === "state" ? L.sourceState : "";
      return h(
        "div",
        { className: "dtv-root" },
        h("style", null, CSS),
        h(
          "div",
          { className: "dtv-wrap" },
          h(
            "header",
            { className: "dtv-hero" },
            h("div", { className: "dtv-mark" }, h(Icon, { name: "search", size: 25 })),
            h("div", { className: "dtv-heroText" }, h("h1", { className: "dtv-title" }, L.brand), h("p", { className: "dtv-tagline" }, L.tagline)),
            h("button", { type: "button", className: "dtv-iconBtn", onClick: onRefresh, disabled: refreshing, "aria-label": L.refresh, title: L.refresh }, h(Icon, { name: "refresh", size: 17 }), refreshing ? L.refreshing : L.refresh),
          ),
          h(Overview, { data, L, lang, onRefresh, refreshing }),
          h(UpdateCard, { info: updateInfo, L, lang, onCheck: onCheckUpdate, onInstall: onInstallUpdate, busy: updateBusy, notice: updateNotice, setNotice: setUpdateNotice }),
          h(
            "section",
            { className: "dtv-card", "aria-label": L.keysTitle },
            h("div", { className: "dtv-sectionHead" }, h("h2", { className: "dtv-h2" }, L.keysTitle, h("span", { className: "dtv-h2Sub" }, `${keys.length} ${L.keysUnit}`.trim())), sourceLabel ? h("span", { className: "dtv-pill mute" }, sourceLabel) : null),
            editable && keys.length >= 0
              ? h(
                  "form",
                  { onSubmit: onAdd, autoComplete: "off" },
                  h(
                    "div",
                    { className: "dtv-fieldLabel" },
                    L.addTitle,
                  ),
                  h(
                    "div",
                    { className: "dtv-addRow" },
                    h("input", {
                      className: "dtv-input",
                      type: showKey ? "text" : "password",
                      name: "tavily-api-key",
                      value: keyInput,
                      onChange: (e) => setKeyInput(e.target.value),
                      placeholder: L.addPlaceholder,
                      autoComplete: "off",
                      autoCapitalize: "off",
                      autoCorrect: "off",
                      spellCheck: false,
                      inputMode: "text",
                      "aria-label": L.addTitle,
                      disabled: busy,
                    }),
                    h(
                      "div",
                      { className: "dtv-addActions" },
                      h(
                        "button",
                        { type: "button", className: "dtv-btn ghost", onClick: () => setShowKey((v) => !v), "aria-label": showKey ? L.hide : L.show },
                        h(Icon, { name: showKey ? "eyeOff" : "eye", size: 18 }),
                        showKey ? L.hide : L.show,
                      ),
                      h("button", { type: "submit", className: "dtv-btn primary", disabled: busy || keyInput.trim() === "" }, h(Icon, { name: "plus", size: 17 }), busy ? L.adding : L.addButton),
                    ),
                  ),
                  h("p", { className: "dtv-addHelp" }, L.addHint),
                )
              : null,
            source === "env" ? h("div", { className: "dtv-notice warn", role: "note" }, L.readOnlyEnv) : null,
            h(Notice, { notice, onClose: () => setNotice(null), L }),
            keys.length === 0
              ? h(
                  "div",
                  { className: "dtv-empty" },
                  h("div", { className: "dtv-emptyIcon" }, h(Icon, { name: "key", size: 20 })),
                  h("div", { className: "dtv-emptyTitle" }, L.emptyTitle),
                  h("div", { className: "dtv-emptyText" }, L.emptyText),
                )
              : h(
                  "div",
                  { className: "dtv-keys" },
                  keys.map((k) => h(KeyRow, { key: k.id, k, L, lang, disabled: busy || !editable, onRemove, confirmId, setConfirmId })),
                ),
          ),
          h(SettingsSection, { draft, setDraft, data, L, lang, notice: settingsNotice, setNotice: setSettingsNotice }),
          h("footer", { className: "dtv-footer" }, L.footer),
        ),
        h(
          "div",
          { className: "dtv-savebar" },
          h("div", { className: `dtv-saveText ${dirty ? "dirty" : ""}` }, dirty ? L.unsaved : `${L.updated} ${fmtTime(quota.updatedAt, lang)}`),
          h("button", { type: "button", className: "dtv-btn primary", onClick: onSave, disabled: !dirty || saving }, saving ? L.saving : L.save),
        ),
      );
    }

    function TavilySummary() {
      const lang = currentLocale();
      const L = STR[lang] || STR.zh;
      const [state, setState] = useState(null);
      useEffect(() => {
        let alive = true;
        post("/state", {})
          .then((res) => { if (alive) setState(res.value); })
          .catch(() => {});
        return () => { alive = false; };
      }, []);
      let sub = lang === "zh" ? "点击管理 Key 与额度" : "Open to manage keys and quota";
      if (state) {
        const sum = state.quota?.summary || {};
        const total = sum.totalRemaining;
        const remaining = total === null || total === undefined ? "—" : fmtNumber(total, lang);
        sub = L.summary(sum.keyCount ?? 0, remaining);
      }
      return h(
        "div",
        { className: "dtv-summary" },
        h("div", { className: "dtv-summaryMark" }, h(Icon, { name: "search", size: 18 })),
        h("div", { className: "dtv-summaryMain" }, h("div", { className: "dtv-summaryTitle" }, L.brand), h("div", { className: "dtv-summarySub" }, sub)),
        h("span", { className: "dtv-pill" }, "Tavily"),
      );
    }

    function apply(ctx) {
      if (typeof ctx.inject === "function") {
        ctx.inject(["locale"], (sctx) => {
          try {
            const face = sctx.get("locale");
            const snap = face?.getSnapshot?.() ?? face?.getLocale?.();
            hostLocale = typeof snap === "string" ? snap : String(snap?.locale ?? snap?.id ?? "");
          } catch {}
        });
      }
      ctx.slots.inject("plugins.row.config", () =>
        ctx.slots.register({ name: "plugins.row.config", key: "dsh-tavily-search#web-search-tavily" }, (props) =>
          props && props.view === "summary" ? h(TavilySummary) : h(TavilyConsole, { page: true }),
        ),
      );
      ctx.slots.inject("plugins.bundle.config", () =>
        ctx.slots.register({ name: "plugins.bundle.config", key: "dsh-tavily-search" }, (props) =>
          props && props.view === "summary" ? h(TavilySummary) : h(TavilyConsole, { page: true }),
        ),
      );
      ctx.slots.inject("sidebar.panellist", () =>
        ctx.slots.register(
          { name: "sidebar.panellist", id: "dsh-tavily-search", order: 31, label: () => (currentLocale() === "zh" ? "Tavily 搜索" : "Tavily Search") },
          () => h("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center" } }, h(Icon, { name: "search", size: 18 })),
        ),
      );
      ctx.slots.inject("main", () =>
        ctx.slots.register({ name: "main", key: "dsh-tavily-search" }, () => h(TavilyConsole, { page: true })),
      );
    }

    return { inject: ["slots"], apply };
  },
});
