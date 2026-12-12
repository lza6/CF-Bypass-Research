# 独立代码复审

- generated_at: 2026-12-12T18:02:26
- duration_sec: 359.3
- diff_bytes: 35951
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | solver/multicaptcha.py:262 | `solve_turnstile_realpage(..., timeout_s=deadline)` (and the hcaptcha branch at :271) passes `_dispatch`'s absolute deadline where a duration is expected — the parameter name plus the `mark_start`/`_t0_of` monotonic bookkeeping imply `deadline = t0 + timeout` | the realpage solvers then receive `timeout_s ≈ time.monotonic()` (~1.7e6 s): their own goto/wait deadlines never fire, so a hung/blocked page is only stopped by the outer `wait_for` cancellation, which skips solver cleanup (page/session left open) and surfaces a generic timeout instead of the classified failure | compute `remaining = max(0.0, deadline - time.monotonic())` (or pass the original `timeout_s`) and assert the value in `test_turnstile_x_real_page_uses_realpage_solver`.

P2 | solver/errors.py:84 | `ErrorCode.UNAUTHORIZED` is listed twice in `RETRYABLE_BY_CODE` | the duplicate hides which entry is authoritative and defeats exhaustiveness tooling; a future `ErrorCode` added without an entry will silently default to `False` | remove the duplicate and add a test that iterates `ErrorCode` and asserts every member is present exactly once.

P2 | solver/cfsolve_backend.py:245 | `"unsupported" in low` is matched before the TRANSPORT branch, so network-layer text such as `Error: tls error: unsupported protocol version` is classified as UNSOLVED/"Unsupported", `retryable=False`, hint "升级 cfsolve" | a transient TLS/握手 failure misleads the operator into upgrading the binary and suppresses the retry that would have succeeded | match only the real Unsupported Display strings (`page has no`, `no embedded program`) or move the `tls`/`connection`/`network` keywords ahead of it.

P2 | tests/test_multicaptcha.py:270 | the new dispatch tests stub `captchas.*.solve` with `async def f(*a, **k)`, so the six positional arguments fed to `solve_and_verify` and the kwarg names fed to `solve_turnstile_realpage`/`solve_hcaptcha_realpage` are never checked against the real signatures | a positional-order or kwarg-name mismatch in the real solver (e.g. `verify_url`/`page_url` swapped, or an unexpected keyword) passes CI and only fails in production | add one contract test that imports the real modules and binds the arguments with `inspect.signature(...).bind(...)`.

P2 | solver/multicaptcha.py:125 | `_normalize` now returns `solved: true` with a non-null `error` when `verify_success` is false, overloading `error` with two meanings | callers that key on `solved` submit a token the target already rejected, while callers that key on `error` count a harvested token as a failure — there is no documented rule which wins | expose an explicit `verified: false` / `error_code` field and state the precedence in `docs/API.md` instead of reusing `error`.

P2 | solver/errors.py:78 | because `UNSOLVED` now defaults to `retryable=True`, every existing `SolveError(ErrorCode.UNSOLVED, ...)` raise site not touched by this diff advertises retryability — including permanent cases such as sitekey/domain mismatch in the main path | a client that auto-retries on `retryable` loops forever on a request that can never succeed | audit the main-path `UNSOLVED` raise sites (sitekey/token-field/config checks) and set `retryable=False` on the permanent ones, keeping the default only for the genuinely transient ones.

VERDICT: FAIL
