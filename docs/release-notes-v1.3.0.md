# v1.3.0 — 支持 DSH 0.4.0-rc.2

## 兼容性

- 将 `engines.dsh` 与 `dsh.engines.dsh` 更新为 `>=0.2.1-rc.2 <0.4.0-0 || ^0.4.0-rc.2`，同时保留 DSH 0.2 / 0.3 的既有支持，并接受当前官方 DSH `0.4.0-rc.2`。
- 在 `dsh.compatibility.dshReleases` 中补充 `0.4.0-rc.1` 与 `0.4.0-rc.2`。
- 本版只调整兼容声明与版本文档，不改变搜索、取密钥、设置页、DSH Go 原生面板或自更新逻辑。DSH `rc.1 → rc.2` 的官方变更只涉及 POSIX 新文件权限，与本插件 Windows 上验证的运行路径无关。
- DSH 0.4 用户应升级到此版本；旧版 v1.2.0 的引擎上限会拒绝 `0.4.0-rc.2`。

## 验证状态

- 兼容声明和版本更新后重新运行 47 项离线测试，全部通过。
- `node tools/check-syntax.mjs`：18 个 JS 文件通过；`node tools/check-native-view.mjs` 内置结构检查通过。
- 在官方 DSH `0.4.0-rc.2` 上核对插件清单无版本不兼容错误，并用隔离宿主机启动验证可激活。
- 本次未重跑消耗真实 Tavily credits 的在线冒烟，也未在实体 DSH Go 上重复实测。

## 安装 / 升级

- 已在 v1.0.x / v1.1.x / v1.2.x 的用户：重启 DSH / DSH Go 后，在「Tavily 搜索」设置页的「版本与更新」卡片点「检查更新」，再点「下载并安装」，再次重启生效。
- 手动安装：

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.3.0.tgz
```
- DSH Go / 其他 profile：

```bash
dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.3.0/dsh-tavily-search-1.3.0.tgz
```

## 适用环境

- DSH `>=0.2.1-rc.2 <0.4.0-0 || ^0.4.0-rc.2`，Node.js ≥ 22；平台为 DSH 插件通用（本机 Windows 验证）。
