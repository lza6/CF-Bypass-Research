# v6.10.0 — FlareSolverr 服务端兼容层（POST /v1）：会话、一次性回放与独立鉴权

发布日期：2026-12-28

## 新增

- FlareSolverr 服务端兼容层 `POST /v1`（B-P1-1）：`sessions.create/list/destroy` + `request.get`（一次性回放取页面填 `solution.response`，不落盘不缓存；`request.post` 与 `screenshot` 显式不支持；信封与超时文案逐字对齐 FlareSolverr；`--flaresolverr-token` 提供独立 `x-auth-token` 鉴权，Bearer 主 token 始终可用）。求解复用 `/solve` 同一条链路（SSRF 守卫/缓存/令牌桶/审计）；`maxTimeout` 为整次 request.get 总预算（探测 + 求解 + 回放共用，探测耗时从求解预算里扣）。回放：逐跳 `guard_hop`、按 host 重算 Cookie（RFC 6265 secure/path/scheme 作用域、host-only 精确匹配、Set-Cookie Domain 必须 domain-match 响应 host）、直连时连接期对端 IP 校验（防 DNS rebinding）、3xx 与最终响应的 Set-Cookie 回填会话与 `solution.cookies`、session 已有 cookie 与本次求解结果合并。真机 Prowlarr 3.2.1 冒烟通过（Proxy Test 200 → 1337x 索引器 201 → Indexer Test 200 → 搜索 80 条）。
- `docs/FlareSolverr兼容.md`、`docs/API.md` 新增一节、`docs/openapi.json` 增 `/v1` 与 `flareTokenAuth`、启动参数 `--flaresolverr-token`（env `CF_FLARESOLVERR_TOKEN`）。

## 修复

- `solver/pydoll_backend.py`：`tab.go_to(timeout=)` 改传秒级 `wait`（此前 `int(wait * 1000)` 把毫秒值传给以秒计的 pydoll，默认 35s 导航预算实为 35000 秒）。
- `docs/coverage-policy.json`：登记 `solver/flaresolverr_compat.py`（min 90；实测 98.5%）——新模块未登记（未登记 ≠ 无门槛）曾使 `ci` 的逐模块覆盖率门禁红。
- CI（`.github/workflows/ci.yml`）：12 处 action 引用钉 40 位 commit SHA。
- `run.py review`：service 域加入 `solver/flaresolverr_compat.py`，tests-b 域加入 `tests/test_flaresolverr_compat.py`，并为 service / core-runtime / tests-b 补切片上下文。

## 复审（v6.9.1..HEAD，12 域 claude -p，6 轮）

- 第 1 轮：service/core-runtime（切片上下文缺失）+ tests-b（跨 host cookie 断言打错跳）→ 补上下文；修测试（断言回放跳 + 引入 domainless cookie）；`FlareSessionStore.update` 改 (name, domain, path) 键。
- 第 2 轮：maxTimeout 预算贯穿、连接期对端校验（_PeerChecked*Connection）、预算用尽回 FlareSolverr 超时信封；context 措辞与 `_authorized_flare` 行为对齐。
- 第 3 轮：`cookie_header_for` RFC 6265 secure/path/scheme 过滤；`_PeerAware*Handler` 逐跳按"是否走代理"决定对端校验；`proxy_to_str` 只认 netloc 里的 userinfo。
- 第 4 轮：回放 Set-Cookie 解析合并入会话/`solution.cookies`；host-only cookie 绑定来源 host；预算用尽改回超时错误信封（凭证已落会话）。
- 第 5 轮：session cookie 与求解结果合并（不再仅空时回落）；Set-Cookie 的 Domain 必须 domain-match 响应 host；host-only 精确匹配不发子域；3xx 响应的 Set-Cookie 进后续跳与会话。
- 第 6 轮：**聚合 PASS**（6 域实审 6 PASS / 6 SKIP，0 P0/P1/P2）。

## 验收

- 四类验收：UI 70/70（17 张截图，axe 0）/ 真实调用 46/46 / 真进程 E2E 40/40 / 独立复审聚合 PASS；`evidence/acceptance.json` overall=passed。
- `python run.py verify --skip-research-doctor`：pytest 1503 项（1495 passed / 8 skipped）；solver 覆盖率 91.14%，70 模块门禁全过；validate-docs 13 处一致；openapi 15 操作；gates 自测 26/26；ruff E/F；Go vet/test；findings 54；e2e 40/40；smoke；卫生；service-report。
- 站点：本地门禁全绿（content 24/24、build/CSP 17 HTML/18 hash、bundle 最大路由 144,182/155,000 B、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14 页 29 链 0 失败、ui-shots 132 张）→ 导出 `3b3fb26` 部署 gh-pages `a102727` → 复审 r10 指出 changelog 的 pydoll 单位方向措辞 P2 → `2032e87` 修正 → 重新导出部署 gh-pages `abe0e0e` → 线上 live-e2e 14 路由 / 39 视口 / axe 0 / failures=0、HTTP 矩阵 24/24 → 复审 r10 重跑 PASS（0 P0/P1/P2）→ `evidence/site-acceptance.json` 重签（code_sha `2032e87` / gh-pages `abe0e0e`）。
- CI：`ci` 52370211921 @ `3b3fb26` success；`ci` 52375833360 @ `2fc8372` success；`site-ci` 52375833372 @ `2fc8372` success。

## 回滚

- 功能回退：按需 `git revert <sha>`（`6bf4fab` 覆盖率/复审域、`64f3242` 版本锚点、`5414dc1`/`4377ce2`/`bb8f0f3`/`927b4fc`/`7707ac8`/`eb16de4` 复审修复），或整体回退到 v6.9.1。
- 站点：gh-pages 回退到 `a102727`（导出 3b3fb26）或 `be580dc`（v6.9.1）；或对旧 SHA 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据迁移、无数据库/配置格式变更。
