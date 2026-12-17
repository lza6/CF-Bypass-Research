# 独立代码复审

- generated_at: 2026-12-17T13:44:33
- duration_sec: 34.9
- diff_bytes: 2083
- untracked_included: (none)
- exit_code: 0

---

P2 | scripts/stealth_check.py:283 | The new `--egress-id` value is not recorded in the emitted JSON report, even though the report is what operators use to compare probe runs against solver runs | Two runs with different `--egress-id` values produce indistinguishable reports, so a mismatch between the probe's persona seed and the solver's becomes impossible to diagnose after the fact | Add `"egress_id": args.egress_id` (and ideally `stealth`/`headless` flags) to `report` before writing `--json-out`.

P2 | scripts/stealth_check.py:288 | No test or self-check covers the new pass-through; the help text asserts the value must equal the solver's `--egress-id` but nothing validates that the solver flag/format matches | A caller passing a differently formatted id (e.g. empty string or a value the solver normalizes) silently probes a different stealth seed than the solver uses, yielding a false "not detected" result | Document/validate the accepted `egress_id` format in one place shared with the solver, and add a unit test asserting `collect_probe` forwards the value unchanged to `stealth_init_script`.

VERDICT: PASS
