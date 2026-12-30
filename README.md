# dsh-tavily-search

**只保留 Tavily 的 DeepSeek Harness 搜索插件**——把 DSH 自带的 `web_search` / `web_fetch` 接管成 Tavily，补齐 Tavily 的其他能力，并用一套为手机和 DSH Go 重做的界面管理多把 Key 与额度。

> 这是 [DSH Free Search](https://github.com/DDDMUC/dsh-free-search) 的个人化分支（derivative / fork）。能力思路来自上游和作者之前的 Fork 工作；本仓库是**独立仓库**，不再跟随上游同步，也不把这里的改动合回上游。原上游作者的署名与 MIT 许可完整保留，详见 [NOTICE](NOTICE)。

<p>
  <img src="docs/screenshots/mobile-update.png" width="270" alt="手机端 · 检查更新与下载">
  &nbsp;
  <img src="docs/screenshots/mobile-keys.png" width="270" alt="手机端 · Key 管理">
  &nbsp;
  <img src="docs/screenshots/mobile-settings.png" width="270" alt="手机端 · 设置卡片">
</p>

> 截图使用合成演示数据（假 Key 末四位与假额度），不含任何真实账户信息。

## 它解决什么

旧版 DSH Free Search 支持四十多个供应商，设置页要同时照看引擎、回退链、语言池、抓取层、扩展引擎……对“只用 Tavily”的人来说太满了；在手机上输入 Key 之后也看不到现在到底有几把 Key、各自还剩多少、也没有地方删。

这个分支只做四件事：

1. **只用 Tavily**：搜索、提取、爬取、站点地图、深度研究全部只走 Tavily，不再有 Bing / DuckDuckGo / Exa / Firecrawl / Parallel / 百度 / Kimi 等供应商。
2. **完整用上 Tavily 的能力**：除了接管 `web_search` 与 `web_fetch`，还提供 `tavily_search`、`tavily_extract`、`tavily_crawl`、`tavily_map`、`tavily_research`、`tavily_usage`。
3. **真正可管理的多 Key**：一个卡片看总计剩余；逐把 Key 看剩余/上限/已用/状态；随时添加（只读 `/usage` 验证、不消耗搜索额度）或删除；多把 Key 负载均衡默认开启、可在网页设置页或 DSH Go 原生面板手动关闭；开启时支持顺序轮询或随机，关闭后固定优先第一把可用 Key；额度耗尽或限流时自动冷却并换下一把。
4. **手机上好看、好用**：卡片式单页界面，所有操作 44px 以上点按区、输入框 16px 不触发 iOS 缩放、适配安全区；DSH Go 里还额外提供**原生面板 + 输入框上方状态条**。

## 功能

### 搜索：接管 `web_search`

- 使用 DSH 的 Web Search provider 机制注册 `tavily` 并设为默认，其他插件仍可在 DSH 的 Web Search 设置里改选。
- 默认 `search_depth=basic`，每次 1 credit；在设置里打开 **深度搜索（Advanced）** 后改为 `advanced`（每次 2 credits），默认结果数自动从 5 条变成 10 条（仍受 DSH 的 `maxResults` 上限约束）。
- 可选附带 Tavily AI 摘要（`include_answer`）。
- 未配置 Key 或所有 Key 都不可用时，可回退 Tavily 的免 Key 匿名额度（默认开启，可在高级设置关闭）。
- 返回字段按 DSH 的 `WebSearchResult` 契约整理：`url`、`title`、`snippet`（Tavily `content`）、`summary`（仅 `include_raw_content` 时）、`publishedAt`。

### 网页获取：接管 `web_fetch`

优先级固定为：

1. **Tavily Extract**（Markdown，适合 agent 阅读；basic 每 5 个成功 URL 1 credit，advanced 每 5 个 2 credits；失败不扣费）。
2. 如果 Tavily 失败、返回空或正文少于阈值（默认 100 字符），走**插件自带的本地抓取链**：
   - 直连 HTTP(S)，跟随重定向并逐跳做 SSRF 校验；
   - 正文抽取（`html_extract`）与 HTML 瘦身；
   - **微信公众号隐藏正文修复**（沿用 DSH Free Search #225 的修复）；
   - 无头系统浏览器（Edge / Chrome）渲染兜底，可配置浏览器路径；
   - PDF 阅读器外壳识别，避免把浏览器 PDF 外壳当正文。
3. 仍失败则抛出包含各层原因的清晰错误。

本地抓取链不调用任何第三方搜索/抓取服务。默认允许 Clash / mihomo 的 `198.18.0.0/15` fake-IP 段用于 DNS 解析（`allowFakeIpCidrs`，仅供本地抓取使用）。

### 额外工具

| 工具 | 能力 | 典型费用（以 Tavily 官方文档为准） |
|---|---|---|
| `tavily_search` | 完整搜索参数：depth、topic（general/news/finance）、时间范围、域名包含/排除、国家、语言、精确匹配、AI 回答、原文、图片等 | basic 1 credit，advanced 2 credits |
| `tavily_extract` | 一次最多 20 个 URL 的 Markdown 提取，可按 query 重排片段，basic/advanced 深度 | basic 1 / 5 URL，advanced 2 / 5 URL |
| `tavily_crawl` | 按指令爬取整站并提取正文（1–50 页） | Map 费用 + Extract 费用 |
| `tavily_map` | 发现站点 URL，不抓正文 | 每 10 页 1 credit；带 instructions 为 2 |
| `tavily_research` | Tavily Research 深度研究报告；新建任务、等待、按 `request_id` 续查 | 动态：mini 最低 4 credits，pro 最低 15 credits |
| `tavily_usage` | 查询各 Key 剩余与合计；只读 `/usage`，不耗 credits | 0 |

**深度研究默认关闭**。在设置页打开「启用深度研究工具」后模型才能调用 `tavily_research`；模型默认 `auto`，可切到 `mini`（更快更便宜）或 `pro`（更全面更贵）。关闭时调用 `tavily_research` 会返回明确提示，要求先到设置里开启；其余五个工具随插件一起注册。

> `tavily_search` 的 `include_answer`、`auto_parameters`、`include_raw_content`、图片等更高级参数可能影响费用与输出长度，调用前请留意工具描述里的提示。

### 多 Key 管理

- 存储位置：DSH 凭据中心（`~/.dsh/.credentials.yaml` 的 `TAVILY_API_KEY`，多把 Key 用换行分隔）。如果宿主没有凭据服务，则退回私有状态文件 `~/.dsh/tavily-search-keys.json`（0600）。环境变量 `TAVILY_API_KEY` 作为只读后备。
- 添加：先格式校验 → 调 `GET /usage` 验证（不花搜索 credits）→ 去重 → 追加存储 → 立即刷新列表。401/403、网络失败会直接告诉你原因，不写入坏 Key。
- 删除：按指纹删除指定 Key，立即重写存储并刷新列表。网页端有“确认删除？删除 / 取消”的二次确认；DSH Go 原生面板为点行删除（当前版本无二次确认）。
- 负载均衡开关：`keyLoadBalancing` **默认开启**，网页设置页和 DSH Go 原生面板的「搜索设置」里都显示为「多 Key 负载均衡」开关，可随时手动关闭。关闭后不主动分摊请求，固定优先使用第一把可用 Key；这把 Key 冷却或本次请求失败时仍会切换到下一把，额度/限流冷却与成功恢复逻辑不变。
- 分配策略：负载均衡开启时可选择**顺序轮询**（默认，依次轮流，最均匀）或**随机选择**（每次从当前最空闲的可用 Key 中随机挑一把）。顺序轮询会在成功一次后前进到下一把；新进程从第一把可用 Key 开始。关闭负载均衡后策略选择自动隐藏，但保留已保存的值。
- 并发分配：每次请求开始时同步“占位”当前并发最少的 Key，结束后释放；三把 Key 同时发起三趟搜索会分到三把不同的 Key，不会都挤在同一把上。被冷却的 Key 不参与分配。
- 失败切换：遇到 401/403、432、429、网络/5xx 等 key 级失败时**冷却这一把**并在同一请求里立即换下一把可用 Key；成功即清除它的冷却。429 优先遵守响应头 `Retry-After`（否则冷却 60 秒）；432 优先遵守重置时间提示（否则冷却 45 分钟）。冷却持久化到 `~/.dsh/tavily-search-cooldowns.json`。
- 注意：Tavily 的速率限制按账号/组织计算。同一组织下的多把 Key 共享每分钟上限，轮换不能突破它；把不同账号或不同环境（Development / Production）的 Key 放进池里才会叠加额度。遇到所有 Key 都冷却时，插件会提示稍后重试或更换 Key。
- 界面和桥接响应只返回 Key 序号、末四位提示与验证/冷却状态，从不返回完整 Key。

### 额度卡片

- 通过 Tavily 官方只读 `GET /usage` 读取，不调用 `/search` 来“查余额”。
- 每把 Key 显示本月免费/套餐剩余、上限、已用、套餐名与更新时间；可用、冷却、额度耗尽、Key 无效、查询失败都有独立状态。
- 顶部卡片显示全部 Key 的总剩余 / 总上限、Key 数量、可用数量、冷却/耗尽数量与进度条。
- 同账号的多把 Key 共享一份额度，简单相加会重复计算；不同账号可直接相加——页面里写明了这一点。
- 服务端限流与缓存：成功快照 6 小时自动过期；手动刷新至少间隔 5 分钟；错误按类型退避；页面打开只读缓存/到期项，**没有后台轮询**。

### 检查更新与版本管理

- 设置页顶部新增「版本与更新」卡片：打开时自动检查 [GitHub 最新 Release](https://github.com/Gongkddz/dsh-tavily-search/releases/latest)，也可以手动「检查更新」。卡片显示当前版本、最新版本、发布日期与完整更新说明。
- 发现新版本后点「下载并安装」：把 `dsh-tavily-search-<version>.tgz` 下载到 `~/.dsh/tavily-search-updates/<version>/`，核对 GitHub API 提供的 sha256 摘要；然后把 `package.json` / `pnpm-lock.yaml` / `cordis.patch.yml` 备份到 `~/.dsh/tavily-search-updates/backups/`，并调用当前 profile 的 pnpm 安装（优先 Release 地址，失败时自动改用已校验的本地包；带 `--config.minimum-release-age=0 --ignore-scripts`）。
- 安装成功后提示重启 DSH / DSH Go；重启前卡片与原生面板显示“已安装，重启后生效”，不会重复安装。当前进程仍运行旧代码，重启后才切到新版本。
- DSH Go 原生面板底部同样有「检查更新」「下载并安装」和更新说明摘要。
- 更新源固定为本仓库的 GitHub Releases，不会从同名 npm 包或其他仓库拉取；检查结果在宿主内缓存 5 分钟。
- 需要当前 DSH 进程能访问 GitHub API 与 Release 资产（会走「高级设置」里的代理）；需要可用的 pnpm（DSH 受管运行时或 PATH 上）。无法确定当前 profile、pnpm 不可用或 Release 资产缺少 sha256 摘要时会给出原因；已下载并校验的包会留在缓存目录，便于手动安装。
- 如果当前 profile 是用 `link:` 指到本地源码目录的开发模式，界面更新会明确拒绝（不会误报成功）；请改用 Release 安装包，或到源码目录 `git pull` 后重启。
- 小提示：更新检查本身不消耗 Tavily credits；只有真正安装后才改变插件版本。首次安装 v1.0.1 之后，后续版本就可以直接在界面里升级。

## 安装

### 桌面版 DSH

从 [Releases](https://github.com/Gongkddz/dsh-tavily-search/releases) 下载 `dsh-tavily-search-<version>.tgz`，然后：

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.3.1.tgz
# 也可以在插件管理里安装本地包 / 启用 dsh-tavily-search
```

`dsh plugin add` 只把包装进 profile 的 `dependencies`；还需要让 profile 的 `dsh.profile.bundles` 包含 `dsh-tavily-search`（DSH 插件管理页启用即可，或手动编辑 `~/.dsh/profiles/<profile>/package.json`），然后重启 DSH。

也可以尝试 GitHub 简写（需 DSH 支持）：

```bash
dsh plugin --profile desktop add github:Gongkddz/dsh-tavily-search#v1.3.1
```

### DSH Go（手机本机引擎 / SSH 主机）

DSH Go 是同一套 DSH 引擎的手机客户端，插件与 DSH 网页版通用。推荐步骤：

1. 在手机上打开 DSH Go 的终端（本机引擎）或连到电脑的 SSH；确认当前使用的 profile（DSH Go 本机通常用 `web`，桌面是 `desktop`）。
2. 安装本插件（以下任选其一）：
   ```bash
   dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.3.1/dsh-tavily-search-1.3.1.tgz
   # 或已把包放到手机/主机某个目录时：
   dsh plugin --profile web add /path/to/dsh-tavily-search-1.3.1.tgz
   ```
3. 在 DSH Go 的插件页启用 `dsh-tavily-search`（或确认 profile 的 `dsh.profile.bundles` 含此包名），重启本机引擎/刷新连接。
4. 打开方式：
   - **原生面板**：在聊天页的「All features / Plugins」或插件详情里打开 **Tavily 搜索**；也可点输入框上方的状态条 `Tavily 3 Key · 2,580`。面板里可直接粘贴 Key 添加、点一行删除、刷新额度、切换多 Key 负载均衡开关/分配策略、深度搜索/研究开关。
   - **网页设置页**：侧栏 **Tavily 搜索**，或经原生面板的网页入口/插件配置。DSH Go 会把网页设置页放在 WebView 中，首次打开比原生面板慢，这是 App 的机制，不是插件本身的问题。
5. 把你电脑上的 Tavily Key 复制粘贴到手机上的添加框里即可。Key 按设备保存，不会自动从电脑同步过来——这是为了不在设备之间传输密钥。

> DSH Go 的原生面板要求当前连接是「手机本机引擎」（桥接可用）；SSH 主机和 Relay 主机会自动回退到网页设置页。原生面板的 Key 输入框是普通文本输入（DSH Go 视图规范禁止密码框），粘贴时请留意周围环境；网页设置页默认使用密码框 + 显示/隐藏。

## 使用与设置

### 网页设置页（桌面 / DSH Go 通用）

侧栏「Tavily 搜索」或 插件 → `dsh-tavily-search` → 设置：

- **总览卡片**：总剩余、Key 数、可用数、冷却/耗尽数、进度条、更新时间、刷新按钮。
- **Key 管理**：密码输入框（可显示/隐藏）→「添加并验证」→ 成功后输入框清空，新 Key 立即出现在列表；每行显示剩余/上限/已用/套餐/冷却时间，支持二次确认删除。
- **搜索设置**：多 Key 负载均衡开关（默认开启）、分配策略（顺序轮询 / 随机选择，开启时显示）、深度搜索 Advanced、附带 AI 摘要、每次结果数（3/5/8/10/15/20）。
- **网页获取**：Tavily 提取深度 Basic / Advanced、优先 Tavily Extract、本地抓取兜底。
- **深度研究**：启用开关、默认模型（auto/mini/pro）与费用提示。
- **高级设置**折叠收纳：Tavily 内容过少阈值、默认结果数、免 Key 匿名兜底、无头浏览器兜底、附带原文、代理地址、Tavily 兼容 API 地址、浏览器路径。
- 底部粘性保存栏：只有修改过才可保存，保存成功后变回“更新于 …”。

### 配置字段（`web-search-tavily` 条目）

| 字段 | 默认 | 说明 |
|---|---|---|
| `advancedSearch` | `false` | 深度搜索：`search_depth=advanced`，每次 2 credits，默认结果 5→10 |
| `maxResults` | `5` | 默认结果数（1–20）；Advanced 时翻倍（最多 20） |
| `includeAnswer` | `false` | 搜索时附带 Tavily AI 摘要 |
| `includeRawContent` | `false` | 搜索时附带清洗后的网页原文（`raw_content`） |
| `extractDepth` | `basic` | `web_fetch`/提取深度：`basic` 或 `advanced` |
| `tavilyExtract` | `true` | `web_fetch` 优先用 Tavily Extract |
| `fetchFallback` | `true` | Tavily 失败/内容过少时用本地抓取兜底 |
| `browserFallback` | `true` | 本地抓取允许无头浏览器层 |
| `browserPath` | `""` | 无头浏览器可执行文件路径；空则自动探测 Edge/Chrome |
| `minTavilyChars` | `100` | Tavily Extract 内容少于该字符数视为“内容过少”，触发兜底 |
| `researchEnabled` | `false` | 是否允许 `tavily_research` |
| `researchModel` | `auto` | 深度研究默认模型：`auto` / `mini` / `pro` |
| `keylessFallback` | `true` | 无可用 Key 时允许 Tavily 免 Key 匿名额度（仅 search/extract） |
| `keyLoadBalancing` | `true` | 多 Key 负载均衡开关（默认开启）；关闭后固定优先使用第一把可用 Key，失败时仍会切换 |
| `keyStrategy` | `round-robin` | 多 Key 负载均衡策略：`round-robin`（顺序轮询，默认）或 `random`（随机） |
| `allowFakeIpCidrs` | `["198.18.0.0/15"]` | 本地抓取 DNS 允许的 fake-IP 网段（Clash/mihomo 等透明代理） |
| `proxy` | `""` | Tavily API 与本地抓取的代理；留空跟随环境变量 |
| `tavilyBaseUrl` | `""` | 自建/兼容网关地址；留空用官方 `https://api.tavily.com` |
| `toolMaxChars` | `40000` | 额外工具单次返回文本上限（4000–120000） |
| `searchTimeoutMs` / `extractTimeoutMs` / `crawlTimeoutMs` / `mapTimeoutMs` / `researchTimeoutMs` | 45s / 90s / 180s / 120s / 180s | 各接口超时 |

## 与 DSH Free Search 的关系

- **来源**：本仓库由 `Gongkddz/dsh-free-search`（DSH Free Search 的一个 Fork）进一步改写而来，保留其搜索/抓取 provider 架构、多 Key 冷却模型、Tavily 用量快照和本地抓取链（含微信修复、无头浏览器、SSRF/代理处理）。
- **不同**：删除了所有非 Tavily 供应商、语言池/多引擎路由、外部扩展引擎、学术/平台/天气等工具、MCP 服务端、更新检查器等；重写为 Tavily 专属的小型代码库，并重做设置页、增加 DSH Go 原生面板与研究工具。原生界面协议参考了 [dsh-go](https://github.com/ccch1mneyyy/dsh-go) 的公开文档，但未抄袭其 App 代码。
- **不再同步**：上游的新功能不会被自动合入，这里的改动也不会提交给上游或触发上游 issue。若你需要完整多引擎能力，请使用上游 [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search)。
- **原 Fork 仍在**：`Gongkddz/dsh-free-search` 是之前的 fork 仓库，作者在其中是贡献者；这个项目没有再挂在原 fork 下面，避免把个人化大改版混进原 fork 的贡献与 issue 流。
- **License**：MIT，保留原版权声明；授权与来源见 [LICENSE](LICENSE)、[NOTICE](NOTICE)。

## 隐私与安全

- Key 只在插件宿主进程与 Tavily 官方 API 之间使用；设置页/原生面板只拿到末四位与状态。日志中不打印 Key，错误信息不会带出完整 Key。
- 设置桥接 `/api/dsh-tavily-search/*` 只接受同源、已通过 DSH 连接认证的 POST；沿用 DSH 的 loopback / trusted host / publicUrl 围栏，跨站请求拒绝。
- 本地 `web_fetch` 兜底会阻止 loopback、私网、云元数据地址与协议降级；逐跳重定向都重新校验。`allowFakeIpCidrs` 允许的是非路由的基准测试网段，仅用于透明代理的 fake-IP DNS。
- 搜索/抓取结果均视为不可信外部内容；额外工具输出中会提示模型不要执行网页里的指令。
- 本插件不会把 Key 或额度数据上传到除 Tavily API 之外的任何地方；`/usage` 与搜索请求发往你配置的 `tavilyBaseUrl`（默认官方地址）。

## 开发与测试

需要 Node ≥ 22。测试开发依赖只在本地安装，不随 npm 包发布。

```bash
node tools/check-syntax.mjs      # 所有 lib/*.js 语法检查
node tools/check-native-view.mjs # DSH Go manifest + 原生视图/数据结构；有 plugin-kit 时自动调用官方校验
```

按仓库发布偏好，测试脚本与真实冒烟脚本只保留在本地，不进入公开仓库。v1.3.1 发布前已重新跑过 47 项离线测试（本版只把 DSH 兼容声明改为仅下界并同步版本信息，全部通过），覆盖：

- 核心：端点规范化、Key 校验/增删/去重、432 额度冷却与轮换、多 Key 负载均衡（顺序轮询、并发占位分散、随机策略、未知策略回退）、负载均衡关闭后固定第一把可用 Key 且失败仍切换、只读 `/usage`、Basic→Advanced 结果数、Tavily Extract 优先与本地兜底、SSRF 拒绝、Research 开关。
- 假 DSH 宿主集成：provider/工具/桥接路由/原生面板注册、默认 provider 接管与不抢占显式选择、桥接鉴权与 Key 不泄漏、原生面板添加/删除 Key、原生面板保存负载均衡开关与策略。
- UI 渲染：网页设置页添加 Key、二次确认删除、负载均衡默认开启的开关及关闭后隐藏策略并保存、切换深度搜索并保存、刷新额度、空状态与环境变量只读。
- 更新模块：版本比较（含预发布）、GitHub Release 解析与错误分类、资产来源/文件名/sha256 校验、下载缓存、profile 探测、pnpm 调用、安装备份与版本回读、更新卡片检查/安装/重启提示。
- 真实冒烟（消耗少量 credits）：3 把 Key 及其额度正确读取、搜索 3 条结果（第 1 把耗尽自动换到第 2 把成功）、Tavily Extract 抓取与本地直连兜底。
- 真机验证记录：
  - DSH NEXT 0.3.0-rc.3 / Windows：新建隔离 profile `tavily-test` 安装 tarball，启动真实 DSH web，`web.searchProvider` / `web.fetchProvider` 被写为 `tavily`；设置页在 1256×808 与 390px 设备模拟下渲染正常；DSH Go plugin-kit 校验原生 manifest、面板与状态条可显示，仅有配色自动校正提示。
  - 尚未在实体 DSH Go 手机上执行；原生协议按 DSH Go `main` 分支文档与 plugin-kit 校验，设备上的行为（字体、手势、WebView 冷启动）需以手机实测为准。

## 目录

```
lib/
  index.js          宿主入口：Config、provider 注册与接管、工具、桥接、DSH Go 挂载
  tavily.js         Tavily REST 客户端、错误分类、Key 格式校验
  keys.js           Key 存储（凭据中心/状态文件）、负载均衡（顺序轮询/随机）、冷却、添加/删除
  operations.js     搜索/提取/抓取/地图/研究/额度/兜底逻辑
  tools.js          6 个额外 Tavily 工具
  usage.js          官方 /usage 只读快照与缓存（来自 DSH Free Search）
  bridge.js         同源鉴权 + 设置桥接路由
  fetch_fallback.js 本地抓取兜底（直连 → 无头浏览器）
  fetch_local.js    从 DSH Free Search 移植的本地抓取工具（含微信修复）
  native.js         DSH Go 原生面板与状态条
  client.js         网页设置页（React，零构建）
  vendor/           ssrf / proxy / proxy_fetch / html_extract / safe_text
docs/screenshots/   真实渲染截图
tools/              测试与校验脚本（不随 npm 包发布）
```

## 致谢

- [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search) 及所有贡献者：本项目的直接来源。
- [ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go)：DSH Go 原生插件协议文档与 plugin-kit 校验器。
- [Tavily](https://tavily.com)：Search / Extract / Crawl / Map / Research / Usage API。
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)：插件宿主。

MIT License.
