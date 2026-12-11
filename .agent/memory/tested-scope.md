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
