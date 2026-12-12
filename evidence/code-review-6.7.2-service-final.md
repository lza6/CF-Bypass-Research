# 独立代码复审

- generated_at: 2026-12-12T18:16:46
- duration_sec: 283.7
- diff_bytes: 15588
- untracked_included: (none)
- exit_code: 0

---

P1 | solver/cfsolve_backend.py:232 | 新的多行早退分支位于所有结构化映射之前：只要 `len(lines) > 1` 且没有行首 `error:`，就直接返回“异常退出”，下面 `"without a challenge page"` / `"no .cf-turnstile container"` / Config 等分支再也看不到这类输出 | 该分支的注释自己说明“后者是真实 stderr（steamdb/udemy/quora 对该 persona 不弹挑战）”——这类浏览器 stderr 通常伴随多行进度输出且不以 `Error:` 开头，现在会被报成“cfsolve 崩溃且无结构化错误”，hint 让运维去查崩溃/被杀，完全掩盖“目标站未弹挑战 / profile 配置错”的真实结论（原代码正是靠全文匹配来处理这种无前缀 stderr 的） | 把这个兜底 return 移到具体文本判定之后，或仅当文本不含这些已知标记时才走兜底；并补一条“多行进度输出 + no .cf-turnstile container”的回归用例
P2 | solver/challenges.py:120 | docstring 声称纯数字 Turnstile 错误码（如 300030）都属于配置类，但实现只有在 `"err:"` 前缀下才按数字判定；裸 `"300030"` 或 `"Error: 300030"` 都会返回 False | error-callback 直接给出裸错误码时（Turnstile 文档格式就是纯数字），失败被当作瞬态（UNSOLVED 默认 retryable=True），对 sitekey/域这种不可恢复的配置错反复重试并持续消耗代理/额度 | strip 后先判 `low.isdigit()` 即为配置错，并统一识别 `err:`/`error:` 前缀；补裸数字与前缀不一致的用例
P2 | solver/challenges.py:117 | `_CONFIG_HINTS` 里的 `"domain"` 太宽，会被瞬态 DNS/网络错误文本命中 | 例如 `"ERR: dns lookup failed for domain example.com"` 会被判为配置错 → `retryable=False`，真实网络抖动被标成不可重试，调度器不再重试 | 换成更具体的短语（`invalid domain` / `domain not allowed`），或在匹配前先排除 `dns`/`network`/`timeout` 一类瞬态关键词

VERDICT: FAIL
