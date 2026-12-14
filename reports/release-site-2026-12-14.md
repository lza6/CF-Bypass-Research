# 站点架构收口 site-2026-12-14

基线：`master@7dad27e`（v6.8.2 线）之后的站点批次。
提交：`2d6bd55`（共享站点壳与信息卫生）、`48ae59c`（测试数 1396→1397 同步）。

## 变更

- 新增 `site/components/SiteShell.tsx`，skip-link / ThemeScript / Header / main / Footer 单一来源；两个 root layout 49→25 行，仅保留 lang、metadata/viewport 与字体 class。
- `rootMetadata(locale)`、`rootViewport`、`fontClassName` 收口 favicon（走 `withBasePath`）与主题色。
- 清理死导出：`lib/routes.ts` 只保留 `allRoutes`；删除 `dict()`、`metricsTitle`、`quickstartTitle`。
- Benchmarks 卡片改用 `Card` 原语；图表卡标题独立为 `chartTitle`（消除两个「数据表」）；复制按钮 36→44px，并补 e2e 尺寸断言。
- 测试数同步：`docs/facts.json` / README / 索引 / test_ledger / 站点基准 1396→1397。

## 验证

- 本地：typecheck、lint、content 22/22、build、CSP 17 文件 18 hash、tokens 39 文件 0 硬编码、contrast、SEO 18 行、bundle 203,727 + 243,420 + 7,548 B。
- Playwright 52/52（路由、控件、无 JS、11 视口、safe-area）；`verify:site` 14 路由 axe 0；按钮矩阵 6/0；`test:basepath` 14 页 27 链 0 失败。
- 压测 6000 请求 / 32 并发：0 错误、2,113 rps、p95 25.72ms、p99 28.89ms（本机静态服务器，地板值）。
- Lighthouse 桌面与移动：`/`、`/en/` 均 100/100/100/100，LCP 1.2s、CLS 0、TBT 40ms。
- 线上：gh-pages `1cd3e86`；`test:live` 14 路由 axe 0 / 39 视口 failures=0；H1 44px/700、导航带 `/CF-Bypass-Research` 前缀、禁 JS 卡片 opacity=1、favicon 200、benchmark 1397。
- CI：`site-ci` 49254026854、`ci` 49254026908 双绿。

## 回滚

- 代码：`git revert 2d6bd55 48ae59c`。
- 部署：gh-pages 回退到上一导出 `e1c66b0`（对应 `2d6bd55`）或 `9944895`（对应 `7dad27e`）：`git revert 1cd3e86` 推送到 gh-pages，或对旧 SHA 重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-architecture-closeout-2026-12-14.json`
- `evidence/site-loadtest-2026-12-14.json`
- `evidence/live-e2e-2026-12-14.json`
- `计划书/站点前端架构与UIUX审查指南-20261212.md` §14
