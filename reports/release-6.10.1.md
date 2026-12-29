# v6.10.1 — FlareSolverr /v1 复审收口 + gocfsolve TLS 指纹回放选项 + /v1 压测基线

发布日期：2026-12-30

## 修复

- FlareSolverr `/v1` 兼容层（复审轮 P1/P2 收口，T-04..T-07 / T-09..T-11）：
  - T-04 HTTPS 直连回放的对端 IP 校验前置到 TLS 握手前（`_PeerCheckedHTTPSConnection.connect`：先 `HTTPConnection.connect` 取 sock → `_assert_peer_sock` → 再 `wrap_socket`；监听端断言 0 字节）；
  - T-05 `returnOnlyCookies` 严格布尔：bool / 数字 `== 1` / 字符串 `"true"`/`"1"`，`"false"` 等不再当 truthy；
  - T-06 会话表：隐式新建的空会话在未拿到任何凭证就失败时回滚（`_implicit` 标记 + `discard_if_empty` 五重守卫：隐式、仍空、无 proxy、无在途、本实例 token——显式 `sessions.create` 的、带 proxy 出口粘性的、并发 join 的、已存凭证的都不删）；满员时淘汰最久未用的无代理空闲空会话（LRU），无可淘汰仍 `Error: Too many sessions (max 512)`；
  - T-07 cookie 合并按 RFC 6265：`Max-Age<=0` / 已过期 `Expires` 的 Set-Cookie 以 `delete: True` 标记删除同 `(name, 规范域, path)` 旧 cookie；回放 `cookie_header_for` 过滤过期 cookie；
  - T-09 HTTPError 响应体读取超时 → 超时信封（不再漏成通用 500）；T-11 redirect 链逐跳按 deadline 复检并收紧下一跳 timeout；
  - T-10 未预期异常对外统一固定文案 `"Internal error"`（`/v1` 为 `Error: Internal error`；`/solve`、`/detect`、`/v1`、YesCaptcha 兼容层一致），异常详情只进服务端日志 `_log_internal`（stderr traceback + 带 req_id 的 internal 事件）。
- 期间复审修复（`9110b5e` / `ec8e009`）：`cookies_from_set_cookie` 的 max-age 判空不看 truthiness（`!= ""`，0 也进删除分支）+ `Expires` 解析补 `OSError`（Windows 无时区 pre-epoch）；`discard_if_empty` 加 proxy/显式/隐式守卫；`scripts/bp21_tls_ab.py` 直连模式给子进程剥离 `HTTP(S)_PROXY`/`ALL_PROXY`/`BP21_PROXY`（子进程 Go Transport 默认 `ProxyFromEnvironment`，不剥会「求解直连、回放走环境代理」）、`cookie_header_from` 回落顶层 `cf_clearance` 且无凭证不回放、arm 错误文本 `scrub_credentials` 脱敏、conclusion 中断优先于无样本、echo 补 `ja4_differs`、`--gap<0`/`--timeout<=0` 预检退 2；`scripts/loadtest.py` flare 模式 `srv_started` 守卫（线程未起不调 `srv.shutdown()`）。

## 新增

- T-13 / B-P2-1 gocfsolve 选项式 TLS 指纹回放客户端：`gocfsolve/fingerprint.go`（`FingerprintReplayClient("firefox")`：TLS1.2 套件顺序 + 曲线；`DefaultReplayClient()` 每调用独立实例）、`gocfsolve/examples/tlsab/main.go`（单请求契约 `CheckRedirect=ErrUseLastResponse`、`-cookie-file`、`BP21_PROXY` 环境变量传代理、`-extract` 点路径）、`scripts/bp21_tls_ab.py`（同 cookie + 同 UA + 同出口 A/B 编排；`/health` 唯一代理精确身份确认；预算 12；`--dry-run`；退出码 0/1/2/3；evidence 不落 cookie、代理凭据脱敏、原子落盘）。真机 A/B 证据 `evidence/bp21-tls-fingerprint-ab.json`：budget 12 used 8；echo 两臂 JA3/JA4 不同（default `ja3 d113e8b9…` / `ja4 t13d1912h2_…` vs firefox `ja3 95b6f6d6…` / `ja4 t13d1312h2_…`）；udemy 1 站取得配对样本（两臂 200 / 226,873 B 同长 / 标题正常）；glassdoor 未取得（headed 121s transport 失败）；台账 69→77/100，累计失败 5/5 触停；`trigger_observed=false`，选项保持选项式、不入默认路径。
- T-08 `scripts/loadtest.py --mode flare`：`/v1` 兼容层离线压测基线（假求解 router + 生产 `service.Handler`）；实测 3119.5 QPS / p99 4.99ms / 0 错 / PASS（`evidence/loadtest-6.10.0-flare.json`，验收线 ≥50 QPS）。
- 新增离线单测 `tests/test_bp21_tls_ab.py`（7 项：classify 判据表、Cookie 头回落、代理身份与脱敏、dry-run 不落盘、直连模式剥离环境代理、中断 conclusion 优先）；Python 用例 1503→1510。

## 复审（v6.10.0..HEAD，12 域 claude -p）

- r1..r4（accept 前）：service（delete 标记未落会话表、LRU 淘汰 proxy 绑定会话、在途计数按名非实例、destroy 弹活跃会话）、runtime-go（FingerprintReplayClient 丢 Timeout/CheckRedirect/Jar；tlsab 单请求契约）、scripts（`/solve` 未确认同出口、check_egress 子串匹配、TimeoutExpired 不落盘、evidence 未脱敏 proxy）、tests-core（切片缺 context）→ 逐轮修复，r4 聚合 PASS。
- accept #1/#2：scripts（多代理池任一匹配、KeyboardInterrupt 不在 except Exception、TRIGGER 判据过严）→ 修复后单域 PASS。
- accept #3：service（max-age truthiness、discard_if_empty 忽略 proxy、`/v1` 未调 `_log_internal`、`sess_was_new` 门控）、scripts（`cookie_header_from` 不回落顶层 `cf_clearance`、脱敏、conclusion 顺序、ja4、`--gap` 负数、缺离线单测）→ r9 修复（`9110b5e`）。
- r10（`ec8e009`）：bp21 直连模式环境代理 P1 + 4 条 P2（dry-run 落盘、BrokenPipe 误判、UnicodeEncodeError、loadtest shutdown 挂死）。
- accept #4：**聚合 PASS**——service / runtime-go / scripts / tests-core / tests-a / tests-b 六域实审全 PASS，其余 6 域空 diff SKIP；P2 若干（不阻塞，记录在 `evidence/code-review*.md`）。

## 验收

- 四类验收（accept #4）：UI 70/70（17 张，axe 0）/ 真实调用 46/46 / 真进程 E2E 40/40 / 独立复审聚合 PASS；`evidence/acceptance.json` overall=passed。
- `python run.py verify --skip-research-doctor`：pytest 1510 项（1502 passed / 8 skipped）/ solver 覆盖率 91.48%（70 模块门禁全过）/ validate-docs 13 处一致 / openapi 15 操作 / gates 26/26 / ruff E,F / Go vet+test 60 / findings 54 / e2e 40/40 / smoke / 卫生 / service-report 全过。
- 站点：本地门禁（content 24/24、build+CSP 17 HTML/18 hash、bundle 最大路由 144,249/155,000 B、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6 控件 0 失败、basepath 14 页 29 链 0 失败、ui-shots 132 张）→ 导出 `964911a` 部署 gh-pages `50ef8c5`；复审 r11 指出 2 条 P2（changelog 正文嵌压测数字、tests.go conditions 过简）→ `964911a` 修正 → 重新导出部署 → 线上 live-e2e 14 路由 / 39 视口 / axe 0 / failures=0、HTTP 矩阵 24/24 → 复审 r12 PASS（0 P0/P1/P2）→ `evidence/site-acceptance.json` 重签（code_sha `964911a` / gh-pages `50ef8c5`）。
- CI：`ci` 52610992347 @ `964911a` success、`ci` 52614085221 @ `487683d` success、`ci` 52617352772 @ `b56a1d2`（closeout）success、`site-ci` 52617522564（tag `v6.10.1`，workflow_dispatch @ `b56a1d2`）success；`site-ci` 52610992294 @ `964911a` 判红属预期（当时 `site-acceptance.json` 尚未重签）。Release：https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.10.1

## 回滚

- 功能回退：按需 `git revert <sha>`（`9110b5e` r9 修复、`ec8e009` r10 修复、`175e0e7` 版本锚点、`644ef66` accept #4 证据、`964911a` 站点 P2、`487683d` 站点轮证据），或整体回退到 v6.10.0。
- 站点：gh-pages 回退到 `5f52154`（导出 175e0e7）或 `abe0e0e`（v6.10.0 最终），或对旧 SHA 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据迁移、无数据库/配置格式变更；`/v1` 会话表为进程内内存态。
