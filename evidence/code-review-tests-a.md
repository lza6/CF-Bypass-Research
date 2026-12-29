# 独立代码复审

- generated_at: 2026-12-30T03:47:58
- duration_sec: 224.8
- diff_bytes: 8383
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_bp21_tls_ab.py:131 | The proxy-mode assertion compares `env["HTTP_PROXY"]` against the value the test itself set via `monkeypatch.setenv` at line 115, so it passes whether `run_arm` overrides ambient proxy vars or merely inherits them | With a real operator environment `HTTP_PROXY=http://stale:1` and `--proxy http://new:2`, a regression that only sets `BP21_PROXY` (leaving stale `HTTP_PROXY` for the replay path) still passes this test | Set ambient proxy vars to a distinct sentinel and assert the exact intended child env for proxy mode (overridden or preserved per contract), including stale-value absence where relevant.
P2 | tests/test_bp21_tls_ab.py:132 | `"http://127.0.0.1:10808" not in captured["cmd"]` only tests exact-element membership of a list; a proxy passed as `--proxy=http://...` or embedded in another argument would not be detected | A proxy (and potentially credentials) passed inside a combined argv token leaks into process listings while the "代理值不进 argv" test stays green | Use `assert not any(proxy in str(tok) for tok in captured["cmd"])` and repeat with a credential-bearing proxy to verify userinfo never appears in argv.
P2 | tests/test_bp21_tls_ab.py:96 | The dry-run credential check only inspects stdout; stderr is never checked for userinfo, and the two bad-number calls share one aggregated `capsys.readouterr().err` assertion | A regression that logs the raw proxy URL on stderr during dry-run, or emits "参数非法" for only one of the two bad inputs, is not caught | Capture `out` and `err` after each `main()` call and assert both are credential-free; assert per-invocation stderr.
P2 | tests/test_bp21_tls_ab.py:40 | Only the A-arm `ok=False` case is tested; there is no B-arm failure case for `classify` | If the B request times out/TLS-fails (`ok=False`) but carries status 200 or 403, the classifier can return `diff`/`reverse`/`same` instead of `inconclusive`, misleading operators about a bypass result; tests remain green | Add cases such as `classify(_arm(200), _arm(200, ok=False))` and `classify(_arm(403), _arm(200, ok=False))` expecting `inconclusive`.
P2 | tests/test_bp21_tls_ab.py:152 | The interrupt-path event asserts only that the password is absent, while the runtime-error path also asserts the username (`alice`) is absent | If the interrupt-path scrub only replaces the password and leaves userinfo username in `ev["conclusion"]`/error text, the test still passes | Assert both `"s3cret"` and `"alice"` are absent from `json.dumps(ev)` on the interrupt path as well.
P2 | tests/test_bp21_tls_ab.py:53 | `cookie_header_from` tests invalid empty names and junk entries but not values containing `;`, `=`, whitespace, or CR/LF | A cookie value like `x\r\nX-Injected: 1` or `1; cf_clearance=evil` would be concatenated into the Cookie header (header/parameter injection or malformed request), with all tests green | Add tests requiring the helper to reject or strip control characters and delimiters in names/values, and assert the resulting header has no raw CR/LF.
P2 | tests/test_bp21_tls_ab.py:32 | The test codifies that a bare 403 in the A arm with no `cf_chl`/`challenge_platform`/`cf_mitigated` marker is classified as `TRIGGER` (bypass success) whenever B returns 200 | An origin WAF/rate-limit 403 on A plus a cached or retried 200 on B is reported as a successful trigger, misleading the operator into believing the TLS bypass works | Require at least one challenge/block marker for `TRIGGER`, or return `diff`/`inconclusive` for an unmarked A-arm 403; add tests for an unmarked origin-403 case.
P2 | tests/test_bp21_tls_ab.py:100 | The suite is documented as offline criteria, but the two bad-number `main()` calls omit `--dry-run` and do not mock `check_egress` | If argument validation ever moves after egress/network setup, these calls hit the network and the supposedly offline test becomes slow/flaky | Pass `--dry-run` in those calls or monkeypatch `check_egress` to fail loudly if invoked before asserting rc 2.

VERDICT: PASS
