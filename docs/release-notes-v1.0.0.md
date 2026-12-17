# dsh-tavily-search v1.0.0

**只保留 Tavily 的 DeepSeek Harness 搜索插件**，第一个公开发布版。

## 安装包

- `dsh-tavily-search-1.0.0.tgz`（下方 Assets）
- SHA-256：`3e049516da05b50ac3fe7a8f7d17b2224ffbc393fedcfc253c836e6e55d04cfd`

## 安装

桌面版：

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.0.0.tgz
```

然后在插件页启用 `dsh-tavily-search`（或把 `dsh-tavily-search` 加进 profile 的 `dsh.profile.bundles`），重启 DSH。

DSH Go（手机本机引擎 / SSH 主机）：

```bash
dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.0.0/dsh-tavily-search-1.0.0.tgz
```

启用插件、重启本机引擎后，在 DSH Go 的 All features / Plugins 里打开原生 **Tavily 搜索** 面板；也可以点输入框上方的状态条 `Tavily 3 Key · 1917`。把电脑上的 Key 粘贴到手机的添加框即可（Key 按设备保存）。

## 这一版有什么

- **只用 Tavily**：删除 Bing / DuckDuckGo / Exa / Firecrawl / Parallel / 百度 / Kimi 等所有其他供应商。
- **接管 `web_search`**：Basic 1 credit；设置里打开「深度搜索 Advanced」变 2 credits，默认结果 5→10 条；可选 AI 摘要。
- **接管 `web_fetch`**：Tavily Extract（Markdown）优先；失败、为空或少于阈值时，自动降级到本地直连 HTTP + 正文抽取（含微信公众号隐藏正文修复）+ 无头系统浏览器。
- **完整 Tavily 工具**：`tavily_search`、`tavily_extract`（最多 20 URL）、`tavily_crawl`、`tavily_map`、`tavily_research`（默认关闭，需在设置中启用；动态计费，mini 最低 4 credits、pro 最低 15）、`tavily_usage`。
- **Key 管理终于完整**：总剩余卡片、逐把 Key 的剩余/上限/已用/状态、添加（`/usage` 只读验证，不花搜索 credits，去重）、删除（网页端二次确认）、额度耗尽/鉴权失败冷却并自动换下一把。
- **手机优先的新界面**：卡片式单页、44px 点按区、16px 输入、安全区适配、粘性保存栏；另有 **DSH Go 原生面板与状态条**（按 DSH Go plugin-kit 校验）。
- **安全**：Key 只进 DSH 凭据中心（或 0600 私有文件）；界面/桥接响应只返回末四位与指纹；桥接同源、经宿主认证；本地抓取逐跳 SSRF 校验。

## 来源与许可

基于 [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search)（MIT）和作者之前的 Fork 工作改写；本仓库是独立仓库，不跟随上游同步，也不把改动合回上游。署名与来源见仓库的 `NOTICE` / `LICENSE`。

## 验证

- 29 项离线测试（核心 / 假 DSH 集成 / React 渲染）通过；17 个运行时 JS 文件语法检查通过。
- 真实 DSH 0.3.0-rc.3（隔离 profile `tavily-test`）：`web.searchProvider` 与 `web.fetchProvider` 写为 `tavily`；设置页、Key 添加/删除、额度刷新正常；492px 宽度下布局正常。
- 真实 Tavily 冒烟：3 把 Key、总剩余 1,917 / 3,000；搜索 3 条结果并消耗 1 credit；第 1 把 Key 额度耗尽时自动换到第 2 把成功；Tavily Extract 与本地直连兜底均成功。
- DSH Go 原生 manifest/面板/状态条经官方 plugin-kit 校验可显示（仅有配色自动校正提示）。
- **尚未在实体 DSH Go 手机上实测**；原生面板的触摸与 WebView 冷启动表现需以真机为准。桌面端本次验证也是通过真实 DSH Web 服务 + 浏览器完成，未重启你正在使用的 DSH Desktop 窗口。

## 已知限制

- DSH Go 原生面板的 Key 输入框是普通文本（App 视图规范禁止密码框）；需要遮挡时请用网页设置页。
- 原生面板删除 Key 是点行即删，无二次确认（网页设置页有）。
- 同一 Tavily 账号下多把 Key 共享额度，顶部“总剩余”简单相加会重复计算；不同账号可直接相加，界面有说明。
- 深度研究任务如超过单次等待时间会返回 `request_id`，需让模型再次调用 `tavily_research` 并传入该 id 取回。
- `web_fetch` 的本地兜底不解析二进制 PDF；PDF 主要依赖 Tavily Extract，失败时会给出原因。
