# 独立代码复审

- generated_at: 2026-12-14T09:30:52
- duration_sec: 96.4
- diff_bytes: 1564
- untracked_included: (none)
- exit_code: 0

---

**P2 | solver/service.py:2902 | New guard's failure mode is unverified: `mc_validate_sub_urls` is invoked in a block whose error handling was written around `mc_validate_request`, so a differently-typed exception (ValueError vs. the handler's custom validation error) will not be mapped to the same 4xx | a `route=auto` request with a malformed sub-URL produces a traceback / generic 500 or connection reset instead of the rejection copy the bypass path returns, misleading operators into thinking the service is broken | catch the exact exception `validate_sub_urls` raises and map it to the same 400 response used on the bypass path, or factor the two validations into one helper both entries call.**

**P2 | solver/service.py:2902 | No test covers the newly-gated `route=auto` entry point; the guard is only exercised on the bypass path | a later refactor that reorders/removes this line reopens sub-URL SSRF on the second entry with no failing test to catch it | add a case that posts `route=auto` with a sub-URL resolving to `127.0.0.1`/link-local/RFC1918 and asserts rejection, mirroring the existing bypass-path test.**

**P2 | solver/service.py:2900 | `mc_body.setdefault("url", url)` lets the body's `url` differ from the request target that `_entry_for(_host_of(url))` uses, and the sub-URL guard validates relative sub-URLs against `mc_body["url"]`, so the validated document and the exit-selection host can diverge | a request whose body carries a different `url` than the routing target gets sub-URLs resolved/checked against one document while the sticky exit is chosen for another, yielding the wrong egress or a check on something other than what is solved | normalize in one place (`mc_body["url"] = url`, or validate the post-resolution document) so guard, exit selection, and solve all operate on the same target.**

P0: none
P1: none

VERDICT: PASS
