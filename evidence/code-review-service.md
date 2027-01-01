# 独立代码复审

- generated_at: 2027-01-01T17:34:04
- duration_sec: 185.5
- diff_bytes: 12397
- untracked_included: (none)
- exit_code: 0

---

P1 | solver/service.py:3489 | `solution["status"]`/`headers`/`response` are still assigned only inside `if not only_cookies:`; for `request.post` the replay now runs even when `returnOnlyCookies=true` and produces a real `status`, which is then discarded (contradicting the new docstring "只省 response/headers") | client sends a login POST with `returnOnlyCookies=true`, target answers 403/500; the returned solution carries the pre-built placeholder (status 200 or absent), so the client treats the failed action as success and fails later with a confusing "no session" error | assign `solution["status"] = status` unconditionally in this block (keep only `headers`/`response` gated, or set `response=""`), so a failed POST is visible to the caller.
P2 | solver/service.py:3657 | the manual 307/308 POST re-issue builds `urllib.request.Request(newurl, ...)` without the `newurl.replace(" ", "%20")` normalization that `super().redirect_request` performs in CPython | target replies 307 with `Location: /search page` (raw space); `guard_hop` accepts the URL, then `http.client` raises `InvalidURL` (control character), surfacing an unnecessary TRANSPORT error envelope instead of following the redirect | normalize `newurl` identically to urllib before constructing the replacement `Request`.
P2 | solver/service.py:3369 | `postData` validation accepts the empty string (`payload.get("postData")` → `""` is not `None` and is a `str`), so a form POST with no fields is sent as a zero-length body and only fails at the target | a client builds `postData` from an empty form/search and gets a target 400/415 rather than the explicit "postData is not specified" error envelope the docstring promises | treat `post_data == ""` as missing (or explicitly document that an empty body is allowed).

VERDICT: FAIL
