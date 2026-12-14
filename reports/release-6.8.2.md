# v6.8.2 — 万盾三入口 SSRF 守卫与契约收口

发布日期：2026-12-14

## 安全

- 万盾分发三条入口（`/solve` 显式 want、`route=auto` 自动分发、YesCaptcha `/createTask` 嫁接分支）统一走同一道 SSRF 守卫；顶层 URL 与 `post_fetch[].url` / `verify_url` / `page_url` 子 URL 一律 `check_target`。
- 参数形状错误（`post_fetch` 非数组或元素缺 url、`verify_payload` 非对象、`pre_actions` 字段类型/必填项、`arkose` 缺 url）统一 400，不再落到执行期 500。

## 能力

- `turnstile_x` 接线 `real_page`（pre_actions/post_fetch）与 `verify_url`+`verify_payload`（同会话解+验，优先于 real_page/stub）。
- `hcaptcha` 接线 `real_page`。

## 工具

- `deploy-gh-pages.ps1`：`ls-remote --exit-code` 区分「分支不存在」与「查询失败」，后者中止；PS5.1 stderr-as-error 用 Continue 作用域。
- `turnstile_graft_e2e.py`：Chromium 双布局、非 dict 返回归一、real_page dummy-token 断言、server_close、180s 墙钟。

## 验收（HEAD 全量）

- pytest 1394 项（1386 passed / 8 skipped），solver 覆盖率 91.10%，逐模块门禁全过。
- Go `-race` / `go vet` 全绿；compileall / findings / openapi / facts / gates.selftest / repo hygiene 全绿。
- UI 截图 70/70（9 状态、17 截图、axe 0）；真实调用 46/46；真进程 E2E 40/40；正式 `claude -p` 分域复审 PASS。
- 站点：`test:live` 14 路由 axe 0、39 视口、语言切换水合回归；按钮矩阵 6/6；`test:basepath` 14 页 27 链；本地 Playwright 52/52。
- 真机旁路 E2E：turnstile_x real_page 6.2s、verify 5.8s（本地端点实收注入 token）；边界见 evidence。

## 回滚

- 后端：`git revert` 本 tag 或回退到 v6.8.1。
- 站点：gh-pages 回退到部署记录中的上一个 commit（部署日志与 `workflow_status` 记载回滚点）。
