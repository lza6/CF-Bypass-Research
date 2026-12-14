# v6.8.2 四轨验收与发布报告（2026-12-14）

## 1. 范围

- 后端：万盾三条分发入口 SSRF 统一、`turnstile_x`/`hcaptcha` real_page 与 verify、参数形状 400。
- 站点：语言切换水合归一、按钮矩阵/线上验收回归、复审 P1/P2 收口。
- 工具：`run.py review` 域拆分、`deploy-gh-pages.ps1` 远端分支判定、`check-basepath` 产物恢复、`turnstile_graft_e2e.py` 加固。

## 2. 四轨结果（12-14 10:46–10:47 在当前工作树重跑三轨；服务面自 `cd07e16` 后未再改动，其后的修复只在站点与复审工具；复审见 §5）

| 轨道 | 结果 | 证据 |
|---|---|---|
| UI 截图 | 70/70，axe 0，17 张截图（12-14 重拍） | `evidence/ui-acceptance.json` |
| 真实调用 | 46/46（真进程 + 真 token） | `evidence/realcalls.json` |
| 真进程 E2E | 40/40 | `evidence/e2e-local.json` |
| 正式复审 | PASS（`claude -p`，base `v6.8.1`，域：service/ui/core-*/runtime-go/site-app/site-tooling/scripts/tests-*） | `evidence/code-review.md` |
| 汇总 | `evidence/acceptance.json` | `acceptance_report.py` |

## 3. 全量门禁（`run.py verify --skip-research-doctor` 实跑，accept 的 verify 轨同一套 15 步）

- pytest 1388 passed / 8 skipped（1396 项），`solver/` 覆盖率 91%，逐模块门禁全过。
- Go `go vet` 无输出、`go test -race` 全绿；compileall、validate-findings、validate-docs、validate-openapi、gates.selftest、repo hygiene 全绿。
- 真进程 E2E 40/40、smoke（/health、/detect、SSRF 400）、service-report golden 13 端点一致。
- 研究台 doctor 按 `--skip-research-doctor` 记录 SKIP（5 个 cfsolve 目标二进制未构建，不影响服务面）。

## 4. 站点（线上 6.8.2）

- 部署：gh-pages `3096f6d`（导出 `c5c507f`），回滚点 `5e2f0af`；部署后 `/benchmarks/` 实测 1395。
- `test:live`：14 路由 axe 0、39 组视口、语言切换真实点击、favicon 200，failures=0。
- `test:matrix`：6/6 控件（重建本地无前缀产物后复跑，此前 4/6 失败是拿带前缀的 `out/` 在根路径服务所致）；本地静态站压测 6000 请求 / 0 错误。
- `test:basepath`：14 页 27 链 0 失败；跑完恢复 `out/`（修复前会污染后续步骤）。
- 本地 Playwright 52/52；content 22/22（含 check-env/paths/script-paths）。

## 5. 审查记录

- 开发期子代理 4 轮（C1、假阳性、compat 顶层、部署脚本）；按 `AGENTS.md` 仅作开发期自检，不计入验收。
- 正式 `claude -p` 分域复审：今日多轮（base `v6.8.1`），含模型服务长尾超时与域边界误判后的重跑；发版判定以最后一轮为准。
  每轮 FAIL 的 P0/P1 全部修复并复验；修掉的真实问题见 CHANGELOG「安全与契约/修复」与本节上方。
- 实证驳回的误报：`check-env` 已允许匹配前缀且 `test:basepath` 实跑通过；`docs/facts.json` 本就在 diff 内；
  `site/package.json` 引用的五个脚本在仓库里——域边界让它们落在另一个判定域，已按调用关系把 `package.json`/`site-ci.yml` 归到 `site-tooling`。
- 复审域由 10 拆为 12（runtime 78KB/24min 逼近超时 → runtime-go/site-app/site-tooling）。

## 6. 剩余风险

- 真实挑战 stealth 未验证（本地 Chromium 无 CloakBrowser 补丁；专有二进制/许可证缺失）。
- `captchas/` 上游许可归属仍待书面确认（NOTICE pending）。
- 真机 iOS/Android 手测（B-18）无设备；视觉回归基线（B-13/B-22）未引入；live-e2e 交互段单 try 结构待拆（P2）。
