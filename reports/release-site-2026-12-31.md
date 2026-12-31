# 站点 Vibe UI/UX 升级 site-2026-12-31（信号仪表视觉 + BenchTabs + Related + SEO 复核）

基线：`master@2683b3f`（v6.10.2 后）。指南：`计划书/VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md`（v2.0）。
代码提交：`a0dd771`（P1–P5 主体）、`716800f`（复审 r1 P2 修复）。
部署：gh-pages `__DEPLOY_SHA__`（导出 `716800f`）。

## 变更

- **P2 视觉（「信号仪表 Signal Instrument」方向）**：暗/亮双主题 OKLCH 13 色 token 换血——primary teal→amber、secondary violet→cyan、warning 黄→橙、信息蓝紫，中性层冷石墨；圆角语言 16/12/8 → 14/10/6。对比度（暗 11.83/11.17、亮 5.05/5.42）过 gate。
- **P3/P4 动效（framer-motion 仅新组件）**：新增 `motion@15.1.0`（传递 framer-motion@15.1.0）；`BenchTabs`（ARIA tabs、roving tabindex、←→/Home/End、AnimatePresence exit、whileTap、useReducedMotion、空守卫）；`BenchTabsShell` 懒加载（SSR/无 JS = 静态 BarChart 回退，`useEffect` 内动态 import，36.6KB motion chunk 不进首访 script 集）；`tests/e2e/bench-tabs.spec.ts` 3 用例。
- **P1 SEO/IA**：`keywords.json` 18 → 25 行（lastReviewed 2026-12-31，补 /security/、/changelog/ 与 5 个 long-tail）；`Related` 组件在 how/benchmarks/docs/security/changelog 五子页挂「相关页面」3 链（15 条）；sitemap alternates +x-default。
- **复审 r1**（claude -p，a0dd771）：PASS（0 P0/P1，8 P2）→ `716800f` 修 7 条（空守卫/clamp、click 走 select() 聚焦、scale tab valueMax、延迟 tab 标签极性、chunk import catch、globals.css 注释、package.json 去冗余 framer-motion 直依赖）；Related `<a>` 登记不改（与全站既有 `<a>+withBasePath` 约定一致）。

## 验证（最终树 716800f，2026-12-31 本地实际执行）

- lint / typecheck、content 24/24、tokens 42 文件 0 硬编码、contrast、SEO 25 行——全绿。
- build（NODE_ENV=production + SITE_ALLOW_PLACEHOLDER=1）：12 indexable / 2 noindex / 404；CSP 17 html / 18 hash。
- bundle：max route 144,247 / 155,000 B；three 243,420 / 266,240；css 8,050 / 12,000；fonts 71,580 / 90,000；all-chunk 472,839（含 motion 懒加载 chunk，仅 trend）。
- verify:site 14 路由 axe 0；reduced-motion static 0 canvas；webgl-disabled static。
- Playwright **58/58**（55 既有 + 3 bench-tabs）；matrix 6 控件 0 失败；basepath 14 页 30 链接 0 失败。
- LHCI 桌面 100/100/100/100 × 2 页（LCP 0.3–0.4s、TBT 20–40ms、CLS 0）；移动 98–99 / 100 / 100 / 100（LCP 1.2–1.3s、TBT 130–170ms、CLS 0）。
- ui-shots 132 张 failures=0（`plans/证据/site-v2-2026-12-31/`）；压测 6000 请求 / 32 并发：0 错误、1,661 rps、p95 30.04ms、p99 36.73ms。
- 线上（gh-pages `__DEPLOY_SHA__`）：live-e2e 14 路由 / 39 视口 / failures=0；HTTP 矩阵 __HTTP_MATRIX__。
- 复审 r2（claude -p，a0dd771..716800f 合并 diff）：__REVIEW_R2__。

## 回滚

- 代码：`git revert 716800f a0dd771`。
- 部署：gh-pages revert 本次部署提交，或对 `a81b7d8` 重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-vibe-2026-12-31.json`
- `evidence/site-acceptance.json`（四轨汇总，code_sha 716800f）
- `evidence/code-review-site-2026-12-31.md`（r1）、`evidence/code-review-site-2026-12-31-r2.md`（r2）
- `evidence/live-e2e-2026-12-31.json`、`evidence/site-http-2026-12-31.json`
- `evidence/button-matrix-2026-12-31.json`、`evidence/site-loadtest-2026-12-31.json`
- `plans/证据/site-v2-2026-12-31/`（132 张截图）
