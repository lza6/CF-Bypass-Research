# verification-matrix

适用：判断"什么算验证过"。证据分四级：已验证（实际运行观察）/ 静态确认（读代码）/ 合理推断 / 待验证（缺环境）。

本项目现成的验证入口（按成本从低到高）：
| 层级 | 命令 | 覆盖 |
|---|---|---|
| 静态 | `python -m ruff check ...`、`node scripts/validate-openapi.mjs`、`validate-docs`、`validate-findings` | 格式/契约/数字一致 |
| 单元 | `pytest tests/ -q --cov` + `check-coverage.mjs` | 逻辑与逐模块覆盖率 |
| 门禁自测 | `node scripts/gates.selftest.mjs` | 门禁自身会被漂移触红 |
| 真进程 E2E | `scripts/e2e_local.py`（40 断言） | HTTP 业务链 |
| 真调用 | `scripts/verify_real_calls.py`（46） | 端点×鉴权矩阵 |
| UI 截图 | `scripts/verify_ui_e2e.py`（70） | 两运维页全状态 |
| 站点 | `site` 的 `site-ci` 全链 + `check-acceptance.mjs` | 38/39 Playwright + LHCI + axe |
| 复审 | `run.py review` / `review_diff.py --base`（claude -p） | 领域独立审查 |

规则：声称"通过"必须附命令+退出码+输出摘要（`evidence/`）；外部受限项写明做到哪步、缺什么条件、如何降级避免误导；禁止把 Mock 描述为集成通过。


站点补充（2026-12-12）：按钮级矩阵 `site/tests/e2e/controls.spec.ts`（场景↔表格 aria-current 联动/上下文内链真实落地/复制失败三态/词表内容互证/skip-link+主题）；全量 e2e 46/46；`keywords.json` 的 placement 只是声明，验收必须 curl 线上逐词 grep ≥1。

站点线上验收（2026-12-13）：`cd site && npm run test:live` 对部署产物跑真实浏览器验收（14 路由 axe 含 wcag21a、13 宽视口矩阵、6 导航真实点击、favicon 前缀/200、步进器点击/键盘、主题持久化、reduced-motion；证据 `evidence/live-e2e-<date>.json`，截图 `plans/证据/live-e2e-<date>/`，全部仓库相对路径）。`npm run test:load` 配 `npm run serve:out` 做本地压测（下限口径；python `http.server` 默认 backlog 5 在 32 并发下 ECONNREFUSED，会假红）。截图主题必须用独立 context + `addInitScript` 钉住 `localStorage.cf-theme` 并在拍前断言 `dataset.theme`——`emulateMedia` 会被已知主题覆盖。

子路径部署（2026-12-13 线上 P0 教训）：GitHub Pages 项目页部署在 `/CF-Bypass-Research`，Next `basePath` 只重写框架资源与 metadata，**不重写手写 `<a href>`**；CI 用域根构建、部署用子路径时，"页面 200"不等于"站内可导航"。门禁 `npm run test:basepath`（子路径重建 + 逐条跟随内链，已接入 site-ci）+ `test:live` 的导航点击断言。修复模式=`lib/paths.ts::withBasePath` 统一前缀（header/footer/正文/语言切换/ButtonLink/favicon），`check-env` 强制 `SITE_BASE_PATH` 与站点 URL 路径一致。另：含中文注释的 `.ps1` 必须存 UTF-8 BOM，否则 Windows PowerShell 5.1 解析失败（pwsh 7 不受影响）。按钮级矩阵：`npm run test:matrix`（每控件点击→状态→截图+JSON）。
