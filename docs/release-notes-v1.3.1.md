# v1.3.1 — DSH 兼容范围改为仅下界

## 兼容性

- `engines.dsh` 与 `dsh.engines.dsh` 改为 `>=0.2.1-rc.2`，只保留已经验证过的下界，不再写 `<0.4.0-0` 分段或 `^0.4.0-rc.2` 上界。
- 官方 DSH 加载器以 SemVer 范围判断插件，并开启 `includePrerelease`，因此 `0.4.0`、`0.5.0-rc.1`、`1.0.0` 等所有更高版本（含预发布）都会通过版本门槛；以后 DSH 升级不必再为了改版本范围而发插件新版。
- 删除了已过时的静态 `dsh.compatibility.dshReleases` 白名单；兼容范围以 `engines.dsh` 为唯一来源。将来只有 DSH 的改动真的破坏了插件接口时才需要更新。
- 注意：这只是加载前的声明门槛，不会探测 DSH 内部 API 是否变化。若某次 DSH 更新真的不兼容，插件会被正常加载并在运行时暴露问题，届时再修即可。
- 本版不改变搜索、取密钥、设置页、DSH Go 原生面板或自更新逻辑；支持的下界仍是 `0.2.1-rc.2`。

## 验证状态

- 兼容声明和版本更新后重新运行 47 项离线测试，全部通过。
- `node tools/check-syntax.mjs`：18 个 JS 文件通过；`node tools/check-native-view.mjs` 内置结构检查通过。
- SemVer 实测：官方加载器同款 `includePrerelease: true` 下，`>=0.2.1-rc.2` 接受 `0.4.0-rc.2`、`0.4.0`、`0.5.0-rc.1`、`1.0.0`。
- 本次未重跑消耗真实 Tavily credits 的在线冒烟，也未在实体 DSH Go 上重复实测。

## 安装 / 升级

- 已在旧版本的用户：重启 DSH / DSH Go 后，在「Tavily 搜索」设置页的「版本与更新」卡片点「检查更新」，再点「下载并安装」，再次重启生效。
- 手动安装：

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.3.1.tgz
```
- DSH Go / 其他 profile：

```bash
dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.3.1/dsh-tavily-search-1.3.1.tgz
```

## 适用环境

- DSH `>=0.2.1-rc.2`，Node.js ≥ 22；平台为 DSH 插件通用（本机 Windows 验证）。
