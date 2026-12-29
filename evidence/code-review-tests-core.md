# 独立代码复审

- generated_at: 2026-12-29T18:02:35
- duration_sec: 71.3
- diff_bytes: 1244
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_service.py:1138 | New assertion hardcodes the external copy literal `"Internal error"` in two independent tests (1138 and 1164) with no shared constant in the diff | If the copy is later changed or localized, both tests fail with no indication of which literal is authoritative, and a divergence between `/detect` and `/solve` wording (D-10 says fixed copy) would pass unnoticed because each test hardcodes its own string | Export a single constant from the service module (e.g. `INTERNAL_ERROR_COPY`) and import it into the service and both tests so the contract has one source of truth.

P2 | tests/test_service.py:1138 | The `/detect` test pins only `body["error"]`, so it does not prove the exception detail is absent from the rest of the response payload | An implementation that returns `error="Internal error"` but leaks `str(exc)` into `hint` or another field would pass this test; the only other check is that `/logs` contains no `"Traceback"` | Monkeypatch the handler to raise an exception carrying a unique marker string and assert the marker does not appear in the serialized body (mirroring the `hint` assertion already present in the `/solve` test).

P2 | tests/test_service.py:1164 | The adjacent `/solve` assertion is a disjunction (`"req_id" in hint or "internal" in hint`), which the newly added `error` check does not compensate for | A response whose `hint` is just `"internal"` with no correlation id satisfies the test, so an operator-visible failure that omits `req_id` is never caught — contradicting the test's own name ("logged with req_id") and the req_id logging intent | Tighten to assert the actual req_id value returned/logged appears in `hint`, or check `hint` contains both the fixed copy and the correlation id.

VERDICT: PASS
