# v6.8.2 — 万盾三入口 SSRF 守卫与契约收口

发布日期：2026-12-14（收口验收与站点复核：2026-12-16/17）

## 安全

- 万盾分发三条入口（`/solve` 显式 want、`route=auto` 自动分发、YesCaptcha `/createTask` 嫁接分支）统一走同一道 SSRF 守卫；顶层 URL 与 `post_fetch[].url` / `verify_url` / `page_url` 子 URL 一律 `check_target`。
- 顶层 `url` 的畸形输入统一 400：非字符串（`TypeError`→500）、空 host（`http://`→502）；arkose 的 origin 三处（校验/主链路/兼容入口）用同一条解析规则，`url` 与 `page_url` 等价。
- 参数形状错误（`post_fetch` 非数组或元素缺 url、`verify_payload` 非对象、`pre_actions` 字段类型/必填项、`arkose` 缺 url、非字符串 `type`/`want`）统一 400，不再落到执行期 500。
- `ci.yml` cfsolve-windows：fork checkout 关闭凭据持久化（`persist-credentials: false`）、job 级 `permissions: contents: read`、`.cargo/config.toml` 与无扩展名 `.cargo/config` 一并移除并断言不存在。

## 能力

- `turnstile_x` 接线 `real_page`（pre_actions/post_fetch）与 `verify_url`+`verify_payload`（同会话解+验，优先于 real_page/stub）。
- `hcaptcha` 接线 `real_page`。

## 工具

- `deploy-gh-pages.ps1`：`ls-remote --exit-code` 区分「分支不存在」与「查询失败」，后者中止；PS5.1 stderr-as-error 用 Continue 作用域。
- `turnstile_graft_e2e.py`：Chromium 双布局、非 dict 返回归一、real_page dummy-token 断言、server_close、180s 墙钟；凭据不落盘（只记 `token_present`/`token_is_dummy`）。
- `run.py review`：单域 `claude -p` 失败不再中断整轮，缺报告的域记 UNKNOWN 判 FAIL；`--timeout` 透传；开跑前删同名旧报告；只认行首 `VERDICT: PASS|FAIL`；按域附 `--context` 事实约束。
- 复审域按调用关系归位（`site/package.json`/`site-ci.yml` → `site-tooling`，`runtime-go` 收 `ci.yml` + `Dockerfile`/`docker-compose.yml`）；本批安全修复本体 `solver/multicaptcha.py`/`solver/compat.py` 归 `service`；新增「未归属领域的代码改动」判 FAIL（porcelain `-z -uall`，支持中文路径与未跟踪目录）。
- `scripts/review_diff.py`：行首 VERDICT 严格判定，缺行首结论时仅接受末行裸 `VERDICT: ...` 并规范化；报告文件在任何失败路径都可落盘。
- `scripts/check_repo_hygiene.py`：cookie 赋值支持 `=`/`:`/转义 JSON 形态，凭据前缀键（`*_prefix`）命中提示词时脱敏，坏 JSON 单独告警；`scripts/r1_stealth_ab.py` 递归脱敏 `message`/嵌套 dict/cookies 列表。
- 新增 `scripts/site-http-matrix.mjs`：线上 HTTP 矩阵（14 路由 + 资源/缓存/404 语言链接断言，curl `--noproxy` + 重试）。

## 站点修复

- `stripBasePath` 移到 `lib/paths.ts` 并导出：前缀按整段匹配（`/repo` 不再吃掉 `/reports`）；`SiteHeader` 尾斜杠归一后比较 `active`/`aria-current`。
- `gen-csp.mjs` 对 `/_next/static/*` 用 `! Cache-Control` 摘除继承头，`check-csp.mjs` 强制校验，新增 `cache-headers.test.mjs` 夹具测试。
- `live-e2e.mjs` `fetchWithRetry` 每次尝试新建 `AbortSignal.timeout`，避免复用已中止信号。
- `llms.txt` 生成/校验、404 页整站外壳、语言切换未知路由回首页。
- README 写明 `test:matrix`/`test:e2e`/`verify:site` 必须在无前缀 `out/` 上跑。

## 验收（最终提交 `338677a`，验收产物见 `evidence/acceptance.json`）

- 主验收四轨 passed：UI 70/70（axe 0、17 截图）、真实调用 46/46、真进程 E2E 40/40、独立代码复审聚合 PASS（12 域：7 域实审 PASS、5 域空 diff SKIP）。
- pytest 1440 项（1432 passed / 8 skipped，170s），solver 覆盖率 91.04%，captchas 29.16%，69 模块门禁全过；validate-docs 13 处一致；openapi 14 操作；findings 54；gates.selftest 26；golden 13 端点。
- 复审过程：service PASS；runtime-go 首轮 FAIL（`ci.yml` P1：fork checkout 凭据持久化）→ `338677a` 修复后重审 PASS；site-app 首轮低算力误报 favicon 双前缀（已用导出 HTML `/CF-Bypass-Research/favicon.svg` 实证反驳）→ 带事实约束重审 PASS；site-tooling 96 KB 单次调用在网关 30 分钟请求超时内未返回 → 拆 5 段独立复审全 PASS 并合并；scripts/tests-a/tests-b PASS；ui/core-detect/core-mcp/core-runtime/tests-core 空 diff 记 SKIP。
- 站点：gh-pages `f633f37`（导出 `016b6de`，标题 `deploy: static export 016b6de`）；线上 `test:live` 14 路由 axe 0、39 视口、failures=0；HTTP 矩阵 24/24；本地无前缀导出门禁 build/CSP 17 HTML·18 hash、bundle 144,139/155,000 B、content 23/23、E2E 55/55、matrix 6/0、basepath 14 页 27 链 0 失败。
- 站点复审：r6 PASS（0 P0/P1，5 P2，覆盖 be42a96..183af92）；r7 PASS（0 P0/P1，4 P2，覆盖计数同步 016b6de）；`site/scripts/check-acceptance.mjs`（`ACCEPTANCE_REQUIRE_MASTER=1`）OK。
- 真机旁路 E2E：turnstile_x real_page 6.6s、verify 5.4s（本地端点实收注入 token）；边界见 evidence。

## 回滚

- 后端：`git revert 338677a`（v6.8.2 功能代码提交；tag `v6.8.2` 指向收口文档提交 `f7e86ea`，对其 revert 只回滚文档）或回退到 v6.8.1。
- 站点：gh-pages 回退到上一个成功部署 `698cbf2`（导出 `183af92`）；回退后重跑 `npm run test:live` 与 `node scripts/site-http-matrix.mjs` 确认。
