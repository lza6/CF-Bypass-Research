# 独立代码复审

- generated_at: 2026-12-17T01:14:55
- duration_sec: 1179.9
- diff_bytes: 40125
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | scripts/check_repo_hygiene.py:68 | The evidence filter matches suffixes case-insensitively (`f.lower().endswith(EVIDENCE_SUFFIXES)`), but the parser branches on `path.endswith(".json")`, which is case-sensitive. A tracked `evidence/foo.JSON` enters the gate but is scanned only as free text, so JSON key checks for `token`/cookie rows never run and an unredacted `"token": "<secret>"` inside it passes the gate silently. | Use `path.lower().endswith(".json")` so the two decisions agree.

P2 | scripts/check_repo_hygiene.py:41 | For non-JSON evidence (`.txt`/`.md`), `COOKIE_TEXT` only matches `cf_clearance`/`__cf_bm` key-assignment forms. A dumped solver response in a `.txt` file such as `"token": "0.abc…"` or `token=…` is not flagged at all, unlike the same content in JSON. | Extend the text regex with a bounded `token` key form (or reuse a shared key/value scanner) so plaintext evidence dumps get the same coverage.

P2 | scripts/research.py:391 | When `platform.machine()` is amd64, the code injects `PROCESSOR_ARCHITEW6432=AMD64` into the build env even on a native 64-bit process. By Windows convention that variable exists only for a 32-bit (WOW64) process; setting it on a genuine 64-bit process can make toolchain probes (e.g. cl.exe/vswhere wrappers that test for WOW64) pick the x86 toolset or misreport architecture. | Only set `PROCESSOR_ARCHITEW6432` when the current process is actually 32-bit on 64-bit Windows (e.g. `PROCESSOR_ARCHITECTURE` is `x86` and `PROCESSOR_ARCHITEW6432` is `AMD64`); otherwise inject only `PROCESSOR_ARCHITECTURE`.

P2 | scripts/turnstile_click_probe.py:36 | The preflight still requires `import camoufox` and prints "camoufox 未安装", but the probe no longer builds a camoufox browser — it passes no `browser_factory`, and `build_payload` hardcodes `"browser_factory": "production_default"` (the same script `turnstile_graft_e2e.py` shows is driven by `CLOAKBROWSER_BINARY_PATH`). Hosts without camoufox abort with a misleading message even though camoufox is unused, and hosts with camoufox but no default-factory binary pass preflight and fail later with an opaque solver error. | Detect/probe the browser the production default factory actually uses (e.g. check the CloakBrowser binary/env it needs) and drop or repurpose the camoufox import check.

P2 | scripts/turnstile_graft_e2e.py:78 | `_local_chromium()` hardcodes `%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win*\chrome.exe`, so the E2E aborts with SystemExit on macOS/Linux or any non-default Playwright install path; additionally, when a scenario exceeds the 180 s wall clock the solver thread is simply abandoned — its browser/process is never closed and it keeps running concurrently into the next scenario (and may POST into `srv` while `shutdown()` runs), which can contaminate the second scenario's `hits`/result. | Resolve the browser via Playwright config/env/CLI (`PLAYWRIGHT_BROWSERS_PATH`, `chromium.executable_path`) instead of a Windows-only glob, and on wall-clock timeout signal/cancel and close the underlying solver (or run each scenario in its own subprocess) before starting the next one.

P2 | scripts/r1_stealth_ab.py:153 | `_redact_text` is called after truncation (`_redact_text(e.read().decode()[:300])`, `_redact_text(f"{type(e).__name__}: {str(e)[:160]}")`), and `_SECRET_SPACE` requires ≥20 value characters. If truncation cuts the value below 20 chars (e.g. an error tail ending `cf_clearance AbC123…` with 12 remaining chars), no substitution fires and a credential prefix lands in the evidence — exactly the class of leak this change is meant to remove. | Redact first, then truncate (`_redact_text(str(e))[:160]`), and give the space-separated form the same unbounded/`\S+` value class as `_SECRET_TEXT`.

P2 | scripts/review_diff.py:200 | The file-stdin recovery path that read the verdict back from `<out>.raw` was deleted. The removed comment documented that in file mode `text` can lose the verdict while raw stdout still contains it; such runs now report "复审报告缺少行首 VERDICT" and exit 2 even though the model emitted a valid final verdict line. | Keep the raw fallback but apply the same line-anchored regex to `raw_text` (e.g. `^VERDICT:\s*(PASS|FAIL)[^\w\n]*$`), rather than restoring the old permissive substring match.

VERDICT: PASS
