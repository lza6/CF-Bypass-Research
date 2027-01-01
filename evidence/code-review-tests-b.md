# 独立代码复审

- generated_at: 2027-01-01T20:11:32
- duration_sec: 93.6
- diff_bytes: 13115
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_flaresolverr_compat.py:483 | `post_target`'s `do_POST` only exercises same-host redirects; the existing `test_request_get_redirect_cross_host_drops_cookie` has no POST counterpart, so a regression where 307/308 replay forwards `postData` and cookies to a different host is invisible | if the replay follows a cross-host 307/308 and keeps `Cookie`/body, all new POST tests still pass because `Location` is always relative (`/posted`, `/after302`) | add a second local server and a `Location: http://127.0.0.1:<other>/posted` case asserting the body/cookies are dropped (or re-solved) on host change

P2 | tests/test_flaresolverr_compat.py:1236 | The 301/302/303/307/308 cases never assert how many times the protected-target solve ran, and `post_target.do_GET` returns `__cf_bm` on every path including the redirect landing page (`/after302`) | if the implementation re-probed/re-solved after the redirect hop, `posts`/`gets` assertions would still hold, so a duplicated solve would pass silently | spy on `solver.solve` in `test_request_post_redirect_semantics` and assert it was called exactly once per request

P2 | tests/test_flaresolverr_compat.py:465 | `do_GET` in `post_target` never reads or rejects a request body; the probe GET is therefore not checked to be body-free | if `postData` were accidentally attached to the initial probe GET (leaking the form body before any challenge is solved), the test would still pass and the unread body could even desync a keep-alive connection | record `Content-Length` in `do_GET` and assert it is absent/`0` for the probe and redirect GETs

P2 | tests/test_flaresolverr_compat.py:1310 | The `spy` monkeypatch returns a stub `{"user_agent": "", "cookie_list": []}` while the real `solve` shape is not verified; the docstring claims the count assertion does not rely on exception propagation | if the production path changes to call `solve` before replay, the failure surfaces as an internal error/500 from the handler rather than the intended `assert solved == []`, producing a misleading diff diagnosis | make `spy` raise `AssertionError("solve must not be called for unprotected target")` so the failure is always attributed to the intended assertion

VERDICT: PASS
