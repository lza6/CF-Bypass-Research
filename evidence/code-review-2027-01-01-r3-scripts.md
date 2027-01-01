# 独立代码复审

- generated_at: 2027-01-01T18:16:02
- duration_sec: 74.5
- diff_bytes: 5744
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | scripts/e2e_flare_v1.py:264 | The assertion `"posted:q=flare" in (sol.get("response") or "")` uses a prefix substring, so it passes even if the forwarder re-encodes or appends extra fields to the form body | If `request.post` forwards `q=flare&cmd=request.post` (or re-serializes the params), the echoed page contains `posted:q=flare&...`, the check still passes, and the docstring's claim "urlencoded body 原样到站" (body arrives verbatim) is unverified | Assert the full echoed payload, e.g. `"posted:q=flare</body>" in response`, or parse the echoed body and compare it for exact equality with `q=flare`.
P2 | scripts/e2e_flare_v1.py:267 | `"POST /search" in target.hits` only proves at least one POST happened, not that the replay was one-shot | A retry or duplicate replay (two POSTs to `/search`) still passes, hiding exactly the failure mode the "一次性回放" (one-shot replay) limitation claims to cover | Assert `target.hits.count("POST /search") == 1`, and keep the total hit list for diagnostics.
P2 | scripts/e2e_flare_v1.py:84 | `n = int(self.headers.get("Content-Length") or 0)` is unguarded, and chunked bodies are silently read as empty | If the service ever sends `Transfer-Encoding: chunked` or a non-numeric Content-Length, the local target raises `ValueError` mid-request (or sees `posted:` with no body), and the test fails with a misleading cookie/status message instead of stating "body/header not forwarded" | Guard the parse, handle chunked or missing length explicitly, and record the raw received body so the failure points at the forwarder.
P2 | scripts/e2e_flare_v1.py:270 | The failure detail for `V13_request_post_replay` prints only status and cookie names; it omits the echoed body and the received `Content-Type` values | When this check regresses, the operator cannot tell whether the body was dropped, the header was wrong, or the Set-Cookie backfill failed, and must re-run the script to diagnose | Include an excerpt of `sol.get("response")` and `target.post_content_types` in the `record(...)` detail string.
P2 | scripts/e2e_flare_v1.py:167 | The generated evidence file references in-process coverage in `tests/test_flaresolverr_compat.py` for 307/308 method-preserving redirects and real-shield solving | If those in-process cases are renamed or removed, the committed evidence JSON keeps asserting coverage that no longer exists, which misleads anyone auditing the e2e output | Derive the reference from a checked list, or assert those test names exist before writing that limitation text.

VERDICT: PASS
