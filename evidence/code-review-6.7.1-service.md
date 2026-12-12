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
