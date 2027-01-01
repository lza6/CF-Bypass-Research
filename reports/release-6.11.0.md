# v6.11.0 — 公开站「信号仪表」改版（Vibe UI/UX P1–P6 + 处刑复审收口）

发布日期：2027-01-01

基线：v6.10.2 后 `2683b3f`（100x finish）。Vibe P1–P6 代码 `a0dd771` → `716800f` → `fc0d307` → `cf67cd3`（收口 `8d04279`）；处刑复审收口 `3b00e3f` → `e5f768c` → `30b35a7` → `33d1f3a` → `54f5e70`（收口 `bb77aac`）；v6.11.0 版本锚点 `59a6482`；v6.11.0 站点轮验收 `db9d84e`。指南：`计划书/VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md`。

## 新增

- 「信号仪表 Signal Instrument」视觉方向：暗/亮双主题 13 色 OKLCH token 换血（primary teal→amber、secondary violet→cyan、warning 黄→橙，中性层冷石墨），圆角 16/12/8 → 14/10/6；WebGL 场景（ChallengeWall / Pipeline）色板对齐新色（#F7BE49 / #2FC5E2 / #64A0FF / #FE9652）。
- 基准页交互式分图 `BenchTabs` + `BenchTabsShell`（`motion@15.1.0`，唯一新增直接依赖）：ARIA tabs + roving tabindex（←→/Home/End，修饰键不拦截）、useIsPresent 退出面板 aria-hidden + 绝对定位（防布局跳动）、AnimatePresence exit、whileTap、useReducedMotion；懒加载——SSR/无 JS 走 server slot 渲染静态 BarChart（不进 client chunk），motion chunk ≈39.5KB 不进首访 JS 预算，动态 import 失败 800ms 重试 + error boundary 回退。
- `Related` 内链组件：how-it-works / benchmarks / docs / security / changelog 5 子页 ×3 链（zh/en），触达 ≥44px。

## 变更

- 基准图刻度：求解延迟条按最慢值线性归一（耗时 ÷ 最慢值，条越短越快，tab note 注明）、route.auto 行移出该系列；工程规模条 log10 刻度 + 除零守卫。
- SEO/IA：`site/seo/keywords.json` 18 → 25 行（lastReviewed 2027-01-01）；`check-seo-freshness.mjs` 增渲染页内容锚点门禁（per-locale 对 `out/**/index.html` `<body>` 可见文本断言 en 词边界 + zh token；未覆盖行 `gap:true` 计数；anchored floor 12）；`site/app/sitemap.ts` alternates 增 x-default（`check-out.mjs` 增 hreflang 断言）。
- 门禁：`check-bundle.mjs` 增 `maxLazyChunkGzipBytes` 48,000；`check-acceptance.mjs` PROD_PATHS 增 `site/seo`。
- 文档：site.ts 文案锚点补齐（playwright 等）；计划书 §14 / §14.1 记账（D-01…D-12 / B-13…B-18）。

## 修复（处刑复审收口 r5–r9）

- r5 P1：`check-seo-freshness` 内容锚点假门禁（全仓 TSX 语料、子串匹配、zh 任一 token 命中即过）→ 改渲染页可见文本断言。
- r6 P1：锚点门禁仍对 TSX 源码 + 共享 meta 断言 → 改 `out/**/index.html` `<body>` 可见文本（去 script/style/tag/head）。
- r7 P1：门禁只读 zh 页、从不开 `/en/` 页；gap 标记过滥使门禁形同虚设 → per-locale 双页检查 + anchored floor 12。
- r8 P1：ratio 刻度（fastest÷value）把真求解器条压成 ~3% 桩 → latency 改按最慢值线性归一。
- P2 系列：onKeyDown clamp 与修饰键守卫、TabsBoundary componentDidCatch、related.spec 精确目标集、3D 场景 tier 等待竞态、ui-shots 冻结 reveal、PAGES 容错解析、live-e2e innerText 归一、chunk 失败重试断言、除零守卫等。

## 测试

- 新增 `site/tests/e2e/bench-tabs.spec.ts`（4 用例）与 `site/tests/e2e/related.spec.ts`（10 用例），Playwright 55 → 69。
- 站点独立复审（claude -p，`review_diff.py --paths site`）：r1 PASS → r2 PASS → r3 FAIL（2 P1 修）→ r4 PASS → r5 FAIL → r6 FAIL → r7 FAIL → r8 FAIL → r9 PASS（0 P0/P1，6 P2 登记）；v6.11.0 锚点 diff r10 PASS（0 P0/P1，2 P2 登记）。

## 验收

- 最终树 `59a6482`：validate-docs 13 处一致（version 6.11.0）；站点本地门禁 content 24/24、build 12 indexable / 2 noindex / 404、CSP 17 html / 18 hash、bundle max route 144,242/155,000 · three 243,420/266,240 · lazy 39,520/48,000 · css 8,082/12,000 · fonts 71,580/90,000、seo anchor 18 anchored / 7 gap（floor 12）、verify:site 14 路由 axe 0、Playwright 69/69、matrix 6 控件 0 失败、basepath 14 页 30 链 0 失败、ui-shots 132 张 0 失败、LHCI 桌面 93·98（≥0.9 断言过；TBT 310/140ms，机器负载）· 移动 93·98、`npm run lint` 0 错、`tsc --noEmit` 0。
- 线上：部署 gh-pages `c47cdd8`（`deploy: static export 59a6482`，Pages build success）→ live-e2e 14 路由 / 39 视口 / axe 0 / failures=0；HTTP 矩阵 24/24；`/changelog/` 与 `/en/changelog/` 含 6.11.0。
- 验收重签：`evidence/site-acceptance.json`（code_sha=export=`59a6482`，gh_pages=`c47cdd8`，review r10）；`ACCEPTANCE_REQUIRE_MASTER=1 node site/scripts/check-acceptance.mjs` OK（CI site-ci 实跑）。
- 服务端：本轮无 Python 代码改动；最近一次四类验收仍为 v6.10.2（accept #5，`evidence/acceptance.json`）。
- CI：`ci` 53094717355 @ `db9d84e` success；`site-ci` 53094717442 @ `db9d84e` success；`ci` 53097766283 @ `79aec76` success；`site-ci` 53097783054（tag `v6.11.0` @ `79aec76`，`ACCEPTANCE_REQUIRE_MASTER=1`）success。
- Release：https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.11.0

## 回滚

- 代码：`git revert db9d84e 59a6482`；Vibe 整轮可 `git revert cf67cd3 fc0d307 716800f a0dd771`。
- 站点：gh-pages revert `c47cdd8`（回到 `13e6ad5` / 导出 `54f5e70`），或对 `54f5e70` 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据/接口/容器镜像变更（Dockerfile 注释与 docker-compose image tag 仅版本号 6.10.2 → 6.11.0）。
