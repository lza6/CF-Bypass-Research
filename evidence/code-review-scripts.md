# 独立代码复审

- generated_at: 2026-12-17T17:20:30
- duration_sec: 39.2
- diff_bytes: 2083
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff: it threads an `egress_id` seed from the CLI through `collect_probe` into `stealth_init_script`, and nothing else changes.

P2 | scripts/stealth_check.py:293-302 | `egress_id` reaches `stealth_init_script` unvalidated, and the generated report does not record it, so probe artifacts cannot be tied back to the seed used. | An operator re-runs with `--egress-id "proxy-a"` and `--json-out probe.json`, later compares against a solver run seeded with a different egress; the JSON gives no way to detect the mismatch, and a malformed value (quotes/newlines) can silently break the injected init script so the "stealth" measurement is actually measuring an unstealthed page. | Validate `egress_id` (e.g. `^[A-Za-z0-9._-]{1,64}$`) before use and add `"egress_id": args.egress_id` (and `"stealth": args.stealth`) to the report dict.

P2 | scripts/stealth_check.py:260-261 | The default `egress_id="default"` on `collect_probe` makes a forgotten argument indistinguishable from an intentional default. | A test or future caller invoking `collect_probe(headless=..., stealth=True, os_persona=...)` without `egress_id` compiles and runs, silently seeding with `"default"` while the solver under test uses a real egress id — the probe then reports stealth parity that does not exist. | Either make `egress_id` required when `stealth=True` (raise `ValueError` if empty/None) or assert it is non-empty in `main` before calling.

P2 | scripts/stealth_check.py:289-290 | `--egress-id` help claims "与 solver --egress-id 同值", but there is no check that the solver CLI accepts the same flag/value domain; the contract lives only in a help string. | If the solver's flag is renamed or its accepted charset differs, the probe still accepts the value and produces a misleadingly confident comparison. | Add a one-line note/test asserting the solver's `--egress-id` default and validation match, or share a single constant/validator between `scripts/stealth_check.py` and the solver entrypoint.

VERDICT: PASS
