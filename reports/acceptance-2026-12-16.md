# 四类验收与站点收口报告（2026-12-16/17）

> 验收对象：`master` @ `338677a`（v6.8.2 收口批次）；UI/realcalls/E2E 三轨证据采集于 `7852791`（其后到 `338677a` 只改了 `.github/workflows/ci.yml`），站点部署 gh-pages `f633f37`（导出 `016b6de`）。
> 证据：`evidence/acceptance.json`（四轨）、`evidence/site-acceptance.json`（站点）、`evidence/code-review*.md`（分域复审）、`evidence/live-e2e-2026-12-16.json`、`evidence/site-http-2026-12-16.json`。

## 1. 主验收四轨（evidence/acceptance.json，overall=passed）

| 轨道 | 结果 | 证据 |
|---|---|---|
| UI 截图 | 70/70，axe 0，17 截图（9 状态） | `evidence/ui-acceptance.json` |
| 真实调用 | 46/46 | `evidence/realcalls.json` |
| 真进程 E2E | 40/40（21.5s） | `evidence/e2e-local.json` |
| 独立代码复审 | 聚合 PASS：7 域实审 PASS，5 域空 diff SKIP | `evidence/code-review.md` |

执行命令：

- `.venv/Scripts/python.exe run.py accept --review-base v6.8.1 --skip-research-doctor`（verify 段 → UI → realcalls → e2e 全部通过；复审段因网关长尾改为同参数 `scripts/review_diff.py` 分域重跑后由 `scripts/acceptance_report.py` 汇总，输入即上表四份证据）
- verify 实测：pytest **1440 项**（1432 passed / 8 skipped，170s）；solver 覆盖率 **91.04%**，captchas 29.16%，69 模块门禁全过；validate-docs 13 处一致；openapi 14 操作；findings 54；gates.selftest 26；golden 13 端点；doctor WARN（cfsolve 未配置，环境提示）。

## 2. 分域复审（base v6.8.1，HEAD 338677a）

| 领域 | 结论 | 说明 |
|---|---|---|
| service | PASS | 61,267 B；5 条 P2（`pre_actions[].timeout` 非有限数、falsy 非字符串 type、`_assert_sub_url` falsy 非字符串、URL 校验三处重复、补测建议） |
| runtime-go | PASS | 首轮 FAIL：`ci.yml` cfsolve-windows `persist-credentials` 默认 true + 无 `permissions` + cargo 构建执行 fork `build.rs`（P1）→ `338677a` 修复（`persist-credentials: false`、`permissions: contents: read`、`.cargo/config` 一并移除并断言）→ 重审 PASS |
| site-app | PASS | 首轮低算力误报 favicon 双前缀（导出 HTML 实为单前缀 `/CF-Bypass-Research/favicon.svg`）→ 带已核验事实重审 PASS；4 条 P2 |
| site-tooling | PASS | 96 KB 单次调用在网关 30 分钟请求超时内未返回；拆 5 段独立复审（a1..a4 + b）全 PASS 合并；原始分段报告在 `evidence/code-review-site-tooling-*.md` |
| scripts | PASS | 40 KB |
| tests-a | PASS | |
| tests-b | PASS | 覆盖生产改动归属见 `run.py` 域上下文说明 |
| ui / core-detect / core-mcp / core-runtime / tests-core | SKIP | 本轮这些路径无 diff |

未修复的 P2 属优化项（补测、边界输入加固、脚本健壮性），不影响本次发布行为；分域复审的 P2 逐条见 `evidence/code-review-*.md` 各域报告，站点复审 P2 已登记 `.agent/memory/known-issues.md`。

## 3. 站点验收（evidence/site-acceptance.json，overall=passed）

- 本地无前缀导出（`SITE_ALLOW_PLACEHOLDER=1`）：build + CSP 17 HTML / 18 hash；bundle max 144,139 / 155,000 B，three 243,420 / 266,240 B，css 7,590 / 12,000 B，fonts 71,580 / 90,000 B；content 23/23；tokens/contrast/SEO 通过；verify:site axe 0；basepath 14 页 27 链 0 失败；matrix 6 控件 0 失败；E2E 55/55。
- 线上（gh-pages `f633f37`）：`test:live` 14 路由 / 39 视口 / failures=0；HTTP 矩阵 24/24（单值 Cache-Control、404 语言链接目标）；压测 6000 请求 0 错误（前一导出实测）。
- 站点独立复审：r1/r2 PASS 覆盖 be42a96 批次；r4 FAIL（gen-csp 双 Cache-Control P1）→修；r5 FAIL（live-e2e 复用已中止 AbortSignal P1）→修；r6 PASS（0 P0/P1，5 P2，be42a96..183af92）；r7 PASS（0 P0/P1，4 P2，覆盖 016b6de 计数同步）。
- 计数同步：全量 pytest 最终 1440 项（测试补强后未重跑导致 facts 停在 1437）→ `016b6de` 同步 `docs/facts.json`、`site/data/benchmarks.ts`、`site/content/site.ts`、README/CHANGELOG/test_ledger 后重新部署 `f633f37`。

## 4. CI

- `ci` 49803074498 success、`site-ci` 49803074414 success（`7852791`）；`338677a` 的 ci 运行见 GitHub Actions 记录。

## 5. 已知限制

- P-06：GitHub Pages 响应头缓存策略不可控（HTML max-age=600，`_headers` 无效），待 D-1 迁 CF Pages 授权。
- 站点复审遗留 P2：live-e2e 末次重试后多余 sleep、favicon/404 探测无超时、gen-llms 无单测且 `SITE_URL` 可回退 localhost、check-out 不查 llms localhost、cache-headers 测试依赖 cwd、6.8.2 changelog 日期与实测日期差。
- 分域复审遗留 P2 见 `evidence/code-review-*.md` 各报告。
- 外部阻塞未变：CF Pages 凭证（D-1）、Search Console（D-2）、英文母语审校（D-3）、R-3 stage2 真机快照、历史明文 key 改写需单独授权。
