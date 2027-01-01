# 独立代码复审

- generated_at: 2027-01-01T20:06:11
- duration_sec: 505.6
- diff_bytes: 12867
- untracked_included: (none)
- exit_code: 0

---

## Review Findings

**P0: none**

**P1: none**

**P2**

`P2 | solver/service.py:3656 | The manual 307/308 continuation is only reachable if the base `HTTPRedirectHandler` dispatches `http_error_308` to `http_error_302`; CPython's stdlib aliases only 301/303/307 to `http_error_302` in several versions (the `308` in `redirect_request`'s allowed-code tuple does not by itself register a handler). The diff's docstring/comments ("urllib 只对 GET/HEAD 跟 307/308") and the `code in (307, 308)` branch assume otherwise, and no alias or test in this diff pins that assumption. | A `request.post` to a URL that answers `308 Permanent Redirect` on a Python build without `http_error_308` never reaches this branch; the `308` surfaces as an `HTTPError` that `_flare_replay` reports as the solution status, so the POST is never replayed at the `Location` target (the one redirect code that must preserve method+body). | Add `http_error_308 = http_error_302` to `_GuardedRedirect` (or otherwise dispatch 308 explicitly), and cover a 308-on-POST redirect in the /v1 tests.`

`P2 | solver/service.py:3703 | `_flare_replay(..., method="POST")` encodes `(post_data or "").encode("utf-8")`, so a caller that omits `post_data` while passing `method="POST"` silently issues an empty-body POST. The "postData is required" contract is enforced only in `_flare_request`, not at the helper that actually sends the request. | A future call site (or a test invoking `_flare_replay` directly with `method="POST"`) sends an unintended empty form POST to the target instead of getting the documented error envelope. | Reject `post_data is None` when `method == "POST"` inside `_flare_replay` (or make `post_data` a required argument for POST) so the invariant is local to the sending function.`

VERDICT: PASS
