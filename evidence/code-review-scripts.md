# 独立代码复审

- generated_at: 2027-01-01T16:55:55
- duration_sec: 59.6
- diff_bytes: 4725
- untracked_included: (none)
- exit_code: 0

---

 to a POST is not replayed on later requests. Minor.

3. Missing negative case: request.post with `returnOnlyCookies` or with postData + GET semantics? Meh.

Another subtle: The limitations text says "request.post 真回放（urlencoded body 原样到站 + Set-Cookie 回填）" — actually the diff shows the docstring updated with （urlencoded body 原样到站 + Set-Cookie 回填）. Fine.

Could there be a claim about `coverage_summary: None`? Pre-existing.

Maybe there's a P2: `do_POST` reads only Content-Length bytes; if postData is sent by the replay client as chunked (e.g., httpx with generator or under HTTP/2 → some clients omit Content-Length), the body would be empty and the server would hang waiting? Actually httpx with bytes content always sets Content-Length. Under HTTP/1.1 fine.

Also, a subtle correctness bug: if the POST client sends `Transfer-Encoding: chunked`, `n=0`, `rfile.read(0)` returns immediately, server responds 200 while the client is still writing → broken pipe, connection issues. Unlikely in this path.

I think the verdict likely PASS with a couple P2s, or FAIL if there's something real.

Let me re-examine V13 assertion: `st == 200 and b.get("status") == "ok" and sol.get("status") == 200 and "posted:q=flare&page=1" in (sol.get("response") or "") and "posted" in names`.

Note `_cookie_names(sol)` — used earlier for GET test presumably, returns set of names from sol["solution"]["cookies"]. If the POST replay path returns cookies as list of dicts with "name". Fine.

Hmm, what about `request.post` with `postData` as a string: FlareSolverr's contract has `postData` as urlencoded string. The compat sends it as body with Content-Type application/x-www-form-urlencoded. Server echoes raw body. Good.

Potential P2: the new V13 test doesn't assert the target recorded a POST hit (`"POST /search" in target.hits`), so a replay path that returned a cached/previous response (or replayed via GET) could false-pass if body echoed... no, the echo contains the posted body, which only do_POST produces, and Set-Cookie posted only from do_POST. So it's a genuine POST. Fine. Strong enough.

One thing: `do_POST` sets `Set-Cookie: posted=1; Path=/` and payload same length? Fine.

Another: The released `V13` numbering collides? Previously V13 was the rejection test, now V13b. If any downstream parser expects a check named `V13_request_post_rejected_envelope`, renaming breaks evidence consumers. That's a P2 maintainability/contract concern for evidence consumers — but evidence consumers likely just read list. Hmm, evidence files might be consumed by a verification script checking check names/counts. Unknown. Renaming check IDs in evidence could break a baseline diff. Worth a P2? Maybe too speculative.

Also note: evidence `limitations` previously said "screenshot / request.post 按设计不支持" — replaced; fine.

Given the scope, I'd say:

P0: none
P1: none
P2: up to 3

Let me craft P2 findings with paths/lines. Lines: scripts/e2e_flare_v1.py:76 (do_POST), :254 (V13), :165 (limitations).

P2 findings:
1. scripts/e2e_flare_v1.py:76 | do_POST relies on Content-Length and raw substring echo; assertion brittle to escaping/absence of Content-Length | ... | suggest: also set/check target.hits for "POST /search", assert on decoded body field rather than raw HTML substring, tolerate &amp; or use body without & (e.g. "q=flare").
   Actually good point: use `postData: "q=flare"` avoiding `&` which is the HTML-escaping-sensitive char. The `&` in `q=flare&page=1` is exactly the fragile part. That's a concrete P2 (maybe P1? It's test brittleness—P2).

2. scripts/e2e_flare_v1.py:165 | limitations claims coverage in tests/test_flaresolverr_compat.py for 307/308 POST redirects and shield solving; if not present, evidence overstates coverage. Hmm—"Do NOT invent issues... If you believe a behavior is missing, check whether a helper already in the diff implements it" — we can't check the test file. I'd rather phrase: the evidence file references an external test file for coverage without asserting it exists, so a missing/renamed test file would let the evidence overstate coverage. That's an edge-case P2. Maybe okay but somewhat weak.

3. Renaming V13 → V13b changes evidence check IDs; if any consumer/golden baseline indexes by check name, it breaks silently. P2.

Also maybe: do_POST silent handling of negative Content-Length → int raises ValueError inside handler → traceback to stderr, and if the harness merges stderr of target... no, target separate. Actually if `self.headers.get("Content-Length")` is `"-1"`, `rfile.read(-1)` reads until EOF, potentially hanging the test. Edge case: negative Content-Length from a buggy client would hang read until connection close. P2 tiny. Probably not worth including; could fold into finding 1.

Should I include anything about missing test: request.post with returnOnlyCookies, or request.post when target returns 307 redirect being covered only in-process (claimed). Skip.

Another angle: security — target server binds on 127.0.0.1? Not shown. Skip.

I'll output 2-3 P2 findings and PASS.

Actually, let me reconsider whether the `&` escaping is a P1 false assertion risk ("tests: false assertions"). In the described path (no browser, direct replay), raw echo stays unescaped, so no false fail today. And false pass? If replay implementation somehow... no. Keep P2.

Also, one more possibly real: `do_POST` uses `payload = f"...".encode()` — default utf-8, consistent with header charset utf-8. Fine.

Also hit recording: `self.server.hits.append("POST " + self.path)` — mixing str with GET's presumably "GET ..." strings. Fine.

Write the answer concisely.P0: none
P1: none
P2 | scripts/e2e_flare_v1.py:76 | `do_POST` reads exactly `Content-Length` bytes and echoes the raw body into HTML, and the V13 assertion matches the literal substring `posted:q=flare&page=1`. Because the payload contains `&`, any future replay path that goes through a browser/HTML serializer (the "带盾求解" path the limitations text mentions) will return `posted:q=flare&amp;page=1` and the check will silently go red for a non-bug; conversely if a client sends the body chunked (`Content-Length` absent → `n=0`), the handler answers 200 with an empty `posted:` body and the check fails for a transport detail rather than a product defect. | Use a body with no HTML-significant characters (e.g. `postData="q=flare"`), assert on a parsed/decoded field rather than raw HTML text, and have the target record the request so the test can assert `"POST /search" in target.hits` instead of depending on echo formatting. |
P2 | scripts/e2e_flare_v1.py:165 | The updated `limitations` text asserts that POST 307/308 method-preserving redirects and shield-backed POST solving are covered by `tests/test_flaresolverr_compat.py`, but the script never checks that file/cases exist, so the generated evidence can claim coverage that has been deleted or renamed and still be written as a passing artifact. | Either gate the claim on a check of the referenced test file/case names, or soften the wording to state the coverage is claimed at a given commit rather than "covered". |
P2 | scripts/e2e_flare_v1.py:254 | The previous check id `V13_request_post_rejected_envelope` is renamed to `V13b_request_post_missing_postdata_envelope` and a new `V13_request_post_replay` is inserted at the same index. Any consumer that diffs evidence by check id or by positional index will see V13 change meaning and V13b appear/disappear, making historical comparison of evidence files misleading. | Keep stable check ids (e.g., append a new id for the replay case and leave the rename as an alias, or record an explicit `renamed_from` field in the evidence entry). |

VERDICT: PASS
