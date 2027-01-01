# v6.12.0 — FlareSolverr /v1 request.post 支持（backlog FL-1）

发布日期：2027-01-01

基线：v6.11.0 后 `cd2198f`（计划文档审计增量轮）。功能 `3fa94db` → 复审 r1 修 `8209091` → r2 修 `9a61848` → r3 PASS 留档 `906efe0`；v6.12.0 版本锚点 `b80c139`；站点轮 `0613644`；accept #6 `173a88d`。

## 新增

- FlareSolverr `/v1` 兼容层支持 `request.post`（backlog 第八轮 FL-1，Prowlarr POST 型索引器的兼容缺口）：`postData` 必需（urlencoded 字符串；缺省 → 500 `Error: postData is not specified`；非字符串 → 500 `Error: postData must be a string (application/x-www-form-urlencoded)`；空串合法，照发空 body——上游同样只拒 None）。
- 语义对齐上游 FlareSolverr（浏览器表单提交）：求解后一次性回放按 `application/x-www-form-urlencoded` 原样把 `postData` 作为请求体发出，`solution.response` 为 POST 落地页；同 UA + 同 cookie + 同 proxy 出口，不落盘、不缓存，SSRF 守卫 / session / `maxTimeout` 总预算与 `request.get` 同一套。
- `returnOnlyCookies:true` 时 POST 仍会真的发出（POST 是动作，对齐上游浏览器总会提交表单）——只省 `solution.response`/`headers`，`solution.status`/`url` 如实反映 POST 落地，响应 Set-Cookie 照收进 `solution.cookies`。
- 重定向按浏览器语义：301/302/303 改 GET 丢 body（urllib 原生）；307/308 保方法保 body 重发（urllib 只对 GET/HEAD 跟 307/308，POST 在 `_GuardedRedirect.redirect_request` 手工续跳，newurl 空格归一与 `super()` 同）。

## 修复（复审 r1/r2 各 1 条 P1）

- r1 P1：`request.post` + `returnOnlyCookies:true` 原本整个跳过 POST（上游浏览器无论如何都会提交表单——登录/搜索类动作会静默丢失）。修：POST 是动作，`returnOnlyCookies=true` 也照发 POST，只省 `response`/`headers`。
- r2 P1：修完 r1 后 `returnOnlyCookies=true` 的 POST 走了真实请求但 `solution.status` 仍是占位 200（403/500 会被报成成功）。修：状态码无条件回传。
- r2 P2：307/308 手工续跳补 `newurl.replace(" ", "%20")`（同 `super().redirect_request`）；非字符串 postData 文案改英文（与 `/v1` 其它错误同面）；空串 postData 合法口径写入 docstring 与 API 文档。

## 测试

- `tests/test_flaresolverr_compat.py` 37 → 41 用例：request.post 正向回放（同 UA/cookie + Set-Cookie 回填 + 空串 + UTF-8 表单体字节长 Content-Length）、307/308 保方法（含头保留断言）与 301/302/303 改 GET、returnOnlyCookies 仍发 POST（含 403 落地状态如实回传）、无防护站点不求解直接 POST 回放（计数断言不靠异常传播）、缺/非字符串 postData 信封。
- `scripts/e2e_flare_v1.py` 18 → 19 项：V13 改 request.post 真回放（body 回显 + `POST /search` 命中 + Content-Type + `posted=1` cookie 值）+ V13b 缺 postData 信封。
- 复审链（claude -p，全量 12 域，base v6.11.0）：r1 FAIL（service 1 P1+1 P2；scripts PASS 3 P2；tests-b PASS 4 P2）→ `8209091` → r2 FAIL（service 1 P1+2 P2；scripts PASS 2 P2；tests-b PASS 5 P2）→ `9a61848` → r3 PASS（0 P0/P1，service 2 P2 经复核不成立：308 处理需 Python ≥3.11 而项目最低 3.11；unredirected_hdrs 不与 `super()` 分歧）。留档 `evidence/code-review-2027-01-01-r{1,2,3}*.md`。
- 站点切片复审（`--paths site --base v6.11.0`）：r11 FAIL 系切片误报（`--paths site` 看不到 solver 实现，谎称 changelog 宣称的能力缺失）→ 带裁决上下文重跑 r12 PASS（0 P0/P1，2 P2 登记不改：6.11.0/6.12.0 同日发布属真实日期；changelog 含复审轮措辞与 zh/en meta 侧重差异沿用 v6.11.0 r10 先例）。

## 验收

- verify（代码树无改动后 accept 内重跑）：pytest 1506 passed + 8 skipped（1514 收集）、solver 覆盖率 91.51%（70 模块门禁全过）、validate-docs 13 处一致（version 6.12.0）、validate-openapi 15 操作、gates.selftest 26/26、Go 60 + vet、findings 54、e2e 40/40、smoke、卫生、service-report golden 13 端点。
- accept #6（`--review-base v6.11.0`）：UI 70/70（17 截图, axe 0）· 真实调用 46/46 · E2E 40/40 · 代码复审 12 域（5 域实审 PASS：service / runtime-go / site-app / scripts / tests-b；7 域空 diff SKIP；0 P1，P2 登记）→ `evidence/acceptance.json` overall=passed。
- 站点（最终树 b80c139）：content 24/24、build 12 indexable/2 noindex/404、CSP 17 html/18 hash、bundle 144,247/155,000 · three 243,420/266,240 · lazy 39,520/48,000 · css 8,082/12,000 · fonts 71,580/90,000、seo anchor 18 anchored/7 gap（floor 12）、verify:site 14 路由 axe 0、Playwright 69/69、matrix 6 控件 0 失败、basepath 14 页 30 链 0 失败、ui-shots 132 张 0 失败、LHCI 桌面 100·99（≥0.9 断言过，TBT 51/0ms）移动 69·99（warn 轨）、validate-docs 13 处一致。
- 线上：gh-pages `ff75459`（deploy: static export b80c139）→ live-e2e 14 路由 / 39 视口 / axe 0 / failures=0；HTTP 矩阵 24/24；`/changelog/` 与 `/en/changelog/` 含 6.12.0、`/benchmarks/` 与 `/en/benchmarks/` 含 1514（fetch 实测）→ 站点复审 r12 PASS → `evidence/site-acceptance.json` 重签（code_sha=export=b80c139，gh_pages=ff75459，review r12）。
- CI：`ci` 53131894315 @ `0613644` success；`site-ci` 53131894322 @ `0613644` success（含 ACCEPTANCE_REQUIRE_MASTER=1）；`ci` 53137152914 @ `173a88d` success（accept #6）；`ci` 53140073648 @ `85bdc1c` success（closeout）；`site-ci` 53142381555（tag `v6.12.0`，ACCEPTANCE_REQUIRE_MASTER=1）success。
- Release：https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.12.0

## 回滚

- 代码：`git revert 173a88d 0613644 b80c139 906efe0 9a61848 8209091 3fa94db`（或对 v6.12.0 整体 revert；`request.post` 恢复为显式拒绝信封）。
- 站点：gh-pages revert `ff75459`（回到 `c47cdd8` / 导出 `59a6482`），或对 `59a6482` 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据/接口/容器镜像变更（Dockerfile 注释与 docker-compose image tag 仅版本号 6.11.0 → 6.12.0）。
