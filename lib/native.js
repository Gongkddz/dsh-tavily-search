// DSH Go native panel + composer strip. Only runs when the host exposes the
// `dshGo` bridge; DSH Web and other hosts keep using the web settings page.
// View format follows dsh-go docs/plugins/en/slots.md (manifest v1, view v2).
const b = (path) => ({ $: `data.${path}` });

function words(locale) {
  return typeof locale === "string" && locale.toLowerCase().startsWith("en")
    ? {
        panel: "Tavily Search",
        total: "Remaining",
        keys: "Keys",
        ready: "Ready",
        progress: "Monthly allowance",
        subtitle: "Tavily only · agent-ready Markdown results",
        addTitle: "Add a key",
        addLabel: "Tavily API Key",
        addPlaceholder: "tvly-…",
        add: "Add & verify",
        addHint: "Keys stay in this device's credential store. Adding verifies with the read-only /usage endpoint; no search credits are spent.",
        listTitle: "Configured keys (tap a row to delete)",
        refresh: "Refresh quota",
        settings: "Search settings",
        save: "Save settings",
        loadBalancing: "Multi-key load balancing (on by default; off = always prefer the first usable key)",
        keyStrategy: "Balancing strategy (active when load balancing is on)",
        strategyRoundRobin: "Round-robin",
        strategyRandom: "Random",
        advanced: "Deep search Advanced (2× credits, results 5 → 10)",
        answer: "Include Tavily AI answer",
        researchModel: "Research model",
        research: "Enable deep research (costly: from 4 credits per task)",
        modelAuto: "Auto",
        modelMini: "mini (cheaper)",
        modelPro: "pro (comprehensive)",
        footer: "Quota sums add up keys on different accounts; keys on the same account share one allowance.",
        delete: "Delete",
        added: "Key added",
        removed: "Key deleted",
        refreshed: "Quota refreshed",
        saved: "Settings saved",
        saving: "Saving…",
        refreshing: "Refreshing…",
        deleting: "Deleting…",
        states: { ready: "ready", cooling: "cooling", exhausted: "exhausted", invalid: "invalid", error: "error", unknown: "unknown" },
        remaining: "left",
        used: "used",
        noKeys: "No keys yet. Add one above.",
        strip: (count, remaining) => (count > 0 && remaining !== null ? `Tavily ${count} Key · ${remaining}` : "Tavily 未添加 Key"),
        updateTitle: "版本与更新",
        checkUpdate: "检查更新",
        installUpdate: "下载并安装",
        checking: "检查中…",
        updating: "下载安装中…",
        checkedUpToDate: "已是最新版本",
        checkedFound: (v) => `发现新版本 v${v}`,
        installedRestart: "已安装，重启后生效",
        current: (v) => `当前 v${v}`,
        upToDate: (v) => `当前 v${v} · 已是最新`,
        behind: (v) => `当前 v${v} · 高于最新 Release`,
        found: (cur, latest) => `当前 v${cur} → 最新 v${latest}，重启 DSH 后生效`,
        checkingFailed: (cur) => `当前 v${cur} · 检查更新失败`,
        updateHint: "更新来自 GitHub Releases；下载后校验 sha256，再由当前 profile 的 pnpm 安装，重启 DSH 生效。",
      }
    : {
        panel: "Tavily 搜索",
        total: "总剩余",
        keys: "Key 数",
        ready: "可用",
        progress: "本月额度",
        subtitle: "只用 Tavily · 为 agent 优化的 Markdown 结果",
        addTitle: "添加 Key",
        addLabel: "Tavily API Key",
        addPlaceholder: "tvly-…",
        add: "添加并验证",
        addHint: "Key 只保存在本机凭据里；添加时用只读 /usage 验证，不消耗搜索额度。",
        listTitle: "已配置的 Key（点一行可删除）",
        refresh: "刷新额度",
        settings: "搜索设置",
        save: "保存设置",
        loadBalancing: "多 Key 负载均衡（默认开启；关闭后固定优先使用第一把可用 Key）",
        keyStrategy: "分配策略（负载均衡开启时生效）",
        strategyRoundRobin: "顺序轮询",
        strategyRandom: "随机选择",
        advanced: "深度搜索 Advanced（2 倍额度，结果 5→10 条）",
        answer: "附带 Tavily AI 摘要",
        researchModel: "深度研究模型",
        research: "启用深度研究（费用较高，最低 4 credits/题）",
        modelAuto: "自动 auto",
        modelMini: "mini（更便宜）",
        modelPro: "pro（更全面）",
        footer: "不同账号的额度可直接相加；同一账号下的多把 Key 共享额度，合计会重复计算。",
        delete: "删除",
        added: "已添加 Key",
        removed: "已删除 Key",
        refreshed: "额度已刷新",
        saved: "设置已保存",
        saving: "保存中…",
        refreshing: "刷新中…",
        deleting: "删除中…",
        states: { ready: "可用", cooling: "冷却中", exhausted: "额度耗尽", invalid: "Key 无效", error: "查询失败", unknown: "未知" },
        remaining: "剩余",
        used: "已用",
        noKeys: "还没有 Key，可以在上面添加。",
        strip: (count, remaining) => (count > 0 && remaining !== null ? `Tavily ${count} Key · ${remaining}` : "Tavily 未添加 Key"),
        updateTitle: "Version & updates",
        checkUpdate: "Check for updates",
        installUpdate: "Download & install",
        checking: "Checking…",
        updating: "Downloading & installing…",
        checkedUpToDate: "Up to date",
        checkedFound: (v) => `New version v${v}`,
        installedRestart: "Installed — restart to apply",
        current: (v) => `Current v${v}`,
        upToDate: (v) => `Current v${v} · up to date`,
        behind: (v) => `Current v${v} · newer than latest release`,
        found: (cur, latest) => `Current v${cur} → latest v${latest}; restart DSH to apply`,
        checkingFailed: (cur) => `Current v${cur} · update check failed`,
        updateHint: "Updates come from GitHub Releases: sha256 is verified, the profile's pnpm installs it, and DSH applies it after restart.",
      };
}

function compactNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function nativeData(state, locale, update = null) {
  const w = words(locale);
  const quota = state?.quota ?? {};
  const summary = quota.summary ?? {};
  const keys = Array.isArray(quota.keys) ? quota.keys : [];
  const total = summary.totalRemaining;
  const limit = summary.totalLimit;
  const percent = Number.isFinite(total) && Number.isFinite(limit) && limit > 0 ? Math.round((Math.max(0, total) / limit) * 100) : 0;
  const rows = keys.map((k) => {
    const u = k.usage;
    const bit = u ? `${w.remaining} ${compactNumber(u.remaining)}/${compactNumber(u.limit)} · ${w.used} ${compactNumber(u.usage)}` : k.error?.message ?? "";
    return {
      title: `${k.label} · ${k.hint}`,
      subtitle: `${w.states[k.state] ?? k.state}${bit ? ` · ${bit}` : ""}`,
      trailing: w.delete,
      tone: k.state === "ready" ? "good" : k.state === "cooling" ? "warn" : k.state === "exhausted" || k.state === "invalid" || k.state === "error" ? "bad" : undefined,
      icon: "delete",
      action: { id: "remove", args: { id: k.id } },
    };
  });
  if (rows.length === 0) {
    rows.push({ title: w.noKeys, icon: "info", tone: "muted" });
  }
  const cfg = state?.config ?? {};
  return {
    metrics: {
      remaining: total === null || total === undefined ? "—" : compactNumber(total),
      limit: limit === null || limit === undefined ? "" : compactNumber(limit),
      keyCount: String(keys.length),
      readyCount: String(summary.readyCount ?? keys.filter((k) => k.state === "ready").length),
      percent,
      caption: total === null || total === undefined ? "等待 /usage 数据" : `${compactNumber(total)} / ${limit === null || limit === undefined ? "?" : compactNumber(limit)} credits`,
    },
    subtitle: w.subtitle,
    form: { key: "" },
    settings: {
      keyLoadBalancing: cfg.keyLoadBalancing !== false,
      keyStrategy: cfg.keyStrategy === "random" ? "random" : "round-robin",
      advancedSearch: cfg.advancedSearch === true,
      includeAnswer: cfg.includeAnswer === true,
      researchModel: cfg.researchModel || "auto",
      researchEnabled: cfg.researchEnabled === true,
    },
    rows,
    footer: w.footer,
    update: updateData(update, w),
  };
}

function updateData(update, w) {
  const current = update?.current ?? (update ? "" : "");
  if (!update) {
    return { title: w.updateTitle, detail: current ? w.current(current) : "", notes: "", hint: w.updateHint };
  }
  if (update.ok === false) {
    return { title: w.updateTitle, detail: w.checkingFailed(update.current ?? "?"), notes: String(update.message ?? "").slice(0, 300), hint: w.updateHint };
  }
  if (update.restartRequired) {
    return {
      title: w.updateTitle,
      detail: w.found(update.current ?? "?", update.installedVersion ?? update.latest ?? "?"),
      notes: "",
      hint: w.updateHint,
    };
  }
  const detail = update.hasUpdate ? w.found(update.current ?? "?", update.latest ?? "?") : update.behind ? w.behind(update.current ?? "?") : w.upToDate(update.current ?? "?");
  const notes = typeof update.release?.body === "string" ? update.release.body.trim().slice(0, 900) : "";
  return { title: w.updateTitle, detail, notes, hint: w.updateHint };
}

function v2View(w) {
  return {
    v: 2,
    type: "stack",
    accent: "#2E68F9",
    title: w.panel,
    style: { gap: "M" },
    children: [
      { type: "text", text: w.panel, style: { size: "title", weight: "semibold" } },
      { type: "text", text: w.subtitle, tone: "muted" },
      {
        type: "row",
        children: [
          { type: "metric", label: w.total, value: b("metrics.remaining"), caption: "credits" },
          { type: "metric", label: w.keys, value: b("metrics.keyCount") },
          { type: "metric", label: w.ready, value: b("metrics.readyCount"), tone: "good" },
        ],
      },
      { type: "progress", value: b("metrics.percent"), max: 100, label: w.progress, caption: b("metrics.caption") },
      { type: "divider" },
      {
        type: "form",
        label: w.addTitle,
        submit: "addKey",
        submitLabel: w.add,
        children: [
          {
            type: "textField",
            label: w.addLabel,
            bind: "data.form.key",
            placeholder: w.addPlaceholder,
            required: true,
            maxLength: 200,
            minLength: 12,
          },
        ],
      },
      { type: "text", text: w.addHint, tone: "muted", style: { size: "caption" } },
      { type: "divider" },
      { type: "text", text: w.listTitle, tone: "muted" },
      { type: "list", items: b("rows") },
      { type: "actions", items: [{ label: w.refresh, action: "refresh", icon: "refresh" }] },
      { type: "divider" },
      {
        type: "form",
        label: w.settings,
        submit: "saveSettings",
        submitLabel: w.save,
        children: [
          { type: "toggle", label: w.loadBalancing, bind: "data.settings.keyLoadBalancing" },
          {
            type: "select",
            label: w.keyStrategy,
            bind: "data.settings.keyStrategy",
            options: [
              { label: w.strategyRoundRobin, value: "round-robin" },
              { label: w.strategyRandom, value: "random" },
            ],
          },
          { type: "toggle", label: w.advanced, bind: "data.settings.advancedSearch" },
          { type: "toggle", label: w.answer, bind: "data.settings.includeAnswer" },
          {
            type: "select",
            label: w.researchModel,
            bind: "data.settings.researchModel",
            options: [
              { label: w.modelAuto, value: "auto" },
              { label: w.modelMini, value: "mini" },
              { label: w.modelPro, value: "pro" },
            ],
          },
          { type: "toggle", label: w.research, bind: "data.settings.researchEnabled" },
        ],
      },
      { type: "divider" },
      { type: "text", text: b("update.title"), tone: "muted" },
      { type: "text", text: b("update.detail") },
      { type: "text", text: b("update.notes"), tone: "muted", style: { size: "caption" } },
      {
        type: "actions",
        items: [
          { label: w.checkUpdate, action: "checkUpdate", icon: "refresh" },
          { label: w.installUpdate, action: "installUpdate", icon: "download" },
        ],
      },
      { type: "text", text: w.updateHint, tone: "muted", style: { size: "caption" } },
      { type: "text", text: b("footer"), tone: "muted", style: { size: "caption" } },
    ],
  };
}

function v1View(w) {
  return {
    type: "stack",
    title: w.panel,
    children: [
      {
        type: "keyValue",
        items: [
          [w.total, b("metrics.remaining")],
          [w.keys, b("metrics.keyCount")],
          [w.ready, b("metrics.readyCount")],
          [w.progress, b("metrics.caption")],
        ],
      },
      { type: "list", items: b("rows") },
      { type: "actions", items: [{ label: w.refresh, action: "refresh", icon: "refresh" }] },
      { type: "text", text: b("update.detail") },
      { type: "actions", items: [{ label: w.checkUpdate, action: "checkUpdate", icon: "refresh" }, { label: w.installUpdate, action: "installUpdate", icon: "download" }] },
      { type: "text", text: w.footer, tone: "muted" },
    ],
  };
}

export function createNativePanel(ctx, deps) {
  const { buildState, setConfig, nativeAddKey, nativeRemoveKey, logger, updateService } = deps;
  let latest = null;
  let latestUpdate = null;
  const listeners = new Set();

  async function reload(refresh = false) {
    const state = await buildState(refresh);
    if (updateService) {
      try {
        latestUpdate = await updateService.check({ force: false });
      } catch (error) {
        logger?.warn?.(`tavily-search: native update check failed: ${error?.message ?? error}`);
      }
    }
    latest = state;
    for (const fn of listeners) {
      try {
        fn(state);
      } catch {}
    }
    return state;
  }

  const deferred = (label, work) => ({ pending: { label, timeoutMs: 25_000 }, result: async (signal) => await work(signal) });

  ctx.dshGo.panel("keys", {
    view: (_scope, caps) => {
      const w = words(caps?.locale);
      const hasV2 = Array.isArray(caps?.components) && caps.components.includes("form") && caps.components.includes("textField");
      return hasV2 ? v2View(w) : v1View(w);
    },
    data: (_scope, emit, caps) => {
      let stopped = false;
      const send = (state) => {
        if (stopped) return;
        try {
          emit(nativeData(state, caps?.locale, latestUpdate));
        } catch {}
      };
      listeners.add(send);
      const initial = latest;
      if (initial) send(initial);
      void reload(false).catch(() => {});
      const timer = setInterval(() => {
        void reload(false).catch(() => {});
      }, 60_000);
      return () => {
        stopped = true;
        clearInterval(timer);
        listeners.delete(send);
      };
    },
    actions: {
      addKey: (_scope, event) => {
        const value = event?.value?.values?.["data.form.key"];
        return deferred(words(event?.locale).saving, async () => {
          const result = await nativeAddKey(value);
          if (!result.ok) throw new Error(result.message || "添加 Key 失败");
          await reload(false);
          return [
            { type: "toast", text: words(event?.locale).added },
            { type: "patch", data: { form: { key: "" } } },
          ];
        });
      },
      remove: (_scope, event) => {
        const id = event?.value?.id;
        return deferred(words(event?.locale).deleting, async () => {
          const result = await nativeRemoveKey(id);
          if (!result.ok) throw new Error(result.message || "删除 Key 失败");
          await reload(false);
          return { type: "toast", text: words(event?.locale).removed };
        });
      },
      refresh: (_scope, event) =>
        deferred(words(event?.locale).refreshing, async () => {
          await reload(true);
          return { type: "toast", text: words(event?.locale).refreshed };
        }),
      checkUpdate: (_scope, event) =>
        deferred(words(event?.locale).checking, async () => {
          if (!updateService) throw new Error("update service unavailable");
          const res = await updateService.check({ force: true });
          if (!res.ok) throw new Error(res.message || "检查更新失败");
          latestUpdate = res;
          await reload(false);
          return { type: "toast", text: res.hasUpdate ? words(event?.locale).checkedFound(res.latest) : words(event?.locale).checkedUpToDate };
        }),
      installUpdate: (_scope, event) =>
        deferred(words(event?.locale).updating, async () => {
          if (!updateService) throw new Error("update service unavailable");
          const res = await updateService.install();
          if (!res.ok) throw new Error(res.message || "安装更新失败");
          try {
            latestUpdate = await updateService.check({ force: true });
          } catch {}
          await reload(false);
          return { type: "toast", text: words(event?.locale).installedRestart };
        }),
      saveSettings: (_scope, event) => {
        const values = event?.value?.values ?? {};
        const next = {};
        for (const [key, value] of Object.entries(values)) {
          if (typeof key === "string" && key.startsWith("data.settings.")) next[key.slice("data.settings.".length)] = value;
        }
        return deferred(words(event?.locale).saving, async () => {
          const result = await setConfig(next);
          if (!result?.ok) throw new Error(result?.message || "保存设置失败");
          await reload(false);
          return { type: "toast", text: words(event?.locale).saved };
        });
      },
    },
  });

  ctx.dshGo.strip("tavily-strip", (_scope, emit, caps) => {
    let stopped = false;
    const push = async () => {
      try {
        const state = latest ?? (await buildState(false));
        if (stopped) return;
        const w = words(caps?.locale);
        const summary = state?.quota?.summary ?? {};
        const total = summary.totalRemaining;
        emit({
          text: w.strip(summary.keyCount ?? 0, total === null || total === undefined ? null : compactNumber(total)),
          icon: "web-search",
          tone: total === 0 ? "warn" : undefined,
        });
      } catch (error) {
        logger?.warn?.(`tavily-search: strip update failed: ${error?.message ?? error}`);
      }
    };
    void push();
    const timer = setInterval(push, 60_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  });
}
