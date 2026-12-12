# 独立代码复审

- generated_at: 2026-12-12T17:40:44
- duration_sec: 377.2
- diff_bytes: 35823
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | solver/multicaptcha.py:122 | `verify_success is False` still returns `solved: true`; the only failure signal is a free-text `error` field | With `verify_url`, a token the target already rejected is returned as a success (`solved:true` → `ok:true`), so automation that reads `solved` submits a dead token and only sees the problem in logs — exactly the "只看 solved 的调用方" case the new comment admits | Set `solved=false` (or a dedicated `verify_ok=false` that the top-level status honors) when `verify_success is False`, and keep the existing error text as the reason; also keep the verify reason in the `solved=False` branch instead of overwriting it with `"no product harvested"`.

P2 | solver/errors.py:80 | `RETRYABLE_BY_CODE` repeats `ErrorCode.UNAUTHORIZED: False` and relies on `.get(code, False)` for any code not listed | Copy/paste duplicates hide a missing entry; a future transient code that is forgotten silently becomes non-retryable for every raise site that doesn't override it | Deduplicate and add a test asserting `set(RETRYABLE_BY_CODE) == set(ErrorCode.__members__.values())`.

P2 | solver/cfsolve_backend.py:256 | The old broad `"connect"` match was narrowed to `"connection"` (plus a fixed list), so bare transport wording no longer classifies as transport | An stderr such as `Error: failed to connect to 1.2.3.4:443` (no "connection"/"network"/"dns" substring) falls through to the default `unsolved, retryable=False`, reporting a transient network failure as permanent | Keep `"connect"` (or match `"connect error"`/`"failed to connect"`) and add param cases for these variants.

P2 | solver/multicaptcha.py:455 | The new `verify_url`/`page_url`/`post_fetch` shape+SSRF checks run for every compat request, including routes (`want=clearance`, other vendors) where those fields are never consumed | A client that already sends a stray `post_fetch` (e.g. list of strings, or relative URLs) on a non-multicaptcha request previously succeeded and now gets 400, a compatibility regression | Gate the sub-URL validation on the request actually routing to `handle_compat_bypass`'s multicaptcha path, or skip fields not used by the selected route.

P2 | solver/multicaptcha.py:258 | The `verify_url` branch calls `solve_and_verify` without the `timeout_s=deadline` that both `real_page` branches pass | A hung verify POST runs until the outer grace period instead of the caller's `timeout`, so the request overshoots its advertised deadline | Pass `timeout_s=deadline` through `solve_and_verify` (or document/explicitly cap it) so all three branches honor the same budget.

P2 | tests/test_multicaptcha.py:261 | Dispatch tests fully monkeypatch `captchas.turnstile.solve` / `captchas.hcaptcha.solve`; nothing verifies the real modules export `solve_and_verify`, `solve_turnstile_realpage`, `solve_hcaptcha_realpage` | If any of those names is absent from the real modules, every `turnstile_x`/`hcaptcha` request raises `ImportError` at dispatch time (500) while the entire suite stays green | Add one unmocked smoke test that imports the real modules and asserts the symbols exist (or use `importlib.util.find_spec` + `getattr`), rather than only fake modules.

VERDICT: FAIL
