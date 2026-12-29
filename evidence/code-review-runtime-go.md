# 独立代码复审

- generated_at: 2026-12-29T20:19:55
- duration_sec: 249.8
- diff_bytes: 16263
- untracked_included: (none)
- exit_code: 0

---

P2 | gocfsolve/fingerprint.go:73 | Replacing the cloned transport's TLS config with a non-nil `tls.Config` while leaving `ForceAttemptHTTP2` at whatever the base had and not setting `NextProtos` means the stdlib's conservative default (custom `TLSClientConfig` disables HTTP/2 unless `ForceAttemptHTTP2` is true) can drop ALPN `h2`, so the "firefox" arm may differ from the default arm in negotiated protocol, not just ClientHello shape | On such a Go version the `default` arm negotiates h2 (ALPN `h2,http/1.1`) while the `firefox` arm negotiates HTTP/1.1 (ALPN `http/1.1`); JA4 changes partly for a non-TLS reason, confounding the A/B that the comment says isolates "TLS 形态", and h2-only origins fail in the fingerprint arm while the doc claims "指纹只改 TLS 形态，不改请求语义" | Explicitly set `ForceAttemptHTTP2` to match the default client (or set `NextProtos` deliberately), and add a test with an `httptest` TLS server (`EnableHTTP2`) asserting the negotiated protocol/ALPN is identical for `defaultReplayClient()` and `FingerprintReplayClient("firefox")`.

P2 | gocfsolve/examples/tlsab/main.go:146 | `error_kind` is `timeout` only when `errors.Is(err, context.DeadlineExceeded)`; transport-level timeouts (TLS handshake timeout / response-header timeout set by `defaultReplayClient`, dial deadline producing `net.Error.Timeout()`/`os.ErrDeadlineExceeded`) are not `context.DeadlineExceeded` and fall into `"transport"` | A run where the TLS handshake or a dial to the egress stalls past the transport's own timeout emits `error_kind:"transport"`, so the failure ledger ("失败 5/5 全停") and the A/B evidence cannot distinguish "timeout" from "connection refused/reset" | Also classify `os.ErrDeadlineExceeded`, `url.Error.Timeout()`, and `errors.As(err, &net.Error)` with `Timeout() == true` as `"timeout"`.

P2 | gocfsolve/examples/tlsab/main.go:145 | The tool exists to observe "默认 403 vs 指纹 200", yet every `DoWith` error other than a context deadline is emitted as `error_kind:"transport"` with no `status`; if `DoWith` surfaces a rejected clearance/challenge as an error, or tries to renew against the dead base `http://127.0.0.1:0` (line 134), the 403 status is lost and the "一次恰 1 请求" contract is untested | On the first real trigger site, the default arm emits `{"ok":false,"error_kind":"transport", "error":"dial tcp 127.0.0.1:0: connect: connection refused"}` instead of reporting the 403 response, so the operator cannot record the trigger condition the whole exercise is designed to detect | Verify `WithRevalidate(false)` suppresses any challenge renewal/extra request, emit `resp.StatusCode` when `DoWith` returns a response together with an error, add a distinct `error_kind` for clearance/challenge rejection, and add an `httptest` 403 test asserting exactly one request reached the server.

P2 | gocfsolve/examples/tlsab/main.go:212 | `extracted_ok` is set to `true` whenever the body is valid JSON, regardless of whether any requested `-extract` path resolved | A typo such as `-extract tls.ja3` (the field is `tls.ja3_hash`) produces `{"extracted":{},"extracted_ok":true}`; the orchestrating A/B script records the sample as successfully extracted and compares empty/identical values across arms while the ledger shows no extraction failure | Track the requested path count, set `extracted_ok = false` when any path is missing, and emit the list of missing paths in `extracted_reason`/`extracted_missing`.

VERDICT: PASS
