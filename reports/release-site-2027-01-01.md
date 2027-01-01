# 站点处刑复审收口 site-2027-01-01（D-01…D-12 处置 + r5→r9 复审链）

基线：`master@8d04279`（site-2026-12-31 发布后）。代码：`3b00e3f` → `e5f768c` → `30b35a7` → `33d1f3a` → `54f5e70`。
部署：gh-pages `13e6ad5`（导出 `54f5e70`）。

## 变更（按处刑复审发现逐项）

- **D-01 关键词锚点**：keywords 25 行恢复为真实目标查询词；`check-seo-freshness` 变为 per-locale 渲染文本断言（zh token ↔ zh 页可见文本，en 词 ↔ /en/ 页；去 script/style/tag/head；PAGES 容错解析 + 计数断言；红 fixture exit 1）；未覆盖文案的行显式 `gap: true`（**18 anchored / 7 gap**，`MIN_ANCHORED=12` 下限）；文案补锚点 8+4 处（过盾链路、获取 cf_clearance、无头浏览器、benchmarks 耗时、docs 自建求解器、security 安全测试/scope、changelog 更新日志 等）。
- **D-02 3D**：scope-cut 记账（计划书 §14）；兑现：3D 场景色板对齐「信号仪表」（teal→#F7BE49、violet→#2FC5E2、blue→#64A0FF、amber→#FE9652）。
- **D-03/D-04 图表**：latency 系列去掉 0.55s 自动放行行、按最慢值线性归一（19.56→1.0、18.43→0.94、6→0.31）；scale 改 log10 + 除零守卫；tab note 说明比例；tab 标签缩短（求解延迟 / 工程规模（对数））。
- **D-06 注释泄漏**：invert 措辞改写 → `.invert` 规则消失（CSS 8,247→8,082）。
- **D-08 lazy 预算**：`maxLazyChunkGzipBytes 48000`（motion chunk 39,520）。
- **D-09**：`check-acceptance` PROD_PATHS + `site/seo`。
- **D-10**：onKeyDown clamp + 修饰键守卫、TabsBoundary componentDidCatch、import 一次 800ms 重试 + timer 清理、related.spec 精确目标集（10 页白名单）。
- **D-11/D-12**：标签措辞 / evidence 数字统一。
- **B-13 逐图目检**：132/132（3 并行只读子代理 + 主控复核）→ `evidence/site-ui-acceptance-2026-12-31.json`；据此修：EN tab 1024 折行（标签缩短）、CJK 孤字（text-wrap: balance）、ui-shots fullPage 冻结 .reveal（320 整页空白证据瑕疵）。
- **B-14**：live-e2e 增线上 BenchTabs 点击（visible/count 2/switched/aria）+ related 3 链；`innerText` 归一比较。
- **额外**：site.spec wall-arms tier 读竞态修（hydration wait + 元素守卫）；bench-tabs.spec 期望值改由 `data/benchmarks` 派生；fallback 改 server slot（BarChart 不进 client chunk：all-chunk 472,757→472,836 含文案）。
- **复审链**：r1 PASS → r2 PASS → r3 FAIL → r4 PASS → r5 FAIL → r6 FAIL → r7 FAIL → r8 FAIL → **r9 PASS**（0 P0/P1，6 P2 登记不改，见计划书 §14.1）。

## 验证（最终树 54f5e70，2027-01-01 本地实跑）

- lint/typecheck、content 24/24、tokens 42/0、contrast、seo（25 行 / 18 anchored / 7 gap / floor 12）——全绿。
- build：12 indexable / 2 noindex / 404；CSP 17 html / 18 hash；bundle 144,242/155,000 · three 243,420/266,240 · **lazy 39,520/48,000** · css 8,082/12,000 · fonts 71,580/90,000。
- verify:site axe 0；Playwright **69/69**（含数据驱动权重断言、chunk-failure 重试验证、无 JS fallback）；matrix 6/0；basepath 14 页 30 链 0 失败。
- ui-shots 132 张 failures=0（reveal 冻结后重拍，320 整页完整）；逐图目检 132/132。
- LHCI 桌面 100·99（TBT 10–100ms）、移动 96·97（LCP 1.2–1.3s、CLS 0）。
- 线上（13e6ad5）：live-e2e 14 路由 / 39 视口 / axe 0 / failures=0（含 BenchTabs 点击 + related）；HTTP 矩阵 24/24。
- `check-acceptance OK`。

## 回滚

- 代码：`git revert 54f5e70 33d1f3a 30b35a7 e5f768c 3b00e3f`（回到 8d04279 / site-2026-12-31）。
- 部署：gh-pages revert `13e6ad5` → 回 `b2bc823`（导出 cf67cd3）；或对 8d04279 重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-acceptance.json`（code_sha 54f5e70 / deploy 13e6ad5）
- `evidence/code-review-site-2026-12-31-r{5..9}.md`
- `evidence/site-ui-acceptance-2026-12-31.json`（132/132 逐图）
- `evidence/live-e2e-2027-01-01.json`、`evidence/site-http-2027-01-01.json`
- `evidence/button-matrix-2027-01-01.json`、`evidence/site-loadtest-2026-12-31.json`
- `plans/证据/site-v2-2026-12-31/`（132 张）
