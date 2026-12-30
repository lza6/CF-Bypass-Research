# verified-scope

时间：2026-12-11。均为本次实际执行。

- `pytest tests/`（系统 Python 3.14）：1303 passed / 9 skipped / 0 failed（145s）；coverage solver 90.44%、captchas 29.17%，69 模块门禁全过。
- `run.py verify --skip-research-doctor`：15 步全绿（ruff E/F、go vet -race 58、findings 54、e2e 40/40、smoke、卫生）。
- `run.py accept --skip-research-doctor --skip-review`：verify ✅ / ui 70/70（axe 0、17 截图）/ realcalls 46/46 / e2e 40/40；acceptance.json=partial（review 轨单独跑）。
- 站点：lint/typecheck/build（根域+GitHub Pages 子路径）/CSP 17 文件/E2E 39/39/LHCI 桌面 100×2、移动 98-99/verify:site 14 路由 axe 0。
- 复审（claude -p，--base 发版 diff）：site app/pages/components + service/tests-core/tests-b/runtime = PASS；scripts/site-tests/core-runtime 循环中（报告路径 evidence/code-review-*.md）。
- 未验证：真机 iOS/Android（无设备）；Cloudflare Pages 生产部署（无凭证）；camoufox 真浏览器过盾（本机未装，属研究台）。

时间：2026-12-12（第二轮）。
- 站点：lint/typecheck/build ✓；CSP 18 hash；content 12-12；tokens/contrast/seo ✓；verify:site 14 路由 axe 0；Playwright 46/46（含 controls.spec 5 按钮矩阵）；LHCI 桌面 100/98、移动 95/97（LCP 1.2s、CLS 0）；ui-shots 28 张 failures=0。
- 后端：标准环境 pytest 1320 passed / 3 failed（test_research 既存环境，HEAD worktree 同红）/ 8 skipped（1331 collected = facts）；Go 58 Test -race 全绿；validate-docs 13 处一致；golden 因 retryable 字段更新（docs/API.md 已同源说明）。
- 部署：gh-pages 1237e37（自 133d22a，SHA 无 -dirty）；线上 9 路由 200、how 5 词、docs cf_clearance、FAQ 8 条、sitemap lastmod 2026-12-12、benchmarks 1331、404 正确、320px 零溢出。CI：ci(dac232e) success、site-ci success。
- v6.7.2（2026-12-12，本机+线上实跑）：acceptance=passed（UI 70/realcalls 46/E2E 40/review PASS，证据 git_sha=51a2f33）；CI ci@ac4693c、site-ci@95ca6ad 双绿；gh-pages deploy 5e080ef；Turnstile 码映射以官方 error-codes 表为准（300*=Retry Yes、110200=Retry No）；research-doctor 因上游示例二进制缺失跳过（只影响 stage2 断言）。

时间：2026-12-13（晚，子路径批次）。- 站点：lint/typecheck/build/verify:site(axe0)/content 12/tokens/contrast/seo/bundle(initial 203,103)/Playwright 50-50/test:basepath(25 内链 0 裸路径, 404 页断言) 全绿；部署 d56782c -> e0b6429；线上 test:live failures=0（14 路由 axe0、39 视口、6 导航点击 200、favicon 200），线上实测 H1 44px-700、禁 JS 3 卡 opacity1、320 静态标签 0。

时间：2026-12-14（v6.8.2）。- pytest 1388 passed / 8 skipped（1396 项）、solver/ 91.04%（69 模块门禁全过）；ui 70/70、realcalls 46/46、e2e 40/40；graft 真机 real_page 6.6s / verify 5.4s 双 PASS；站点线上 test:live failures=0（14 路由 axe 0 / 39 视口 / 语言切换真实点击 / favicon 200）、matrix 6/6、basepath 14 页 27 链、Playwright 52/52、content 22/22、test:load 6000/0；CI ci+site-ci@7b0ab70 双绿；gh-pages 9944895（导出 7dad27e）。

时间：2026-12-15（r4 P2 收口批次，code_sha 7d36ba2 / deploy gh-pages 7a8f835）。- 站点工具：lint / typecheck / `node --check` / eslint 全绿；门禁反向自测 4 条（错部署红、facts 漂移红、不存在部署红、40 位 vs 短 SHA 绿）；benchmarks 取值四种排版实测（多行 1397 / 单行重组 4242 / 单行数组 1397 / value 写在 id 前 → 判找不到）；`deploy-gh-pages.ps1` PowerShell AST PARSE OK。线上 `test:live` 14 路由 / 39 视口 / failures=0，移动菜单点击 `/how-it-works/` 200 且落地（menuIsOtherRoute=true）；复审 r5 PASS（4 P2）→ r6 FAIL（2 P1 + 2 P2）→ r7 PASS（3 P2），按 3 轮上限收口。

时间：2026-12-15/16（公开站性能批次 + UI 收口）。- 首访按路由 160,197 → 144,123 B（−10.0%）；motion 依赖移除；3D 墙 load+1.5 s + 7.5 s 上限（慢网探针 8.47 s 挂载，CLS 0）。E2E 55/55（wall 挂载时刻改页内记录）；axe 14 路由 × 4 模式 0 违规（51 s）；basepath 14 页 / 27 链 / 0 失败；matrix 6/0；load 6000 请求 / 1731.6 rps / 0 错误；LHCI 桌面 100×4（LCP 320·287 ms、TBT 0）、移动 100·99（LCP 1242·1202 ms）；UI 132 张 failures=0。404 页补整站外壳、语言切换不再造 `/en/_not-found/`。复审 r1 PASS（0 P0/P1，5 P2；1108 s）→ 2 条 P2 落地后 r2 复跑。
时间：2026-12-16（v6.8.2 收口第二段，code_sha 016b6de / deploy gh-pages f633f37）。- 全量 pytest 1440 项（1432 passed + 8 skipped），solver 覆盖 91.04%，captchas 29.16%，69 模块门禁全过；validate-docs 13 处一致。站点无前缀导出（SITE_ALLOW_PLACEHOLDER=1）：build/CSP 17 HTML·18 hash、bundle max 144,139 / three 243,420 / css 7,590 / fonts 71,580、content 23/23、tokens/contrast/SEO、verify:site axe 0、E2E 55/55、matrix 6/0、basepath 14 页 27 链 0 失败。线上：live-e2e 14 路由 / 39 视口 / failures=0；HTTP 矩阵 24/24。复审 r6 PASS（0 P0/P1，5 P2）、r7 PASS（0 P0/P1，4 P2）。`ACCEPTANCE_REQUIRE_MAST=1 node site/scripts/check-acceptance.mjs` → OK（016b6de / f633f37）。

时间：2026-12-17（终局审计批次，code_sha 016b6de 未变 / site 绑定 f633f37 保持）。- validate-docs 13 处一致、validate-openapi 14 操作、validate-findings 54 条、hygiene 1054 文件干净（复跑）；ci.yml 6 处 checkout persist-credentials:false（ci 5 + site-ci 1）；rotate_logs.ps1 PS 5.1 parse_errors=0（BOM）；ci 49898868225 @ 810a2c7 六 job 全 success、49907971888 @ 05a84f5 六 job 全 success。全量 pytest/accept/站点 build 未重跑：e17cd5c/810a2c7/0fafa8d 不触及 solver/测试/site；05a84f5 改 docs/openapi.json、docs/API.md、tests 与 captchas 实验脚本守卫，不触及 solver 运行时与 site 生产路径。第二轮复核（wf_bdc53e6b-15c）reviewer 5 条已修：evidence 范围/回滚/限制、openapi /detect 504、SolveRequest 描述、API.md attempts、兼容层 security。

时间：2026-12-17（v6.9.1 收口 + 收口后挂机批）。- 四类验收 @ `fefe7bd`：UI 70/70、真实调用 46/46、E2E 40/40、12 域复审聚合 PASS（10 实审/2 SKIP），`evidence/acceptance.json` overall=passed。- `run.py verify --skip-research-doctor` @ `c981aa8`：pytest 1466（1457 passed/9 skipped，172.56s）、solver 91.07%、69 模块、validate-docs 13、openapi 14、gates 26/26、findings 54、hygiene 1211 文件。- 快速启动实跑：`run.ps1 help` 0.42s exit 0；`.\run.bat help` exit 0；`run.ps1 smoke --port 8907` 11.13s exit 0（/health ready、/detect example.com direct、SSRF 400）；8899 端口被无关项目占用曾致两跑超时，非仓库缺陷。- 回滚实测：临时 worktree `git revert --no-commit v6.9.0..v6.9.1` 无冲突且暂存树 == v6.9.0。- ci.yml action 钉 SHA 后 YAML 复验 5 job/12 uses 全 40 位 SHA；新 SHA 的 CI 结果见最终报告。- 被 checkout 的文档子代理报 12 处不一致，已修（见 backlog 第七轮 DOC-1..12）。

时间：2026-12-29（v6.10.0 发版：code_sha 2032e87 / deploy gh-pages abe0e0e / tag v6.10.0）。- 四类验收：UI 70/70（17 张，axe 0）、真实调用 46/46、E2E 40/40、12 域复审聚合 PASS（6 实审 / 6 SKIP，0 P0/P1/P2），`evidence/acceptance.json` overall=passed。- `run.py verify --skip-research-doctor` @ de71203：pytest 1503（1495 passed/8 skipped）、solver 91.14%、70 模块门禁、validate-docs 13 处、openapi 15 操作、gates 26/26、findings 54、e2e 40/40、smoke、hygiene、service-report。- 站点：本地门禁全绿（content 24/24、CSP 17 HTML/18 hash、bundle 144,182/155,000 B、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14/29、ui-shots 132）；线上 live 14 路由/39 视口/axe 0/failures=0、HTTP 矩阵 24/24；站点复审 r10 PASS（0 P0/P1/P2）；`ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance` OK。- CI：`ci` 52370211921 @3b3fb26、`ci` 52375833360 @2fc8372、`site-ci` 52375833372 @2fc8372 全 success。


时间：2026-12-30（v6.10.1 发版：code_sha 964911a / deploy gh-pages 50ef8c5 / tag v6.10.1）。- 四类验收：UI 70/70（17 张，axe 0）、真实调用 46/46、E2E 40/40、12 域复审聚合 PASS（6 实审 / 6 SKIP，0 P0/P1），`evidence/acceptance.json` overall=passed。- verify：pytest 1510（1502+8）、solver 覆盖率 91.48%（70 模块门禁全过）、validate-docs 13 处一致、openapi 15 操作、gates 26/26、Go vet+test 60、findings 54、e2e 40/40、smoke。- 站点：content 24/24、Playwright 55/55、matrix 6/0、basepath 14/29、ui-shots 132、verify:site axe 0；线上 live-e2e 14 路由/39 视口/axe 0、HTTP 矩阵 24/24；r12 PASS；site-acceptance 重签（code_sha 964911a / gh-pages 50ef8c5）。- 真机 A/B：`evidence/bp21-tls-fingerprint-ab.json`（used 8/12，ledger 77/100，失败 5/5 触停；trigger_observed=false）。


时间：2026-12-30（v6.10.2 补丁发版：code_sha a81b7d8 / deploy gh-pages 85e1f02 / tag v6.10.2）。- accept #5：UI 70/70、真实调用 46/46、E2E 40/40、复审聚合 PASS（3 实审 / 9 SKIP，0 P0/P1）；verify exit 0（pytest 1502+8/1510、solver 91.48%、validate-docs 13、openapi 15、gates 26/26、Go 60、findings 54、e2e 40/40、smoke）。- `scripts/e2e_flare_v1.py` 18/18（真进程 /v1）。- 站点：content 24/24、CSP 17/18、bundle 144,249/155,000 B、verify:site axe 0、Playwright 55/55、matrix 6/0、ui-shots 132、basepath 14/29；live-e2e 14 路由/39 视口/axe 0、HTTP 24/24；r14 PASS；site-acceptance 重签。

时间：2026-12-30（终局计划文档审计与清理，`7f9901f`/`f969877`）。- 归档/删除：`计划书/v6.10.0发布摘要与发布计划.md` → `plans/archive/plans-20261230/`（sha256 `7a4ba132…559e` 全等，22959 B，mtime 保留）；§14 补时点注记后删除；4 处引用改指归档路径。- 门禁：validate-docs 13 处一致、check-acceptance OK、verify @ f969877 exit 0（pytest 1502+8/1510、solver 91.50%、openapi 15、gates 26/26、findings 54、e2e 40/40、Go ok、hygiene 1552 文件）。
