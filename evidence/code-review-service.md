# 独立代码复审

- generated_at: 2026-12-30T08:31:14
- duration_sec: 50.7
- diff_bytes: 1262
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/service.py:3411 | Enabling the pre-probe for `returnOnlyCookies` makes every no-proxy cookie-only request issue an extra GET to the caller-supplied URL before the real request; the probe response is only used for routing and its cookies/headers are discarded. | For one-time/signed URLs or rate-limited targets, the probe can consume the token/quota so the subsequent cookie fetch fails even though the site has no challenge; a GET probe is also not equivalent to a POST request with a body. | Reuse the probe response (including `Set-Cookie`) when `no_challenge` is true for `only_cookies`, or restrict probing to safe/idempotent cases and document the extra request.

P2 | solver/service.py:3411 | No test is added for the newly enabled `returnOnlyCookies` probe branch; existing coverage (per context) targets page-return and auth behavior. | A regression in response shape (returning a page body instead of `solution.cookies`), or in timeout accounting after `probe_spent`, would not be caught. | Add no-proxy `returnOnlyCookies` cases: no-challenge asserting cookies and no solver invocation, and challenge asserting the solve path.

VERDICT: PASS
