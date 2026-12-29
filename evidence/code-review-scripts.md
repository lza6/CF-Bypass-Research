# 独立代码复审

- generated_at: 2026-12-30T01:03:08
- duration_sec: 274.1
- diff_bytes: 34793
- untracked_included: (none)
- exit_code: 0

---

P2 | scripts/bp21_tls_ab.py:202 | `proxies` shape check fails open: `isinstance(proxies.get("entries", []), list)` defaults missing `entries` to `[]`, so `{"proxies": {"count": 1}}` or `{"proxies": {}}` is silently treated as "no proxy pool" instead of hitting the `形状不认识` rejection | with `--proxy ""` (direct mode), a /health payload whose `proxies` object lacks `entries` makes `check_egress` return `True, "同为直连"` while the solver may actually route through a proxy — the exact egress mismatch the preflight exists to stop | require an explicit known shape (`proxies` absent/None for no pool; otherwise require `"entries" in proxies` and a list), and fail closed on `{}` or any unknown dict keys.

P2 | scripts/bp21_tls_ab.py:78 | When `--proxy` is empty, `env=None` lets `tlsab` inherit the parent's `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`BP21_PROXY`; even when `--proxy` is set, ambient proxy vars stay in the child env. The script's own calls deliberately bypass env proxies (`ProxyHandler({})` in `solve`/`check_egress`), so the child can use a different egress than the one preflight verified | operator has `HTTP_PROXY=http://127.0.0.1:10808` in the shell and runs with `--proxy ""`: solve/health go direct, replay may go through the env proxy → 403/200 difference recorded as a TLS-fingerprint signal though it is an egress artifact | always build the child env explicitly: copy `os.environ`, delete `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` (and lowercase variants), and set `BP21_PROXY` to `proxy` (or a sentinel meaning "direct") unconditionally.

P2 | scripts/bp21_tls_ab.py:368 | Echo section only compares `tls.ja3_hash`; `tls.ja4` is requested via `ECHO_EXTRACT` but never used, contradicting the header's "对比 JA3/JA4 是否真的不同" | two profiles that produce the same JA3 hash but differ in JA4 (extension/ALPN detail) yield `ja3_differs: false`, implying the fingerprint option changed nothing observable | compare both hashes and record e.g. `ja3_differs` / `ja4_differs` (or a combined `fingerprint_differs`), with `ja4_reason` when one side is missing.

P2 | scripts/bp21_tls_ab.py:444 | The `paired == 0` branch runs before the `crashed is not None` branch, so a crash before any sample (e.g. `go build` failure / missing `go`) is reported as "无有效配对样本：…（求解失败/未完成）" even though `evidence["error"]` holds the real cause | operator without the Go toolchain reads the conclusion as "solves failed on all sites" and may debug the solver instead of the build | check `crashed` first (or include it in the `paired == 0` conclusion text) so the recorded cause matches what happened.

P2 | scripts/bp21_tls_ab.py:463 | Fixed sidecar names for the write test (`<name>.writetest`) and atomic write (`<name>.tmp`), and the `.tmp` is not removed when `tmp.write_text` raises after a partial write | two concurrent runs with the same `--out` clobber each other's temp files and the last `os.replace` silently overwrites the other run's evidence; a failed write leaves a stale `.tmp` beside the previous evidence | use `tempfile.NamedTemporaryFile(dir=out_path.parent, delete=False)` with a unique name, unlink it in the `except OSError` path before falling back to stderr.

P2 | scripts/loadtest.py:409 | `flare` workers are non-daemon and loop only on `stop_at`; on Ctrl-C during `t.join()` (line ~458) the `finally` shuts the server down while the workers keep issuing/catching connection errors and reconnecting until the full `--duration` has elapsed | pressing Ctrl-C mid-run appears to hang for up to `duration` seconds and the interrupted run never returns a result/diagnostic to the caller | add a `threading.Event` stop flag checked in the worker loop, set it in `finally` before `srv.shutdown()`, and join with a short timeout (or make workers daemon).

VERDICT: PASS
