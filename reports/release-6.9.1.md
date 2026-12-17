# v6.9.1 — 收口缺陷修复：pydoll 宽限预算、MCP 健康资源收敛、401/404/405 错误体、站点内容修正与控制台窄屏

发布日期：2026-12-17

## 修复

- `solver/pydoll_backend.py`：导航等待扣除 `COOKIE_GRACE`（`wait = min(self.wait, max(5.0, timeout - COOKIE_GRACE))`）。默认 `timeout=45` 时旧值吃满 timeout，晚到 `cf_clearance` 的轮询宽限被挤到 0；现保留 10s 宽限。新增 `test_pydoll_reserves_cookie_grace_out_of_nav_wait`。
- `solver/client.py::_request`：连接建立后的 `TimeoutError`/`OSError`（读超时、连接重置）收敛为 `SolverClientError`；MCP `resources/read cf://health` 据此返回 `{contents: [], error}`，不逃逸成 `-32603`。其余异常继续冒泡按内部错误处理，不伪装成功。
- `solver/service.py`：401/404/405 手工错误体补 `retryable: false`；405（PUT/DELETE/PATCH/TRACE/CONNECT）纳入 `_track_inflight`，响应体带 `request_id`、响应头带 `X-Request-Id`。
- `scripts/stealth_check.py`：新增 `--egress-id`（默认 `default`），探针脚本种子与生产出口标识对齐。
- `solver/console_html.py`：`#audit { overflow-x:auto }`，320px 宽下审计表在卡片内横向滚动，不再撑出页面。

## 站点内容修正（完整站点发布轮）

- 撤回 udemy 2026-11-04「回放失败」旧结论（F-051 rejected；v5.0.2 判据修正后回放实测 200 / 306,752B），中英四处改写为按站点而异的表述。
- 首页「查看 API 文档 / API docs」改链 `/docs/#api`（此前指向 how-it-works / benchmarks）；docs 页端点小节加 `id="api"`。
- 缓存窗口表述由 30 分钟改为 25 分钟（`--ttl 1500` 秒上限；cookie 自带 `expires` 时取较小值），中英正文、FAQ、OG 图、文档页同步。
- `check-env.mjs` 拦截「URL 带路径 + `SITE_BASE_PATH` 为空」（新增 content 用例）；快速开始 `python run.py e2e` 注释改为真进程离线验收（`Docs.tsx` 代码块标签改 `PowerShell`）；404 页复用 `rootViewport`；`site/README.md` 去掉过时日期路径。
- `tests.python` 基准值同步为 1466（条件文案「pytest 收集（1457 passed / 9 skipped）；离线」）。

## 验收

- 四类验收（HEAD `fefe7bd`）：UI 70/70（17 张截图，axe 0）/ 真实调用 46/46 / 真进程 E2E 40/40 / 独立复审聚合 PASS（12 域：10 PASS、2 SKIP，P0/P1/P2 无）。`evidence/acceptance.json` overall=passed。
- `python run.py verify`：pytest 1466 项（1457 passed / 9 skipped）；solver 覆盖率 91.07%、69 模块门禁全过；validate-docs 13 处一致；openapi 14 操作；gates 自测 26/26；ruff E/F 通过；Go vet/test 通过；findings 54 条；仓库卫生通过。
- 站点：本地门禁（content 24/24、build/CSP 17 HTML/18 hash、bundle 最大路由 144,254/155,000 B、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14 页 29 链 0 失败、ui-shots 132 张）→ 导出 `4f152ca` 部署 gh-pages `be580dc`（Pages build success）→ 线上 live-e2e 14 路由/39 视口/axe 0/failures=0、HTTP 矩阵 24/24 → 站点复审 r9 PASS（`6e84d3b..4f152ca`，0 P0/P1，3 项 P2 登记，其中 `id="api"` 已用导出 HTML 实证）→ `evidence/site-acceptance.json` 重签并经 `ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance` 校验。
- 深度复核：`reports/deep-review-2026-12-17.md`（含 D-02 杂散 revert 事件调查记录）。
- CI：`ci` 49987202884 @ `cfafb97` success；`site-ci` 49987202885 @ `cfafb97` success。

## 回滚

- 功能回退：`git revert fefe7bd`（控制台窄屏）、`git revert 0f2bb04`（pydoll/MCP/错误体/stealth_check）按需选择。整体回退到 v6.9.0 内容：`git revert --no-commit v6.9.0..v6.9.1 && git diff --cached --quiet v6.9.0 && git commit`（已在临时 worktree 实测：该区间含 3 个杂散 revert 及其恢复提交和 v6.9.0 的站点同步文档提交，`--no-commit` 无冲突，暂存树与 `v6.9.0` 完全一致）；回滚后重跑站点部署指向 `6e84d3b`。
- 站点：gh-pages 回退到 `7529875`（导出 `6e84d3b`），或对 `6e84d3b` 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据迁移、无数据库/配置格式变更。
