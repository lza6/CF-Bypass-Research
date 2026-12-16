# v6.8.2 — 万盾三入口 SSRF 守卫与契约收口

发布日期：2026-12-14

## 安全

- 万盾分发三条入口（`/solve` 显式 want、`route=auto` 自动分发、YesCaptcha `/createTask` 嫁接分支）统一走同一道 SSRF 守卫；顶层 URL 与 `post_fetch[].url` / `verify_url` / `page_url` 子 URL 一律 `check_target`。
- 顶层 `url` 的畸形输入统一 400：非字符串（`TypeError`→500）、空 host（`http://`→502）；arkose 的 origin 三处（校验/主链路/兼容入口）用同一条解析规则，`url` 与 `page_url` 等价。
- 参数形状错误（`post_fetch` 非数组或元素缺 url、`verify_payload` 非对象、`pre_actions` 字段类型/必填项、`arkose` 缺 url）统一 400，不再落到执行期 500。

## 能力

- `turnstile_x` 接线 `real_page`（pre_actions/post_fetch）与 `verify_url`+`verify_payload`（同会话解+验，优先于 real_page/stub）。
- `hcaptcha` 接线 `real_page`。

## 工具

- `deploy-gh-pages.ps1`：`ls-remote --exit-code` 区分「分支不存在」与「查询失败」，后者中止；PS5.1 stderr-as-error 用 Continue 作用域。
- `turnstile_graft_e2e.py`：Chromium 双布局、非 dict 返回归一、real_page dummy-token 断言、server_close、180s 墙钟。
- `run.py review`：单域 `claude -p` 失败不再中断整轮，缺报告的域记 UNKNOWN 判 FAIL；`--timeout` 透传；开跑前删同名旧报告。
- 复审域按调用关系归位（`site/package.json`/`site-ci.yml` → `site-tooling`，`runtime-go` 收 `ci.yml` + `Dockerfile`/`docker-compose.yml`）；本批安全修复本体 `solver/multicaptcha.py`/`solver/compat.py` 归 `service`——它们此前不在任何复审域里；新增「未归属领域的代码改动」判 FAIL。

## 站点修复

- `stripBasePath` 移到 `lib/paths.ts` 并导出：前缀按整段匹配（`/repo` 不再吃掉 `/reports`），与 `withBasePath` 同规则，补 2 条用例。
- README 写明 `test:matrix`/`test:e2e`/`verify:site` 必须在无前缀 `out/` 上跑：部署脚本与 `test:basepath` 都会留下带前缀的导出，此时在根路径服务会让资源 404、点击落在水合之前，报出一串假的交互失败。

## 验收（HEAD 全量）

- pytest 1437 项（1429 passed / 8 skipped），solver 覆盖率 91.02%，逐模块门禁全过。
- Go `-race` / `go vet` 全绿；compileall / findings / openapi / facts / gates.selftest / repo hygiene 全绿。
- UI 截图 70/70（9 状态、17 截图、axe 0）；真实调用 46/46；真进程 E2E 40/40；正式 `claude -p` 分域复审 PASS。
- 站点：gh-pages `9944895`（导出 `7dad27e`，回滚点 `90b84e0`）；线上 `test:live` 14 路由 axe 0、39 视口、语言切换水合点击、favicon 200；按钮矩阵 6/6；`test:basepath` 14 页 27 链、跑完自动恢复 `out/`；本地 Playwright 52/52；静态站压测 6000 请求 0 错误。
- 真机旁路 E2E：turnstile_x real_page 6.6s、verify 5.4s（本地端点实收注入 token）；边界见 evidence。

## 回滚

- 后端：`git revert` 本 tag 或回退到 v6.8.1。
- 站点：gh-pages 回退到上一个成功部署 `5e2f0af`（导出 `3779828`）；回退后重跑 `npm run test:live` 与 `test:matrix` 确认。
