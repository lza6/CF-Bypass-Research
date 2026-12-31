# 站点 Vibe UI/UX 升级 site-2026-12-31（信号仪表视觉 + BenchTabs + Related + SEO 复核）

基线：`master@2683b3f`（v6.10.2 后）。指南：`计划书/VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md`（v2.0）。
代码提交：`a0dd771`（P1–P5 主体）→ `716800f`（复审 r1 P2）→ `fc0d307`（复审 r2 P2）→ `cf67cd3`（复审 r3 P1/P2）。
部署：gh-pages `b2bc823`（导出 `cf67cd3`，2027-01-01 00:5x 部署；批次命名 2026-12-31）。

## 变更

- **P2 视觉（「信号仪表 Signal Instrument」方向）**：暗/亮双主题 OKLCH 13 色 token 换血——primary teal→amber、secondary violet→cyan、warning 黄→橙、info 蓝紫，中性层冷石墨；圆角语言 16/12/8 → 14/10/6。对比度（暗 11.83/11.17、亮 5.05/5.42）过 gate。
- **P3/P4 动效（framer-motion 仅新组件）**：+`motion@15.1.0`（传递 framer-motion@15.1.0，`motion` 为唯一直接依赖）；`BenchTabs`（ARIA tabs、roving tabindex、←→/Home/End、useIsPresent 退出面板 aria-hidden、AnimatePresence exit、whileTap、useReducedMotion、weight 语义：延迟条越快越长）；`BenchTabsShell` 懒加载（SSR/无 JS = 静态 BarChart 回退，`useEffect` 内动态 import + catch 日志，TabsBoundary 渲染降级；motion chunk ~36KB 不进首访 script 集）；e2e `bench-tabs.spec.ts` 4 用例。
- **P1 SEO/IA**：`keywords.json` 18 → 25 行（lastReviewed 2026-12-31，补 /security/、/changelog/ 与 5 个 long-tail）；`Related` 组件 5 子页各 3 链（15 条）；sitemap alternates +x-default（check-out 增每条 hreflang 断言）；`related.spec.ts` 10 用例（zh/en 各 5 页：3 链接、语言不串、200）。
- **复审（claude -p，review_diff.py --paths site --base 2683b3f）**：r1 PASS（8 P2）→ `716800f` 修 7（tab 空守卫/clamp、click 聚焦、valueMax 一致、标签极性、chunk catch、注释、framer-motion 直依赖收敛）；r2 PASS（5 P2）→ `fc0d307` 修 5（bar 入场动画、同步 AnimatePresence、tabpanel tabIndex、error boundary、items 单源）；r3 **FAIL**（2 P1：延迟条极性与「越低越好」冲突 / no-JS 用例缺 baseURL；3 P2）→ `cf67cd3` 全修（weight 反转、test.use 标准 fixture、chunk 发现用 `bench-tabs__bars` 特征、退出面板 aria-hidden、Related e2e、sitemap 门禁）；r4 **PASS**（0 P0/P1，5 P2 登记不改）。
- **回退记录**：`robots.ts` disallow 加 basePath 前缀被 check-out 断言拒绝（且 GH Pages 项目页 robots.txt 不在 origin 根）→ 回退。

## 验证（最终树 cf67cd3，本地实际执行）

- lint / typecheck、content 24/24、tokens 42 文件 0 硬编码、contrast、SEO 25 行——全绿。
- build（NODE_ENV=production + SITE_ALLOW_PLACEHOLDER=1）：12 indexable / 2 noindex / 404；CSP 17 html / 18 hash。
- bundle：max route 144,247 / 155,000 B；three 243,420 / 266,240；css 8,247 / 12,000；fonts 71,580 / 90,000；all-chunk 473,048（含 motion 懒加载 chunk，仅 trend）。
- verify:site 14 路由 axe 0；reduced-motion static 0 canvas；webgl-disabled static。
- Playwright **69/69**（55 既有 + 4 bench-tabs + 10 related；期间见过 1 skipped：既有 `tier !== "full"` 环境条件跳过）。
- matrix 6 控件 0 失败；basepath 14 页 30 链接 0 失败。
- LHCI 桌面 100/100/100/100 × 2 页（TBT 0–10ms、LCP 0.3–0.4s、CLS 0；负载高峰时 TBT 抖动 236–430ms 重跑通过——机器负载噪声，实测 3 次）；移动 / 95（LCP 1.2s、TBT 240ms）· /en/ 99（LCP 1.2s、TBT 90ms），CLS 0。
- ui-shots 132 张 failures=0（`plans/证据/site-v2-2026-12-31/`）；压测 6000 请求 / 32 并发：0 错误、1,661 rps、p95 30.04ms、p99 36.73ms。
- 线上（gh-pages `b2bc823`）：live-e2e 14 路由 / 39 视口 / axe 0 / failures=0；HTTP 矩阵 24/24。
- 复审 r4 PASS（0 P0/P1，5 P2 登记）；`check-acceptance OK`。

## 回滚

- 代码：`git revert cf67cd3 fc0d307 716800f a0dd771`。
- 部署：gh-pages revert `b2bc823`；或对上一部署 `85e1f02`（导出 a81b7d8）重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-vibe-2026-12-31.json`、`evidence/site-acceptance.json`（code_sha cf67cd3）
- `evidence/code-review-site-2026-12-31.md`（r1）、`-r2.md`、`-r3.md`（FAIL）、`-r4.md`（PASS）
- `evidence/live-e2e-2026-12-31.json`、`evidence/site-http-2026-12-31.json`
- `evidence/button-matrix-2026-12-31.json`、`evidence/site-loadtest-2026-12-31.json`
- `plans/证据/site-v2-2026-12-31/`（132 张）、`plans/证据/live-e2e-2026-12-31/`
