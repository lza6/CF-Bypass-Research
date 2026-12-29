# 独立代码复审

- generated_at: 2026-12-29T23:23:03
- duration_sec: 158.5
- diff_bytes: 17394
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff (TLS fingerprint replay client, `tlsab` single-arm executor, tests, `run.py` domain notes). Findings are all P2; no P0/P1 defects found. Summary of the lower-priority issues:

P2 | gocfsolve/examples/tlsab/main.go:90 | Cookie parsing splits on `;` and takes each segment up to the first `=`, silently skipping segments without `=` and never stripping a leading `Cookie:` label even though the flag is documented as "Cookie 头原文" | A header pasted as `Cookie: session=…; cf_clearance=…` produces a first cookie literally named `Cookie: session` (net/http sanitizes it to `Cookiesession`), and a file with a bare token silently drops it; the replay then goes out unauthenticated, both arms return the same 403/login page, and the operator concludes the fingerprint "did not matter" | Strip an optional leading `Cookie:` prefix, and treat a segment without `=` (or a resulting empty list) as a usage error (exit 2) instead of `continue`.

P2 | gocfsolve/examples/tlsab/main.go:200 | `extracted_ok` is set to `true` whenever the body parses as JSON, even if zero of the requested paths resolved (`extracted: {}`) | A typo in `-extract tls.ja3` (vs `tls.ja3_hash`) makes both arms emit `extracted_ok:true` with no values, so the comparison harness reports a successful (empty) extraction and the "JA3 should differ" check never fires | Track unresolved paths (e.g. emit `extracted_missing`) and set `extracted_ok=false` when any requested path is absent.

P2 | gocfsolve/examples/tlsab/main.go:105 | The profile `switch` hard-codes `case "firefox"` while `FingerprintReplayClient` accepts any key of `fingerprintProfiles`; the CLI duplicates the library registry | When a second profile (e.g. `chrome`) is added to the map, `tlsab` rejects it as "未知 profile" and its error copy drifts from `FingerprintReplayClient`'s; no test catches the mismatch | Route any `*profile != "default"` through `cfsolve.FingerprintReplayClient(*profile)` and let its error drive exit 2.

P2 | gocfsolve/examples/tlsab/main.go:120 | Proxy URL validation only rejects parse errors and an empty host; the scheme is unchecked | `-proxy ftp://host:21` or a typo like `htttp://127.0.0.1:10808` passes startup and fails only at request time, reported as `ok:false, error_kind:"transport"` with exit 1 (request failure) instead of exit 2 (usage/config error), breaking the stated exit-code contract | Whitelist `http`/`https`/`socks5`/`socks5h` at parse time and exit 2 otherwise.

P2 | gocfsolve/fingerprint_test.go:28 | Unchecked type assertion `def.Transport.(*http.Transport)` (and `other, _ := FingerprintReplayClient("firefox")` at :41 ignoring the error) | If the default transport ever becomes a wrapper/custom type or the second construction fails, the test panics with a type-assertion/nil-deref rather than reporting which invariant broke | Use `tr, ok := def.Transport.(*http.Transport)` with `t.Fatalf`, and check the error from the second call.

P2 | gocfsolve/fingerprint_test.go:9 | The only test asserts struct shape (`CipherSuites[0]`, `CurvePreferences[0]`); it never performs a TLS handshake and never verifies that `Timeout`/`CheckRedirect`/`Jar` are copied from the default client | A wrong suite constant (e.g. a TLS 1.3-only ID placed in the 1.2 list), a rejected `tls.Config`, or a config that never reaches the wire would all pass the test while the ClientHello is unchanged, invalidating the whole A/B premise | Add an `httptest` TLS server pinned to `MaxVersion: tls.VersionTLS12` that records the negotiated cipher suite and `ConnectionState.CurveID` (or inspects ClientHello via `GetConfigForClient`) and assert those, plus assert the copied client fields.

P2 | gocfsolve/fingerprint.go:31 | The `firefox` profile drops all non-ECDHE and CBC-SHA256 suites that Go's default set includes, and `tlsab` reports every handshake failure as generic `error_kind:"transport"` | A target that only accepts a suite absent from the profile causes arm B to fail the handshake; that is reported identically to a network failure, so the orchestrator's fail-stop logic stops instead of recording a fingerprint-sensitive result (exactly the signal being hunted) | In `tlsab`, classify TLS handshake errors separately (e.g. `errors.As` on `tls.*` types / `x509.*` and "tls:" prefixed errors → `error_kind:"tls_handshake"`), and document the suite restriction as intentional.

VERDICT: PASS
