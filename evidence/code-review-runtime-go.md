# 独立代码复审

- generated_at: 2026-12-14T09:16:36
- duration_sec: 119.4
- diff_bytes: 72890
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | run.py:420 (cmd_review `areas`) | The old `("runtime", [... "run.py", ".github", "site"])` area covered the whole `site/` tree; the replacement enumerates only `site/app`, `components`, `lib`, `content`, `data`, `next.config.ts`, `package.json`, `public`, `scripts`, `tests`, `README.md`. Site-root files such as `site/playwright.config.ts`, `site/tsconfig.json`, `site/package-lock.json`, `site/next-env.d.ts`, `site/eslint.config.*`, `site/lighthouserc*` now belong to **no** area. | A PR that bumps dependencies (`site/package-lock.json`) or weakens the Playwright/TS config together with any solver change yields EMPTY-DIFF/SKIP for the site areas, the solver area returns PASS, and `cmd_review` prints `VERDICT: PASS` — the operator believes the whole diff was reviewed when those files were never fed to a reviewer. | Add a catch-all site area (e.g. `("site-config", ["site/playwright.config.ts", "site/tsconfig.json", "site/package-lock.json", "site/next-env.d.ts", "site/lighthouserc.json"])`) or keep a residual `site` area; assert in `tests/test_runpy.py` that every top-level file under `site/` is matched by at least one area path.

P2 | run.py:370 (`cmd_review` docstring) | Docstring still states the diff is "拆成 solver / runtime / tests 三份", while the code now runs 13 areas including `runtime-go`, `site-app`, `site-tooling`. | Someone diagnosing the 1800 s timeout or reading `evidence/code-review-*.md` looks for three reports that do not exist, and mis-attributes the timeout to the wrong area. | Restate the docstring as "按领域切分（含 site-app / site-tooling 等）", or drop the count and point to the `areas` table.

VERDICT: FAIL
