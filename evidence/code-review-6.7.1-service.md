# 独立代码复审（v6.7.1 发布 diff）— 第 1 轮

- 审查通道：独立 reviewer 子代理（只读）+ 主控逐条回源复核。`scripts/review_diff.py` 的 `claude -p` 通道在本会话两次超时（30 min / 15 min），未产出报告——按项目惯例如实记录，不以子代理冒充该通道。
- 审查对象：`d76119a`（万盾嫁接层契约 + cfsolve 错误映射 + retryable）及后续修复。
- 结论：**Request Changes**（2 个阻塞、4 个必需、4 个建议）。

## 阻塞项（已修复）

1. `classify()` 的 `Rejected`/`Config`/`Network` 判据在 cfsolve 源码里不存在（真实 stderr 是 Display 文案）。修复：改为 `vendor/cfsolve/src` 中的真实文案——Rejected = `; response saved` / `without the page` / `challenge did not complete`；Config = `reading fingerprint` / `reading stored answers` / `no numeric \`hardwareConcurrency\`` / `renders no widget`；Network = `timed out` / `dns` / `tls` / `connection` / `unexpected eof` / `reset by peer`。
2. 测试用不可达文案（`Rejected { .. }`、`invalid profile`）固化死判据。修复：`tests/test_cfsolve_errors.py` 全部换成源码/证据里的真实文案，共 12 组参数化 + 3 组契约用例。

## 必需项

3. `verify_url` / `page_url` 的 SSRF 分支无测试 → 新增 `test_http_solve_verify_url_and_page_url_private_host_blocked`（400）。
4. token 拿到但站点 verify 拒收时仍 `solved:true` 且无说明 → `captchas/turnstile/solve.py` 的 route 路径补 `verify_success`（status 200 且无 error codes）；`solver/multicaptcha._normalize` 在 `verify_success is False` 时写入可行动的 `error`；新增单测 `test_normalize_flags_verify_rejection_even_with_token`。
5. verify 模式静默忽略 `pre_actions`/`post_fetch` → `docs/API.md` 写明三条路径优先级与 pre/post 仅对 real_page 生效。
6. `hcaptcha` 的 invisible 优先于 real_page 与 turnstile_x 顺序不同 → 同一条文档写明，不擅自改上游语义。
7. （建议转必需）畸形 `post_fetch`（非 dict/缺 url）执行期 KeyError→500 → `solver/multicaptcha` 参数期 400；新增 `test_http_solve_post_fetch_malformed_is_400`。
8. Go `Retryable` 字段无测试 → 新增 `TestAPIErrorCarriesRetryable`。

## 建议项（已处理）

- `errors.py` 的 413/400 注释口径统一（"缩小/拆分请求体后可重试" vs "参数错需改正后重新发起"）。

## 未采纳 / 记录

- cfsolve 二进制无法在本机构建，以上映射基于 `vendor/cfsolve` 源码 + Rust std 打印行为 + 历史证据；真实二进制 stderr 未复现。下一次真机批次应抓一条真实 stderr 校准。
- `Sink` 变体（写 artifact 失败）无稳定文案，落 default `unsolved` 且不可重试——已在 `classify` docstring 说明回退语义。

## 复验

- `tests/test_cfsolve_errors.py` 15 passed；`tests/test_multicaptcha.py` 125 passed（含新增 3 条）；`go test ./...` ok（59 Test）。
- 全量 pytest 与 verify 结果见 `evidence/release-6.7.1.json`。

---

# 独立代码复审 — 第 2 轮（`claude -p` 通道，复验第 1 轮修复前的 diff）

- 通道：`claude -p`（本次成功返回，耗时约 30 分钟）。
- 结论：**FAIL**，1 个阻塞（新引入误判）+ 3 个中等 + 1 个低。主控逐条回源复核后全部成立。

## 阻塞：Challenged 判据命中进度行

cfsolve 求解前会往 stderr 打进度行 `… answered HTTP 403 Forbidden with a challenge page; running its orchestrator`（实测证据 `plans/证据/r3-stage2-20261110/run1.stderr.txt:1`）。`classify()` 吃整段 stderr，任何"过了挑战页之后才失败"（Rejected、无 cookie、VM 挂死）都会先命中 Challenged 并返回 `retryable=True`。
修复：只看最后一条**行首** `Error:` 之后的内容（不能用 `rfind("error:")`——消息本身可能含 `dns error:`）；Challenged 改为 `retryable=False`（原样重试必然再拿到挑战页）。新增 3 条生产形态多行 stderr 用例。

## 中等

1. `page has no .cf-turnstile container` 被归 Unsupported，与 `docs/纯协议-cfsolve.md:154` 的结论（"不是失败，是没有可解的挑战"）相反 → 归 NotChallenged。
2. `service.py` 的 `widget_error` 是页面 error-callback 的任意文本（也承载网络/超时） → 仅当文本可识别为配置错（sitekey/domain/not allowed…）才 `retryable=False`，否则交给默认值。
3. `retryable` 语义自相矛盾（Challenged hint 说重试无意义却给 True；Blocked hint 说换出口却给 False） → 定义钉死为"**不改请求、不换环境，原样再发是否可能成功**"：Challenged/Blocked/413 均 False，写进 `docs/API.md` 与 `errors.py` 注释。

## 低

后端契约违规三处（`backends.py` 两处 want 不符/缺产物、`service.py` 拒绝写入缓存）漏标永久失败 → 显式 `retryable=False`。

## 复验

`tests/test_cfsolve_errors.py` 17 条（含 3 条多行 stderr）；`tests/test_strategies.py` 通过；全量 pytest 见 `evidence/release-6.7.1.json`。
