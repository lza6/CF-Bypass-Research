# 独立代码复审

- generated_at: 2026-12-30T03:34:12
- duration_sec: 393.1
- diff_bytes: 18300
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff (exported `DefaultReplayClient`, new `fingerprint.go`, new `examples/tlsab` CLI, its unit test, and the `run.py` review-gate mapping).

P0: none
P1: none

P2 | gocfsolve/examples/tlsab/main.go:167 | Body is analyzed as text (`titleRe`, `strings.ToLower` marker scan, `json.Unmarshal` for `-extract`) without ever checking `resp.Header.Get("Content-Encoding")`/`resp.Uncompressed`; stdlib only auto-decodes gzip when the Transport itself added `Accept-Encoding` | if `doOnce`'s header assembly sets a browser-style `Accept-Encoding` and the target answers gzip/br, the tool emits `ok:true` with empty `title`, all `markers` false and `extracted_reason:"not_json"` on an actual challenge page, so an operator concludes "no challenge markers" | explicitly set `Accept-Encoding: gzip` (or decode based on `Content-Encoding`) and fail/mark the sample when an unsupported encoding (br/zstd) is returned instead of silently scanning compressed bytes

P2 | gocfsolve/examples/tlsab/main.go:179 | `body_len` is measured after truncation (always `1048576` when `body_truncated` is true) and no digest of the body is emitted at all | two >1MiB arms with completely different content both report `body_len=1048576`, and two same-length but different bodies are indistinguishable, so the "同正文" claim in the evidence cannot be substantiated from tlsab output alone | emit total bytes read (and `Content-Length` if present) plus a sha256 of the body, and let the orchestrator compare digests rather than lengths

P2 | gocfsolve/examples/tlsab/main.go:126 | On an invalid proxy URL the full `*proxy` value is printed to stderr | a typo in `BP21_PROXY` such as `http://user:secret@host:1080x` writes proxy credentials into captured logs/CI output, defeating the stated reason for passing them via env rather than argv | print only `u.Redacted()` or scheme/host, never the raw URL with userinfo

P2 | gocfsolve/examples/tlsab/main.go:151 | Only `errors.Is(err, context.DeadlineExceeded)` is classified as `timeout`; `http.Client.Timeout` errors (`url.Error` wrapping `*http.timeoutError`) do not match, and the inherited `hc.Timeout` can fire before the `-timeout` context | if `defaultReplayClient` sets a per-client `Timeout` shorter than `-timeout`, a timed-out arm is recorded as `error_kind:"transport"`; a deadline hit while reading the body is recorded as `body_read` rather than `timeout` | also check `net.Error.Timeout()`/`os.IsTimeout`, and either zero `hc.Timeout` or clamp it explicitly to `*timeout` so the flag is authoritative

P2 | gocfsolve/examples/tlsab/main.go:203 | The `-extract` branch runs even when `rerr != nil` | if a connection resets after a complete JSON prefix was buffered, the sample has `ok:false` together with `extracted_ok:true` and field values taken from an incomplete transfer, and an orchestrator keyed on `extracted_ok` could accept them | when `rerr != nil`, skip extraction and emit `extracted_ok:false, extracted_reason:"body_read"`

P2 | gocfsolve/fingerprint_test.go:9 | The test only asserts `TLSClientConfig` field values; nothing verifies the profile reaches the wire, and `examples/tlsab` has no tests | if `defaultReplayClient` later gains `DialTLSContext`/`TLSNextProto` or an h2 path that bypasses `TLSClientConfig`, `FingerprintReplayClient` silently becomes a no-op while this test still passes; cookie parsing, truncation, extraction and exit-code paths of tlsab are untested | add a test dialing an `httptest` TLS server and asserting the captured ClientHello cipher/curve order differs from default, assert the cloned transport has no custom TLS dialer, and add table tests for tlsab's parsing/error/exit paths

P2 | run.py:683 | The new `tests-core` note explains only the `solver/service.py` / `INTERNAL_ERROR_COPY` cross-domain assertions and never mentions the newly mapped `tests/test_bp21_tls_ab.py`, whose subject (`scripts/bp21_tls_ab.py` and `evidence/bp21-tls-fingerprint-ab.json`) lives in other domains | the tests-core reviewer sees a new test asserting on a script/evidence artifact they cannot see and has no note that those were reviewed elsewhere, so cross-domain claims in that test go unchecked | extend the `tests-core` note to name `tests/test_bp21_tls_ab.py` and the scripts/evidence domains it depends on

VERDICT: PASS
