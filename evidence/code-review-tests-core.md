# 独立代码复审

- generated_at: 2026-12-29T23:27:14
- duration_sec: 76.7
- diff_bytes: 3025
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_service.py:1174 | The `/solve` internal-error test hard-codes the exact user-facing hint literal instead of referencing a production constant; the previous assertion intentionally allowed variants. | Any harmless copy edit or interpolation of the actual `request_id` into the hint makes CI fail even though behavior is correct, masking real regressions. | Export a `HINT` constant alongside `INTERNAL_ERROR_COPY` or assert structural properties (contains `internal`/`req_id`, excludes exception details) rather than exact equality.
P2 | tests/test_service.py:1142 | The `/detect` test asserts that `hint` is absent while the `/solve` test requires a `hint`, codifying inconsistent internal-error payloads despite the comment claiming “口径统一”. | Clients cannot rely on a stable error schema across endpoints, and adding a benign hint to `/detect` later will break this test. | Decide and document one internal-error schema for both endpoints; assert the shared contract/constant consistently in both tests.
VERDICT: PASS
