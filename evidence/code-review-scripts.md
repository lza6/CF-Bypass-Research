# 独立代码复审

- generated_at: 2027-01-01T20:09:57
- duration_sec: 115.7
- diff_bytes: 5744
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | scripts/e2e_flare_v1.py:77 | `do_POST` parses `int(self.headers.get("Content-Length") or 0)` with no validation and assumes a non-chunked body | if the service ever sends the form body with `Transfer-Encoding: chunked` or a malformed `Content-Length`, the handler thread raises `ValueError` (connection closed with no HTTP response, client reports a generic connection error) or reads 0 bytes so the target echoes `posted:` empty and V13 fails for an unrelated reason | catch the parse error, respond `400`, and read chunked bodies (or assert the service always sets `Content-Length` before relying on it).

P2 | scripts/e2e_flare_v1.py:266 | V13 only asserts membership `"POST /search" in target.hits` and checks the last `Content-Type`, so a duplicate replay is invisible | if the probe/skip-solve path posts the form body twice (a real double-submit risk for a non-idempotent `request.post`), `hits` contains two `"POST /search"` entries and the whole check still passes | assert `target.hits.count("POST /search") == 1` and `len(target.post_content_types) == 1`, and compare the echoed body exactly (`body == "q=flare"` rather than the substring, which also passes for `posted:q=flare&extra=x`).

P2 | scripts/e2e_flare_v1.py:274 | V13's failure detail string prints only `status`, `sol.status`, and cookie names | when the failing condition is the echoed body, the `posted` cookie, the hit, or the content-type, `record()` renders `status=200 sol.status=200 cookie_names=[...]`, which reads like a pass and gives the operator no pointer to the actual mismatch | include `target.hits`, `target.post_content_types`, and a truncated `sol.get("response")` in the detail string.

P2 | scripts/e2e_flare_v1.py:285 | V13b asserts the literal case-sensitive substring `"postData"` in the error message (previously `"request.post"`), tightly coupling the e2e to error copy, and still requires `st == 500` for what is now a client-side missing-field validation error even though the script's own contract elsewhere uses 400 for malformed input | any copy change ("post data", localized text) breaks the release gate with a message that looks like a functional regression; a 400 returned by a future validation fix would likewise fail | assert on a stable field (documented error envelope `status == "error"` plus a case-insensitive match on `"postdata"`), and confirm/align the expected status code with the service's validation contract.

VERDICT: PASS
