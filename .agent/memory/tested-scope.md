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
