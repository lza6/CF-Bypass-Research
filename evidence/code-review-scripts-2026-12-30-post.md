# 独立代码复审

- generated_at: 2026-12-30T08:03:17
- duration_sec: 115.8
- diff_bytes: 13697
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | scripts/e2e_flare_v1.py:174 | The `V02_token_file_created` detail string evaluates `len(svc.token)` before `record()` runs. If the token file is missing and `svc.token` is `None`—the exact failure V02 is meant to report—the script raises `TypeError` instead of recording a failed check. | No evidence JSON is written and the run aborts with a traceback rather than a clear V02 failure. | Compute the detail safely, e.g. `f"token 长度={len(svc.token) if svc.token else 0}"`, or move the detail construction after a `None` guard.

P2 | scripts/e2e_flare_v1.py:253 | `V16_sessions_destroy` ignores `st2` and `b2.get("status")` from the follow-up `sessions.list`. If that list call returns an error envelope without a `sessions` field, `"e2e-s1" not in (b2.get("sessions") or [])` is still true and the test passes. | A regression where `sessions.list` fails after destroy is falsely reported as green. | Assert `st2 == 200 and b2.get("status") == "ok"` in addition to the absence check.

P2 | scripts/e2e_flare_v1.py:201 | `V09_request_get_only_cookies` accepts `<= 1` target hit and never checks that the solution actually contains the `sess` cookie. A `returnOnlyCookies` path that makes zero target hits or returns an empty cookie list still passes. | The E2E can pass while the return-only-cookies behavior returns no cookies at all. | Require at least one probe hit and assert the expected cookie (e.g. `"sess" in _cookie_names(sol)`), with response still empty.

P2 | scripts/e2e_flare_v1.py:107 | `v1()` catches `urllib.error.HTTPError` but not `URLError`, connection refusal, or timeout exceptions. If the service crashes or a request exceeds `timeout`, the exception escapes `main()`, remaining checks are skipped, and `write_evidence()` is never called even when `--json-out` was supplied. | An operator gets a traceback and no evidence file instead of a recorded failed HTTP step. | Catch `urllib.error.URLError` and timeout exceptions in `v1()` and return a synthetic failure status/body, or wrap the check sequence so failures are recorded and evidence is still written.

P2 | scripts/e2e_flare_v1.py:164 | `tempfile.mkdtemp(prefix="e2e-flare-v1-")` creates a work directory and token file that are never removed. Each run leaks a temporary directory containing auth material. | Repeated E2E runs leave stale temp workdirs/token files on disk. | Remove `workdir` in a `finally` block after `svc.stop()`, e.g. with `shutil.rmtree(workdir, ignore_errors=True)`.

VERDICT: PASS
