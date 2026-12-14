# 独立代码复审

- generated_at: 2026-12-14T08:24:34
- duration_sec: 395.5
- diff_bytes: 8166
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | scripts/deploy-gh-pages.ps1:48 | `git fetch` errors are now piped to `Out-Null` under `Continue`, and the new comment claims the exit code is covered by the following `rev-parse`/`worktree` checks — it is not: `rev-parse --verify $Remote/gh-pages` only inspects the local remote-tracking ref and cannot distinguish "branch not created yet (first deploy)" from "fetch failed (network/auth/remote typo)" | A transient fetch failure on a clone whose `origin/gh-pages` ref is absent or stale makes the script take the first-deploy/stale-base path and push the regenerated tree over the real gh-pages branch, destroying the commit history the header relies on for `revert`-based rollback, while the run still looks successful | Check `$LASTEXITCODE` and classify the failure explicitly, e.g. `git ls-remote --exit-code --heads $Remote gh-pages` (0 = exists, 2 = absent, anything else = abort), and refuse to continue on unexpected errors before `worktree add`.

P2 | scripts/turnstile_graft_e2e.py:80 | `_local_chromium` hardcodes `%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win64\chrome.exe` and does `int(p.split("chromium-")[1]...)` | On installs laid out as `chrome-win` (or non-Windows), the glob is empty and the script exits with the misleading "先 `playwright install chromium`" message; a profile path containing `chromium-` makes `int()` raise `ValueError` | Resolve the binary through Playwright itself (`sync_playwright().chromium.executable_path`) or glob `chromium-*/chrome-*/chrome.exe` and guard the version-key parse.

P2 | scripts/turnstile_graft_e2e.py:104 | `run()` assumes `handle_compat_bypass` returns a dict, but the `r.get(...)` accesses are outside the `try` | If the handler returns `None`/a string on an unsupported `want` or early error, the script dies with an `AttributeError` traceback and the evidence JSON is never written, so the run is unreadable rather than recorded as a failed scenario | Normalize the return: `r = r if isinstance(r, dict) else {"solved": False, "error": f"unexpected return {type(r).__name__}"}`.

P2 | scripts/turnstile_graft_e2e.py:140 | The PASS verdict only requires `results["real_page"]["solved"]`; the dummy-token assertion is applied only to the verify scenario | If `real_page` degrades (no real navigation, token obtained via a fallback path), the evidence file still reports `"verdict": "PASS"` while its stated purpose is to prove browser navigation + token extraction | Also require the real_page `token_prefix` to start with `XXXX.DUMMY.TOKEN`, and record whether a browser process/context was actually launched.

P2 | scripts/turnstile_graft_e2e.py:101 | `check_target=lambda h: None` / `entry_for=lambda h: None` bypass the production SSRF/entry-resolution callbacks, but the docstring's `limits` list only mentions stealth and the test key | A regression where the real `check_target` rejects or normalizes the URL (or `entry_for` returns a host-dependent entry) is invisible, and readers of the evidence may assume the allowed path was validated | Add this to `limits` and/or add a case that runs the real callbacks with an explicit localhost allowance.

P2 | scripts/turnstile_graft_e2e.py:135 | `finally` calls `srv.shutdown()` but never `server_close()`, and nothing bounds total runtime if the solver ignores `timeout_s=45` | A hung `handle_compat_bypass` leaves the CI job stalled with no evidence written; the listening socket is left open | Wrap each scenario in a wall-clock timeout and call `srv.server_close()` after `shutdown()`.

VERDICT: FAIL
