# tested-scope

时间：2026-12-11（v6.7.0 批次）。命令与结果原文见 evidence/ 与 .agent/memory/verified-scope.md。

| 命令 | 结果 | 时间 |
|---|---|---|
| `C:/Python314/python.exe -m pytest tests/ -q` | 1304 passed / 9 skipped / 0 failed（157s，含新 janitor 测试） | 12-11 |
| `pytest --cov=solver --cov=captchas` + `check-coverage.mjs` | 69 模块全过；solver 90.44% / captchas 29.17%（Windows 口径） | 12-11 |
| `run.py verify --skip-research-doctor` | 15 步绿 | 12-11 |
| `run.py accept --skip-research-doctor --skip-review` | verify/ui(70)/realcalls(46)/e2e(40) 绿；review 轨独立 | 12-11 |
| site: lint/typecheck/build ×2 域 / CSP / test:e2e 39 / verify:site / LHCI 双档 | 全绿（桌面 100×4，移动 98-99） | 12-11 |
| `pytest tests/test_service.py -k janitor_loop` | 1 passed（2.18s） | 12-11 |

未测范围：真机 iOS/Android；camoufox 真浏览器过盾；CF Pages 生产；GitHub Pages 线上冒烟（部署后补）。

时间：2026-12-12（第二轮）。
| uv run --with-requirements requirements.txt --with-requirements requirements-dev.txt python -m pytest tests/ -q | 1320 passed / 3 failed（test_research 既存环境）/ 8 skipped，1331 collected | 12-12 |
| go test -count=1 -race ./...（gocfsolve） | ok 7.07s | 12-12 |
| site: npx playwright test | 46/46（含 controls 矩阵 5） | 12-12 |
| site: LHCI 双档 | 桌面 100/98、移动 95/97，LCP 0.4-1.3s，CLS 0 | 12-12 |
| run.py smoke | 通过：/health ready（browser=None）· /detect example.com→direct · SSRF 守卫 400；exit 0 | 12-12 |
| pytest tests/ -q（v6.7.2） | 1348 passed / 9 skipped（1357 collected） | 12-12 |
| run.py verify --skip-research-doctor | 15 步全绿；coverage 91%（captchas 29.16/≤28 门禁） | 12-12 |
| run.py ui / realcalls / e2e（51a2f33） | 70/70 · 46/46 · 40/40（真浏览器） | 12-12 |
| 线上 gh-pages 95ca6ad | 7 路由 200；changelog 6.7.2；benchmarks 1357 | 12-12 |
| pytest tests/ -q（v6.7.3 修复后） | 1349 passed / 8 skipped；连续 2/2 全绿（修复前全量 10 次 6 次假红） | 12-13 |
| run.py verify --skip-research-doctor（6.7.3） | exit 0；pytest 1349·Go vet+race·findings·E2E·smoke·hygiene；doctor SKIP 打印真实探测路径 | 12-13 |
| 站点全链（6.7.3） | build/CSP 18 hash/content 12-12/tokens 38 文件/contrast/seo 18 行/bundle 240,920·243,420·7,564/verify:out(带 env)/verify:site axe 0/Playwright 46-46/LHCI 桌面 100×4·移动 100×4 | 12-13 |
| run.py ui / realcalls / e2e（4de2467+工作树） | 70/70 · 46/46 · 40/40 | 12-13 |
| loadtest hot/cold/share（6.7.3） | hot 4,872.4 QPS / p99 3.51ms / 0 错；cold 32 请求 0 拒绝；share 4 进程仅 3 次真求解 | 12-13 |

| 站点子路径批次（12-13 晚） | Playwright 50/50；test:basepath 4 页 25 内链 0 裸路径；test:live 线上 failures=0（14 路由/39 视口/6 导航点击）；bundle 203,103 B | 12-13 |
| run.py review --review-base v6.8.1（12 域，6.8.2） | 聚合 PASS；域拆分后单域失败不中断（用例 test_cmd_review_failed_domain_keeps_going_and_fails_aggregate） | 12-14 |
| pytest 全量（6.8.2） | 1388 passed / 8 skipped（1396 项，163.95s）；solver/ 91.04%，69 模块门禁全过 | 12-14 |
| 站点全链（6.8.2） | Playwright 52/52、content 22/22、test:basepath 14 页 27 链、线上 test:live failures=0、matrix 6/6、test:load 6000/0 | 12-14 |
| 主验收四轨（2026-12-16/17，338677a） | UI 70/70 · realcalls 46/46 · E2E 40/40 · 复审聚合 PASS（7 实审/5 SKIP）；pytest 1440（1432+8 skip）· solver 91.04% | 12-16 |
| 站点最终导出/review（2026-12-16/17） | 016b6de → gh-pages f633f37；gate build/CSP 17·18、bundle 144139、content 23、E2E 55、matrix 6/0、basepath 14/27/0；live 14/39/0；HTTP 24/24；r6/r7 PASS | 12-17 |

| 终局审计批次（2026-12-17，e17cd5c/810a2c7/0fafa8d/05a84f5） | validate-docs 13 处、validate-openapi 14 操作、validate-findings 54、validate-doc-commands 20 份、gates.selftest 26/26、hygiene 1054 文件、check-acceptance passed、ci.yml+site-ci.yml YAML 解析、PS 5.1 parse rotate_logs.ps1、ci 49898868225 六 job 绿 + 49907971888 六 job 绿；未重跑全量 pytest/accept/站点 build（05a84f5 仅改契约/测试，不触及 solver 运行时与 site 生产路径） | 12-17 |
| v6.9.1 收口批（`fefe7bd` / tag `c981aa8` / gh-pages `be580dc`） | 四轨 @ fefe7bd：UI 70/70 · realcalls 46/46 · E2E 40/40 · 12 域复审 PASS（10/2）；verify @ c981aa8：pytest 1466（1457+9，172.56s）· solver 91.07% · 69 模块 · validate-docs 13 · openapi 14 · gates 26 · findings 54 · hygiene 1211；站点 content 24 · E2E 55 · matrix 6/0 · basepath 14/29 · live 14/39/0 · HTTP 24/24；CI 49987202884、site-ci 49987202885、tag site-ci 49992898245、ci 49993091972、ci 49994982256 全 success | 12-17 |
| 挂机批（收口后） | `run.ps1 help` 0.42s exit 0 · `.\run.bat help` exit 0 · `run.ps1 smoke --port 8907` 11.13s exit 0 · 回滚 worktree 实测（暂存树 == v6.9.0）· ci.yml YAML 复验（5 job/12 uses 全 SHA）· 两个只读子代理（文档核对 12 条 + 联网调研）| 12-17 |
| 挂机批复审闭环（`793f2ba`） | 复审 3 轮后 10 PASS / 2 SKIP 0 P1；四轨 UI 70/70 · realcalls 46/46 · E2E 40/40 · overall=passed；loadtest hot 5224.1 QPS / p99 3.24ms / 0 错、cold 16/16、share 3/9+3/9 0 失败；pytest 收集 1466（新增独立用例曾致 1467→CI validate-docs 失败，改为并入既有用例）；pydoll go_to 超时单位修正 | 12-17 |
| v6.10.0 收口批（eb16de4/de71203，tag 到 HEAD） | 四轨：UI 70/70 · realcalls 46/46 · E2E 40/40 · 12 域复审 PASS（6 实审/6 SKIP，6 轮）；verify：pytest 1503（1495+8）· solver 91.14% · 70 模块 · validate-docs 13 · openapi 15 · gates 26 · findings 54；站点 content 24 · E2E 55 · matrix 6/0 · basepath 14/29 · live 14/39/0 · HTTP 24/24 · ui-shots 132；CI 52370211921/52375833360、site-ci 52375833372 全 success | 12-29 |
| v6.10.1 收口批（9110b5e/ec8e009/175e0e7/644ef66/964911a/487683d，tag 到 HEAD） | 四轨 @ 644ef66：UI 70/70 · realcalls 46/46 · E2E 40/40 · 12 域复审 PASS（6 实审/6 SKIP）· verify：pytest 1510（1502+8）· solver 91.48% · 70 模块 · validate-docs 13 · openapi 15 · gates 26/26 · Go 60 · findings 54 · e2e 40/40 · smoke；flare 压测 3119.5 QPS / p99 4.99ms / 0 错；站点 r12 PASS、live-e2e 14/39/axe 0、HTTP 24/24 |
| v6.10.1 发版后终局审计（f83497d） | `run.py verify --skip-research-doctor` @ f83497d exit 0：pytest 1502 passed / 8 skipped（1510 收集）· solver 91.48% · 70 模块 · validate-docs 13 · openapi 15 · gates 26/26 · Go 60 · findings 54 · e2e 40/40 · smoke · hygiene 1529 跟踪文件 · service-report 13；ci 52619686196 @ f83497d success |
| v6.10.1 发布后补审（e2e_flare_v1 + only_cookies 探测修复） | `scripts/e2e_flare_v1.py` 18/18（真进程 /v1：401/x-auth-token/sessions.*/request.get 回放+302/rejected 信封/400/shutdown 0）；`pytest tests/test_flaresolverr_compat.py tests/test_service.py` 121 passed；`run.py verify --skip-research-doctor` exit 0（1510 收集 / 1502+8）；人眼审：后端 5 + 站点 6 张 |
| v6.10.2 补丁批（8f7bb3f..3260ec8，tag 到 HEAD） | accept #5（base v6.10.1）：UI 70/70 · realcalls 46/46 · E2E 40/40 · 12 域复审 PASS（3 实审/9 SKIP）· verify：pytest 1510（1502+8）· solver 91.48% · validate-docs 13 · openapi 15 · Go 60 · findings 54 · e2e 40/40；e2e_flare_v1 18/18；站点最终树本地门禁全绿、live 14/39/axe 0、HTTP 24/24、r14 PASS |
| 终局计划文档审计（2026-12-30，`7f9901f`/`f969877`） | `sha256sum` 原件/归档副本全等（7a4ba132…559e）· 旧路径记录性引用之外 0 命中 · validate-docs 13 处一致 · check-acceptance OK · verify @ f969877 exit 0：pytest 1502+8/1510（186s）· solver 91.50% · 70 模块 · openapi 15 · gates 26/26 · findings 54 · e2e 40/40 · Go ok · hygiene 1552 文件 |
| v6.11.0 发版（a0dd771..bb77aac 入版本 + 59a6482 锚点 + db9d84e 站点轮，tag 到 HEAD） | 站点本地门禁 @ 59a6482：content 24/24 · build 12/2/404 · CSP 17/18 · bundle 144,242/155,000（three 243,420 · lazy 39,520/48,000 · css 8,082 · fonts 71,580）· seo anchor 18 anchored/7 gap（floor 12）· verify:site axe 0 · Playwright 69/69 · matrix 6/0 · basepath 14/30 · ui-shots 132/0 · LHCI 桌面 93·98 移动 93·98（TBT 310/140ms）· validate-docs 13 处（6.11.0）· tsc 0 · lint 0 错 3 warn；线上 c47cdd8：live-e2e 14/39/axe 0/failures=0 · HTTP 24/24 · changelog 含 6.11.0；复审 r10 PASS；check-acceptance OK；ci 53094717355 + site-ci 53094717442 success |
| 计划文档审计增量轮（2027-01-01，v6.11.0 后） | `计划书/` 17 份扫描 · VIBE 指南保留（未闭环 8 条转 backlog 第九轮 VB-1..VB-8）· 六原件 D-07 维持 · 归档删除 0 · validate-docs 13 处一致 · validate-openapi 15 操作 · check-acceptance OK |
| v6.12.0 发版（3fa94db..173a88d，tag 到 HEAD） | verify：pytest 1506 passed + 8 skipped（1514）· solver 91.51%（70 模块）· validate-docs 13 处（6.12.0）· openapi 15 · gates 26/26 · Go 60 · findings 54 · e2e 40/40 · smoke（NO_PROXY 直连）· hygiene · service-report 13 端点；accept #6：UI 70/70（17 截图, axe 0）· realcalls 46/46 · E2E 40/40 · 复审 12 域 5 实审 PASS / 7 SKIP（0 P1）→ acceptance.json passed；e2e_flare_v1 19/19；站点 @ b80c139：content 24/24 · build 12/2/404 · CSP 17/18 · bundle 144,247/155,000（three 243,420 · lazy 39,520/48,000 · css 8,082 · fonts 71,580）· seo anchor 18/7 · verify:site axe 0 · Playwright 69/69 · matrix 6/0 · basepath 14/30 · ui-shots 132/0 · LHCI 桌面 100·99 移动 69·99（warn）；线上 ff75459：live-e2e 14/39/axe 0/failures=0 · HTTP 24/24 · changelog 含 6.12.0 · benchmarks 含 1514 · 站点复审 r12 PASS · site-acceptance 重签；ci 53131894315 + site-ci 53131894322 success |
