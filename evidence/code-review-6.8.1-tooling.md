# 独立代码复审

- generated_at: 2026-12-13T16:00:53
- duration_sec: 145.2
- diff_bytes: 5961
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_runpy.py:414 | `test_cmd_review_forwards_base_and_aggregates` stubs `mod.run` but `cmd_review` now performs its `--review-base` check with a direct `subprocess.run(["git","rev-parse",...])`, so the test still executes real git against the real tag `v6.7.3` | in a tagless/shallow clone, a released-worktree copy, or a machine without the tag, the validation returns 1 before `fake_run` is ever called, and the test fails with `assert rc == 0` (or worse, passes only because of ambient repo state) rather than testing forwarding | extract the ref check into a helper (e.g. `_resolve_review_base(ref) -> bool`) and monkeypatch that here, or use `HEAD`/a ref guaranteed by the test setup; keep at least one separate real-git test for the validation itself.

P2 | run.py:530 | the `git rev-parse --verify` call has no `timeout`, discards `stderr`, and does not catch `OSError` | if git is not on PATH the command raises `FileNotFoundError` and the operator gets a traceback instead of the intended `FAIL: ... 不是可解析的 commit/tag`; a hung git (e.g. slow network FS / credential prompt is not applicable but repo lock or wrapper) blocks the whole review indefinitely, and a genuine git error (not a bad ref) is reported to the user as "bad ref" with no diagnostic | wrap in `try/except OSError`, pass `timeout=` (e.g. 10s) with a distinct timeout message, and include `capture.stderr.decode(errors="replace").strip()` in the FAIL output so git's own reason is visible.

VERDICT: PASS
