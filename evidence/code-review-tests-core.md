# 独立代码复审

- generated_at: 2026-12-29T20:24:14
- duration_sec: 76.2
- diff_bytes: 2414
- untracked_included: (none)
- exit_code: 0

---

P1 | tests/test_service.py:1138 | The new assertions require `service.INTERNAL_ERROR_COPY` in the `service` module and error responses carrying both `error` and `request_id`; the working-tree diff contains only tests, and the previously asserted contract was a `hint` field. | If `service.py` was not updated in the same change, both tests fail with `AttributeError`/`KeyError`; if the service was changed outside this diff, the tests validate unreviewed code and the OpenAPI/UI contract for `error`/`request_id` has no matching change here. | Land the product-side change (constant, response fields, removal of detail from `hint`, docs) together with the tests, or assert only fields the current service already emits.

P2 | tests/test_service.py:1139 | The leak check only searches for the literal substrings `"boom-detect"`/`"boom-solve"`; any other leaked detail (exception class name `RuntimeError`, `Traceback`, file path, or leftover `hint` text) would still pass. | A response body containing `"RuntimeError"` or a stack frame but not the message string satisfies the test while violating the D-10 no-detail rule. | Assert the exact set of response keys or additionally assert `"RuntimeError"`, `"Traceback"`, and `"hint"` are absent.

P2 | tests/test_service.py:1148 | The `/detect` test uses `body.get("request_id")` inside the equality check, so a missing `request_id` silently becomes `None` and fails as a log/response mismatch rather than a missing-field error; the `/solve` test asserts presence explicitly. | Operator debugging the failure is pointed at log correlation instead of the actual contract break (absent `request_id`). | Add `assert body.get("request_id")` before the equality check, matching the `/solve` test.

P2 | tests/test_service.py:1166 | The updated tests stop asserting anything about the legacy `hint` field, so a response that keeps returning `hint` (with old `req_id`/`internal` copy) alongside the new `error` field passes. | Two overlapping error channels persist; clients/UI may continue reading `hint`, and the contract silently drifts. | Either assert `"hint" not in body` or explicitly document/assert the deprecation in the response schema.

VERDICT: FAIL
