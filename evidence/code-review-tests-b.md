# 独立代码复审

- generated_at: 2027-01-01T17:38:20
- duration_sec: 157.9
- diff_bytes: 11233
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_flaresolverr_compat.py:1202 | `test_request_post_replays_form_body_with_same_ua_and_cookie` 只使用纯 ASCII 的 postData，未覆盖 UTF-8 或多字节表单体。fixture 的 `do_POST` 按 `Content-Length` 指定的字节数读取请求体，再按 UTF-8 解码；如果回放实现按字符数而不是字节数计算 `Content-Length`（或者使用错误的编码），非 ASCII 表单体就可能被截断或损坏，而现有测试仍会全部通过 | 示例：`q=中文` 这类表单值进入回放后，服务端只会读到截断后的 body，但当前测试不会失败 | 建议增加一个 UTF-8 postData 用例，断言原始字节、`Content-Length` 和响应中的回显完全一致

P2 | tests/test_flaresolverr_compat.py:1234 | 测试 docstring 宣称“301/302/303 改 GET 丢 body”，但实现只测试了 302 和 307/308，301 与 303 分支完全没有执行 | 如果 303 分支错误地保留 POST/body，或者 301 分支被处理成保方法，现有测试发现不了 | 改为参数化测试 301/302/303，分别断言落点为 GET、body 不再重发，并且 `gets[-1]` 是目标路径

P2 | tests/test_flaresolverr_compat.py:1222 | 对 POST 重定向的测试全是同主机测试；GET 已有跨主机时丢弃 cookie 的测试，但 POST 在 307/308 保方法、保 body 时没有跨源用例，未验证 `cf_clearance` 和表单 body 不会随 307 泄露到另一主机，也未验证回放重定向会经过私有目标 SSRF 守卫 | 如果重定向处理在跨源时未清除 Cookie，就会把 clearance 和表单内容发给第三方，而现有测试不会失败 | 增加第二个本地服务作为跨源落点，断言 307/308 跨源后 cookie 头被剥离、body 不透传，并增加跨源到 127.0.0.1 被守卫拒绝的用例

P2 | tests/test_flaresolverr_compat.py:1263 | 无防护目标测试通过让 monkeypatched `solve` 抛 `AssertionError` 来证明“未求解”，但 `AssertionError` 继承自 `Exception`；如果兼容层用宽泛的 `except Exception` 包裹求解并回退到直接回放，异常会被吞掉，测试仍会得到 200 并通过，形成假阴性；而且没有统计调用次数 | 如果某次重构让无防护路径先调用 `solve`、异常后再回放，测试仍会通过，掩盖了额外求解的开销与副作用 | 在 `boom` 内向记录列表追加调用，或设置标志位，请求完成后断言该列表为空；不要只依赖异常传播

P2 | tests/test_flaresolverr_compat.py:1214 | POST 重定向缺少两类失败模式测试：一是 307 自指或环（保方法重发时比 GET 更容易造成循环），二是回放阶段遇到连接重置或目标返回 5xx 时的错误信封行为；现有用例只覆盖成功路径 | 如果重定向环处理没有上限，或者回放连接失败时抛出未处理异常或返回形状错误的信封，这些测试都不会覆盖，并可能误导运维 | 增加一个会 307 自指的端点以断言跳数上限和错误信封，再增加一个关闭连接或返回 500 的 POST 端点和 5xx 直通用例，断言返回 `status: error` 的信封形状以及没有部分写入的 cookie

VERDICT: PASS
