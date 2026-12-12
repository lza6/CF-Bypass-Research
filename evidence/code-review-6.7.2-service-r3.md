# 独立代码复审

- generated_at: 2026-12-12T18:36:15
- duration_sec: 843.2
- diff_bytes: 17821
- untracked_included: (none)
- exit_code: 0

---

## Findings

P1 | solver/challenges.py:134 | `widget_error_is_config` treats *any* bare numeric Turnstile client code as a sitekey/domain configuration error (`low.isdigit() → True`). Turnstile's documented client codes include transient ones — 110200 "Unknown error", 110600/110610/110620 "Challenge timed out", 1200xx expiry codes — not just 300xxx sitekey/domain codes. Callers use `retryable=False if widget_error_is_config(...) else None`, so a transient challenge timeout is now marked non-retryable and the hint tells the operator to re-check sitekey/domain. | A Turnstile widget fires `error-callback` with code `110600` after a slow load; service raises `UNSOLVED` with `retryable=False` and "确认 sitekey 与目标域匹配", so the job is never retried and the operator chases a misconfiguration that does not exist. The new test `("ERR:110200", True)` in tests/test_challenges.py enshrines this wrong expectation. | Only map known config codes (300xxx) and config text to non-retryable; map known transient codes (1102xx/1105xx/1106xx/1200xx) to retryable/None; keep unknown text on the default.

P2 | solver/cfsolve_backend.py:253 | Dropping the `"unsupported"` keyword from the `UNSOLVED`/Unsupported branch is unnecessary (the TRANSPORT check is now *before* it, so "tls error: unsupported protocol version" already maps to TRANSPORT) and it loses classification for genuine unsupported errors. | `Error: unsupported challenge type` no longer matches any branch (`structured=True` skips the crash fallback), so it degrades to the generic `cfsolve 失败（exit=1）` message with no "升级 cfsolve / 换浏览器后端" hint; the actionable hint disappears. | Re-add `or "unsupported" in low` to the Unsupported branch — the earlier TRANSPORT check already protects the TLS case.

P2 | solver/cfsolve_backend.py:270 | The new "no structured error" fallback sets `retryable=False` for what it itself describes as a crash/kill. OOM kills, watchdog SIGKILLs, and transient orchestration deaths are the most retryable failure mode there is, and a real challenge cfsolve aborted mid-orchestration also lands here. | cfsolve is killed by the OOM killer right after printing the progress lines; classify returns `UNSOLVED`, `retryable=False`, so the request is never retried even though a second run would likely succeed, and the message asserts "这不是目标站的防护结论" while the retry flag says otherwise. | Return `retryable=True` (or a dedicated transient code) for this branch, keeping the "check stderr for crash/kill" hint.

P2 | tests/test_multicaptcha.py:137 | `test_verify_dispatch_arguments_bind_to_real_signatures` only calls `inspect.signature(...).bind(...)`, which succeeds for any callee whose signature ends in `**kwargs`. It therefore cannot prove that the newly added `timeout_s=deadline` is actually honored by `solve_and_verify`. | If `solve_and_verify(sitekey, verify_url, payload, *args, **kwargs)` swallows `timeout_s`, the test stays green while the `verify_url` solve runs with its own default and can exceed the request deadline (client timeout / worker slot held). | Assert `"timeout_s" in inspect.signature(fn).parameters` (with no `**kwargs` escape hatch) or call the function with an injected clock/timeout to prove the deadline is passed through.
