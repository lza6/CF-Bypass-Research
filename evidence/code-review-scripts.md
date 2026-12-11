# 独立代码复审

- generated_at: 2026-12-11T20:34:05
- duration_sec: 489.7
- diff_bytes: 12959
- untracked_included: (none)
- exit_code: 0

---

> **SUPERSEDED-BY 1f8218d（2026-12-11）**：本报告所列 P1/P2 的修复已全部提交进 HEAD
> （deploy dotfile 复制+.nojekyll 断言 / rotate 扫描目录+单句柄+tmp 改名 / copy 字符串精确断言+aria-live /
> CDP 门控 / ui-shots label 选择+try-finally+theme 守卫 / check-bundle 三桶零兜底 / requirements 读取）。
> 复验因 claude API 网络中断（ECONNREFUSED / TLS EOF / 900s timeout，6+ 次，含本地代理）未能重跑；
> 原 VERDICT 与 findings 保留为历史记录，不做改写。等价验证：本地 e2e 39/39、test_runpy 19 passed、
> pytest 1304 passed、verify 15 步绿。

P1 | scripts/deploy-gh-pages.ps1:51 | `Copy-Item (Join-Path $root 'site/out/*')` uses a wildcard, which excludes dot-files in PowerShell, so the `.nojekyll` file created two lines earlier never reaches the worktree | GitHub Pages runs Jekyll on the branch; `_next/` is treated as a private dir and stripped, so the deployed site serves HTML with 404s for all CSS/JS chunks | copy with an explicit enumeration: `Get-ChildItem -Force (Join-Path $root 'site/out') | Copy-Item -Destination $worktree -Recurse -Force`, or copy the directory itself and assert `.nojekyll` exists in `$worktree` before `git add`.

P1 | scripts/rotate_logs.ps1:13 | the scan is `Get-ChildItem -Path $root -Filter "*.log" -File` (non-recursive, repo root) while the archive/log target is `solver\logs\archive`, i.e. the solver logs live in `solver\logs` one level down | on a real run no solver log matches, the loop body never executes, the script exits 0 and logs grow past `-MaxMB` forever while the operator believes rotation is active | scan the actual log directory (`Join-Path $root 'solver\logs'`) or add a `-LogDir` parameter, and emit a "0 files rotated" line so a silent no-op is visible.

P2 | scripts/deploy-gh-pages.ps1:54 | `git commit` exits 1 when the export is byte-identical to the previous deploy, and the script treats any non-zero exit as `git commit failed` | re-running deploy on an unchanged build aborts with a scary error after the worktree has been wiped and repopulated, misreporting a healthy no-op as a failure | check `git -C $worktree diff --cached --quiet` and skip commit/push with a "nothing to deploy" message, or use `git commit --allow-empty`.

P2 | scripts/rotate_logs.ps1:20-27 | `$src`, `$dst`, `$gzip` are not disposed on the exception path (no `using`/`try-finally`), and the `.gz` is written under its final name | if `CopyTo` throws mid-archive, handles stay open on the log and archive until GC, the next run hits the exclusive-open SKIP path, and `archive\*.gz` contains a truncated, unreadable gzip that looks like a valid backup | write to `$gz.tmp`, wrap streams in `try/finally { Close() }`, and rename to `$gz` only after the gzip is finalized.

P2 | scripts/rotate_logs.ps1:25-27 | the truncate happens on a freshly opened handle after the snapshot, so any bytes the solver appends between end-of-copy and `SetLength(0)` are dropped | log lines emitted during that window (e.g. the crash line that triggered interest) are silently lost, and the `rotate.log` entry still says "truncated" as if complete | keep a single shared `ReadWrite` handle, record the copied length, and after archiving `SetLength(copiedLength)` (or copy-after-truncate with the same handle) instead of truncating to 0 from a second handle.

P2 | scripts/review_diff.py:130-137 | the `--base` branch returns early and silently drops the worktree and untracked-file portions for the same paths, and `main` prints only `diff bytes=... untracked_included=0` with no indication that local changes were skipped | an operator runs a release review while edits are still uncommitted; the model reviews stale committed content and passes it, and the printed `untracked_included=0` is indistinguishable from "there were none" | when `--base` is set, run `git status --porcelain -- <paths>` and print a warning (or append a `[NOTE: N uncommitted paths excluded]` line) so the omission is visible in the prompt.

VERDICT: FAIL
