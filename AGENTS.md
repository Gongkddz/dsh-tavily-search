# AGENTS.md — dsh-tavily-search

## 定位

这是 DSH Free Search 的 **Tavily 专属独立分支**：只保留 Tavily，不再同步上游新功能，也不把改动合回上游。署名与来源见 `NOTICE` 和 README。

## 改动规则

- 不重新引入其他搜索引擎、抓取服务或“模型内置搜索”供应商。搜索、提取、爬取、站点地图、研究全部只走 Tavily；本地 URL 抓取只作为 `web_fetch` 的兜底。
- API Key 只能进 DSH 凭据中心（`TAVILY_API_KEY`，换行分隔多把）或本地回退存储；不得写进配置、日志、测试夹具、README 或页面响应。界面上只出现末四位与指纹。
- 设置字段的增删必须同时更新：`lib/index.js` 的 `Config`/`configOps`/`publicConfig`、`lib/client.js` 的 `CONFIG_KEYS` 与表单、README。
- DSH Go 原生界面只放声明与 JSON 视图；`dshGo` 不得进入插件顶层 `inject`，只用 `ctx.inject(["dshGo"], …)`。视图 v2 中禁止密码输入框。
- 网页端设置页是主要界面，DSH Go 原生面板是增强；两者都调用同一组宿主操作。

## 验证

```bash
node --test tools/*.test.mjs  # 仅本地保留的离线单元 / 集成 / 渲染测试（不入公开仓库）
node tools/check-syntax.mjs   # 所有 lib/*.js 语法检查
# 需要已取得 DSH Go plugin-kit 时：
node <plugin-kit>/bin/check.mjs . --load --lang zh
```

真实冒烟（仅本地保留，会消耗少量 Tavily credits）：`node tools/live-check.mjs`。

## 发布

- 源码仓库不提交 `node_modules/`、`dist/`、截图以外的构建物、测试生成的临时文件、真实 Key。
- 版本号在 `package.json` / `lib/index.js` 的 `PACKAGE_VERSION` / README 三处同步。
- Release 附件是 `dsh-tavily-search-<version>.tgz`。
