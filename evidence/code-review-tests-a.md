# 独立代码复审

- generated_at: 2026-12-17T01:15:12
- duration_sec: 178.0
- diff_bytes: 23010
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_research.py:212 | The non-Windows path of `test_build_keeps_preset_processor_architecture` only asserts `returncode`; it never checks that `PROCESSOR_ARCHITECTURE`/`PROCESSOR_ARCHITEW6432` remain untouched or absent from `env_injected`. | A regression that injects either variable on Linux/macOS would still pass this test. | Add non-Windows assertions mirroring the Windows checks (preset remains in `seen["env"]`, neither key appears in `env_injected`).
P2 | tests/test_runpy.py:445 | `fake_run` identifies domains with exact list membership (`"run.py" in args`, `"site/app" in args`). If `--paths` ever arrives as multiple paths, `--paths=run.py`, or a path with a prefix, the intended branch is silently not taken. | The test may exercise the wrong domain or fail with an unrelated aggregate error instead of exercising the nonzero/PASS override. | Parse the value following `--paths` and assert the fake actually hit the intended domain(s).
P2 | tests/test_runpy.py:527 | Failed-domain handling and uncovered-code handling are only tested in isolation: the failed-domain test stubs `_review_uncovered` to `[]`, while the uncovered test returns success for every domain. | An ordering regression that combines the two paths—for example, an uncovered-code check overwriting a domain-derived FAIL or vice versa—could pass both tests. | Add one test with a failing domain and an uncovered path, asserting `VERDICT: FAIL`, both reasons present, and exit code 1.
VERDICT: PASS
