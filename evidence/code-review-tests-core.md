# 独立代码复审

- generated_at: 2026-12-29T22:10:53
- duration_sec: 131.4
- diff_bytes: 3025
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_service.py:1142 | The two tests lock in divergent error envelopes for the same internal-error class: `/solve` must carry `hint`, `/detect` must not, while the comment claims "口径统一". | Clients/OpenAPI handling an optional `hint` render no log pointer for `/detect`; anyone later unifying the payload must break these tests first. | Build both endpoints' error payloads through one builder with an identical key set (both include `hint` or neither) and assert the same keys in both tests.

P2 | tests/test_service.py:1174 | The `/solve` test compares `hint` against a duplicated Chinese literal while `error` uses `service.INTERNAL_ERROR_COPY`. | Any copy edit in `solver/service.py` causes an unrelated logging test failure or drift; the test and production string can diverge silently. | Export the hint copy as a constant (e.g. `service.INTERNAL_ERROR_HINT`) and assert against it, as already done for `INTERNAL_ERROR_COPY`.

P2 | tests/test_service.py:1138 | Contract says the response header `X-Request-Id` carries the same id as the body, but the new assertions only compare body `request_id` to the log `req_id`; the header is never checked. | A regression where `_send` generates/mangles the header id while body and log still agree passes these tests, misleading operators who correlate by header. | Extend `_post` to return headers (or add a helper) and assert `headers["X-Request-Id"] == body["request_id"]` in both tests.

VERDICT: PASS
