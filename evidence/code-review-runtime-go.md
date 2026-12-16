# 独立代码复审

- generated_at: 2026-12-17T01:16:44
- duration_sec: 271.0
- diff_bytes: 89678
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | .github/workflows/ci.yml:185 | The "pinned" native prerequisites are only installed when absent (`if (-not (Get-Command nasm ...))`, `Test-Path libclang.dll`), and the installed version is never compared to `$pin`; an image that already ships a different nasm/LLVM is silently accepted. | A runner image update ships nasm 2.16 instead of the pinned 3.2.0, the build succeeds with an unpinned assembler, and only the informational `manifest.json` records the drift — no gate fails. | After locating/installing, assert `(nasm -v)` / LLVM file version starts with the pinned version and throw on mismatch (or always install into a job-local toolchain dir and prepend it to PATH).

P2 | .github/workflows/ci.yml:250 | `Copy-Item target\release\challenge.exe ...` / `profiles\safari-26-ios.json` / `LICENSE` run without `-ErrorAction Stop` or `Test-Path`. In pwsh, a missing source for Copy-Item is a non-terminating error, so the step ends on a successful `Set-Content` and the job goes green. | `LICENSE` is absent from the pinned cfsolve ref: the artifact uploads without it, `manifest.json`/`SHA256SUMS` simply list three files, and nothing signals a partial artifact to consumers. | Add `-ErrorAction Stop` (and an explicit `Test-Path` for `LICENSE`), or verify the artifact directory contains the expected 4-file set before writing the manifest.

P2 | run.py:545 | `_review_uncovered` collects paths from both `git diff --name-only review_base..HEAD` and `git status --porcelain`, without deduplication. | In `--review-base` mode a file committed in the range and then edited again in the worktree is appended twice, so the "未归属任何领域的代码改动" line repeats the same path and the FAIL reason looks like two different files. | Deduplicate `rels` (e.g. `dict.fromkeys(rels)` or a set while preserving order) before filtering.

P2 | run.py:650 | `timeout = int(getattr(a, "timeout", 0) or 1800)` silently rewrites `--timeout 0` to 1800, while negative values are forwarded verbatim as `--timeout -1`. | An operator passing `--timeout 0` (expecting "no per-domain cap") gets an undocumented 30-minute cap per domain — with 12 domains, a hung `claude` costs up to 6 hours instead of failing fast; `--timeout -5` is passed through to `review_diff.py` with undefined behavior. | Validate with an argparse `type` that rejects non-positive values (`if v <= 0: raise argparse.ArgumentTypeError`), and use `getattr(a, "timeout", 1800)` without the `or` fallback.

P2 | .github/workflows/ci.yml:163 | The header comment advertises that this job produces Windows binaries with a "固定 SHA", but the build is not reproducible (`generated_at` timestamp inside `manifest.json`, fresh compile each run) and nothing compares the resulting `SHA256SUMS` against a checked-in/pinned expected value. | An operator who reads the workflow header and pins `challenge.exe`/`capture-proxy.exe` hashes from one run will see every subsequent run produce different manifest/artifact hashes, with no signal that the "fixed SHA" guarantee does not exist. | Either reword the comment to "built from a pinned source ref" or add an expected-hash check (pin the four file hashes from a known-good build and fail the job on mismatch).

VERDICT: PASS
