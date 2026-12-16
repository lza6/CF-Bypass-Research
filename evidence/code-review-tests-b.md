# 独立代码复审

- generated_at: 2026-12-16T21:45:37
- duration_sec: 303.4
- diff_bytes: 16722
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_multicaptcha.py:688 | `test_http_solve_post_fetch_private_host_blocked` only asserts `status == 400`; it never verifies the error came from the SSRF guard or that the solver was not invoked. | If the `check_target` call for `post_fetch` is removed, a solver/config/other validation failure can still produce 400 and this test stays green. | Assert the error contains the restricted-target message and install/record a fake solver asserting it was not called, as the route-auto test does.
P2 | tests/test_multicaptcha.py:786 | `test_http_solve_verify_url_and_page_url_private_host_blocked` has the same weak 400-only assertion for `verify_url`/`page_url`. | If `turnstile_x` rejects `page_url` without `real_page` or rejects the field for another reason, the test passes even with the SSRF check missing. | Assert the error reason and that the solver is not called; add a positive control proving the field is otherwise accepted.
P2 | tests/test_multicaptcha.py:107 | `test_non_string_type_or_want_rejected_as_400` accepts any `INVALID_REQUEST`; `{"want": ["datadome"]}` also omits `type`, so it can pass from the missing-type error before `want` type validation is exercised. | Removing the non-string `want` guard still leaves this case green if absent `type` is rejected first. | Use a valid `type`/URL with a malformed `want` (e.g. `{"type":"datadome","url":"https://a.test/","want":["hcaptcha"]}` and `{"want":{"x":1}}`) and assert the error mentions `want`.
P2 | tests/test_multicaptcha.py:721 | `test_http_solve_verify_payload_must_be_object` only asserts `status == 400 and body.get("error")`, not that the failure is about `verify_payload`. | Another validation failure for the same request (e.g. `verify_url` rejected for `turnstile_x`) would satisfy the test even if the payload type check were removed. | Assert `"verify_payload"` appears in `body["error"]` and that the solver was not called.
P2 | tests/test_multicaptcha.py:98 | The new arkose `page_url` contract is covered only at validation level; no test verifies `page_url` is actually passed as the origin or that a private `page_url` reaches `check_target` and is rejected before solving. | A regression where the arkose solver ignores `page_url` or bypasses `check_target` for it would leave all added tests passing. | Add an arkose-with-`page_url` solver test asserting the effective URL/origin, plus a private `page_url` HTTP test asserting 400 and no solver call.

VERDICT: PASS
