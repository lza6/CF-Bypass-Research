# 独立代码复审

- generated_at: 2027-01-01T16:54:52
- duration_sec: 166.0
- diff_bytes: 10653
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | solver/service.py:3482 | `request.post` only sends `postData` inside the conditional `_flare_replay` pass, which the docstring states runs only when `returnOnlyCookies` is false; the solve stage is not given `method`/`post_data`, so it always does a GET | a client calls `request.post` with `returnOnlyCookies: true` (legal per the docstring and per upstream FlareSolverr) against a POST login/auth endpoint: the POST is never transmitted, `solution.cookies` (and the session store) contain only fresh cookies from a GET of the URL, and the login never runs; follow-up requests in the same session silently fail auth | when `method == "POST"`, run the replay (or pass method/postData into the solve stage) even if `returnOnlyCookies` is true — merge/return the POST response's set-cookies while omitting the body, matching upstream where the POST is actually executed by the browser.

P2 | solver/service.py:3373 | Non-string `postData` raises a Chinese-language message inside an otherwise all-English FlareSolverr-compatible error envelope (all sibling errors such as `postData is not specified`, `The session doesn't exist.` are English) | clients/log aggregators that surface `message` to operators get a mixed-language error on a public compat endpoint, and any client matching upstream English wording won't recognize it | use an English message consistent with the rest of the `/v1` error surface (e.g. `postData must be a string (application/x-www-form-urlencoded)`).

VERDICT: FAIL
