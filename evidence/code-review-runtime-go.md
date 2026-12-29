# 独立代码复审

- generated_at: 2026-12-29T22:04:29
- duration_sec: 213.1
- diff_bytes: 17394
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | gocfsolve/fingerprint.go:73 | `FingerprintReplayClient` puts a non-nil `TLSClientConfig` on the cloned `*http.Transport`. Per Go's `ForceAttemptHTTP2` rule, a custom TLS config (or custom dialer) disables the auto-bundled HTTP/2 unless `ForceAttemptHTTP2` is true, so if `defaultReplayClient()`'s transport has neither `ForceAttemptHTTP2` nor a custom dialer, the "firefox" arm silently drops to HTTP/1.1 while the default arm negotiates h2 — the arms then differ in ALPN/protocol as well as cipher/curve order, contradicting the file's claim "仅 TLS ClientHello 形状不同" | a default-arm 403 / firefox-arm 200 sample gets attributed to TLS suite order when ALPN/h2 also changed, producing wrong evidence | assert ALPN/h2 parity explicitly (set `NextProtos` / `ForceAttemptHTTP2` deliberately on the cloned transport to match the default arm) and emit `resp.Proto` (+ negotiated TLS version) in `tlsab` output so protocol drift is visible in the evidence.

P2 | gocfsolve/examples/tlsab/main.go:135 | `-timeout` only bounds the request through `context`, while the selected client keeps `defaultReplayClient`'s own `Timeout` (copied verbatim by `FingerprintReplayClient`), so any `-timeout` larger than the base client's timeout is silently ignored | operator passes `-timeout 120s` for a slow site; the base client's shorter timeout fires first and the sample is recorded as `error_kind:"timeout"`, misleading the A/B run | after choosing `hc`, set `hc.Timeout = 0` (rely on the context deadline) or `hc.Timeout = *timeout`.

P2 | gocfsolve/examples/tlsab/main.go:89 | Cookie parsing silently skips parts without `=` and never checks that at least one cookie was produced, so a non-`k=v; k=v` input (e.g. a Netscape `domain\tTRUE\t/\t...` cookie file, or a `#HttpOnly_` line) yields an empty `CookieList` yet the request is still sent | a run with an empty cookie jar receives a 403 challenge and the operator reads it as a TLS-profile result; the "single-arm" evidence is invalid | fail with exit 2 when `len(cl)==0` after parsing, and include `cookie_count` in the emitted JSON.

P2 | gocfsolve/examples/tlsab/main.go:200 | `extracted_ok` is set to `true` whenever the body parses as JSON, even if none of the requested `-extract` paths resolved (typo in path, renamed field, top-level array, or body `null`) | orchestrator compares `extracted` across arms and sees the key absent on both, treating "field not found" as an equal, valid measurement of JA3/JA4 | track unresolved paths (`extracted_missing: [...]`) and set `extracted_ok:false` when any requested path is missing.

P2 | gocfsolve/fingerprint_test.go:11 | The test only inspects `TLSClientConfig` fields; it never runs a handshake, so a regression where Go stops emitting the configured suites/curves in the requested order (or where the config is dropped before dialing) still passes; additionally the assertion at line 25 (`def.Transport.(*http.Transport)`) is an unchecked type assertion that panics instead of failing cleanly if the default transport type ever changes | a later refactor of `defaultReplayClient` to return a custom `RoundTripper` would crash the suite rather than report the real regression; a silent handshake-order regression would ship untested | add a test against an in-process `tls.Listen` server that captures the ClientHello and asserts the wire order of cipher suites/curves, and use the `, ok` form for the default-transport assertion.

VERDICT: PASS
