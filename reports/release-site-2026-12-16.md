# 站点 UI 收口与门禁加固 site-2026-12-16

基线：性能批次 `site-2026-12-15-perf`（`33381b5` → gh-pages `29112d4`）之后。
代码提交：`436d7c1`（404 整站外壳、语言切换未知路由回首页）、`6da5305`（UI 证据与门禁加固）、复审修复提交（axe 动画过滤、wall 用例页内计时）。
部署：gh-pages `c38d900`（导出 `be42a96`）。

## 变更

- 导出 404 页复用 `SiteShell`：主题脚本、导航、页脚、语言切换与整站一致；深色系统下不再白闪孤页。
- `SiteHeader.languageTarget` 只映射 `PAGES` 已知路由，未知路由回对方语言首页；不再造出 `/en/_not-found/`。`test:basepath` 14 页 / 27 链接逐条验证。
- UI 截图矩阵补 `/404/` 与 `/_not-found/`，16 路由面 × 4 视口 × 双主题 + 4 交互态 = 132 张；逐图目检记录见 `evidence/site-ui-acceptance-2026-12-15.json`。
- `check-bundle.mjs` 按整段 `<link>` 解析样式表（属性顺序不影响度量），新增无样式表路由的失败 fixture。
- `check-basepath.mjs` 运行开头还原中断遗留的 `out.__basepath_backup`。
- `live-e2e` / `button-matrix` / `ui-shots` 支持 `CHROME_PATH`；按钮矩阵 launch 失败也回收服务。
- `verify-site.mjs` 的 axe 前收敛只等 `document.timeline` 上有限次数的运行中动画；滚动驱动与循环动画不再空耗 2 s 上限。
- wall 场景用例改为页内 MutationObserver 记录挂载时刻，断言 ≥ 1400 ms after `loadEventEnd`，消除驱动器采样与 1.5 s 窗口的竞态。

## 验证

- 本地：lint/typecheck、build、bundle 144,123 / three 243,420 / css 7,590 / fonts 71,580 B、content 22/22、tokens/contrast/SEO 全绿。
- Playwright **55/55**；verify:site 14 路由 × 4 模式 axe 0（51 s）；matrix 6/0；basepath 14 页 27 链 0 失败。
- 压测 6000 请求 / 32 并发：0 错误、1,731.6 RPS、p95 28.71 ms、p99 35.22 ms。
- Lighthouse 桌面 100×4（LCP 320·287 ms、TBT 0、CLS 0）；移动 100·99（LCP 1242·1202 ms、TBT 86·102 ms、CLS 0）。
- 线上 `test:live`：14 路由 / 39 视口 / failures=0（导航、语言、404、主题、步进器、复制、FAQ、页脚、CTA、场景、移动菜单均真实点击）。
- HTTP 矩阵 24/24：HTML 200 + `max-age=600` + CSP + 整站 header；JS/CSS gzip；woff2 200；自定义 404 状态 404 且带外壳；语言链接回首页。
- 独立复审 `review_diff.py --base cc7248d --paths site` 两轮均 PASS：r1（0 P0/P1，5 P2，1108 s）→ 2 条 P2 修复 → r2（0 P0/P1，5 P2，986 s）；剩余 4 条登记 B-35..B-38。

## 回滚

- 代码：`git revert 6da5305 436d7c1`（及复审修复提交）。
- 部署：gh-pages revert 本批部署提交，或对 `29112d4` 重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-acceptance.json`（四轨汇总）
- `evidence/site-ui-acceptance-2026-12-15.json`、`plans/证据/site-v2-2026-12-15-perf/`
- `evidence/button-matrix-2026-12-15.json`
- `evidence/live-e2e-2026-12-16.json`、`evidence/site-http-2026-12-16.json`
- `evidence/code-review-site-2026-12-16-perf-r{1,2}.md`
- `reports/change-report-2026-12-16.html`
