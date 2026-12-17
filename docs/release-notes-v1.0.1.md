# dsh-tavily-search v1.0.1

新增 **检查更新 / 下载更新**：所有设备都从同一个 GitHub Releases 获取最新版本与更新说明。

## 安装包

- `dsh-tavily-search-1.0.1.tgz`（下方 Assets）
- SHA-256：`542768b086d377d1d68f3591216dcb0c468d059c2bf68bd5953c0c715748a5f0`

## 新功能

- 设置页新增「版本与更新」卡片：打开时自动检查，也可以手动检查；显示当前版本、最新 Release 版本、发布日期与完整 Release 更新说明。
- 「下载并安装」按钮：下载本仓库 Release 的 `dsh-tavily-search-<version>.tgz`，校验 GitHub 提供的 sha256，再安装到当前 DSH profile；安装前自动备份 `package.json` / `pnpm-lock.yaml` / `cordis.patch.yml`。
- 安装成功后提示重启 DSH / DSH Go，重启前显示“已安装，重启后生效”，不会重复安装。
- DSH Go 原生面板底部新增「检查更新」「下载并安装」与更新说明摘要。
- 更新源固定为 `Gongkddz/dsh-tavily-search` 的 GitHub Releases，不会从同名 npm 包或其他仓库安装。
- 检查结果在宿主内缓存 5 分钟；下载文件保存在 `~/.dsh/tavily-search-updates/`；安装前备份在 `~/.dsh/tavily-search-updates/backups/`。
- 本地 `link:` 源码链接安装（开发模式）会被明确拒绝，不误报成功；请使用 Release 安装包或 `git pull`。

## 安装与升级

桌面版首次安装：

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-tavily-search-1.0.1.tgz
```

DSH Go / 手机：

```bash
dsh plugin --profile web add https://github.com/Gongkddz/dsh-tavily-search/releases/download/v1.0.1/dsh-tavily-search-1.0.1.tgz
```

已经装过带更新功能的版本后，直接在设置页或 DSH Go 原生面板点「检查更新」→「下载并安装」→ 重启即可，不需要再手动下载安装包。

## 来源与许可

基于 [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search)（MIT）改写；独立仓库，不跟随上游同步。署名见 `NOTICE` / `LICENSE`。

## 验证

- 本地 43 项离线测试全部通过（核心、更新模块、假 DSH 集成、React 渲染）。
- 真实 DSH 0.3.0-rc.3 隔离 profile（从 tarball 安装）：带更新功能的 1.0.0 实际检查到 GitHub 最新 Release，随后发布 1.0.1，在设置桥接接口中完成下载、校验、安装（约 2.4 秒），重启后确认运行 1.0.1 且已是最新。
- DSH Go 原生面板更新区通过官方 plugin-kit 校验可显示。
- 实体 DSH Go 手机尚未实测；原生面板触摸与 pnpm 安装路径需以真机为准。

## 说明

- GitHub API 未登录限流约每小时 60 次；网络不通或限流时卡片会显示原因，不影响搜索。
- 更新需要当前 DSH 进程能访问 GitHub API 与 Release 资产；需要可用的 pnpm（DSH 受管运行时或 PATH）。无法确定 profile / pnpm 不可用时会保留已下载的校验包并提示手动安装。
- 更新在重启后才生效；当前进程不会热替换已加载的代码。
