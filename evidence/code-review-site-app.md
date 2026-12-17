# 独立代码复审

- generated_at: 2026-12-17T17:18:42
- duration_sec: 560.3
- diff_bytes: 26272
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | site/components/pages/Docs.tsx:18 | The quickstart block is relabeled "PowerShell", but its lines include `curl http://127.0.0.1:8878/health` with an expectation of raw `state=ready` output. In Windows PowerShell 5.1 `curl` is the `Invoke-WebRequest` alias, so users get formatted response-object output rather than the raw body. | A Windows user following the now PowerShell-labeled quickstart may conclude `/health` failed or returned the wrong payload. | Keep the cross-shell label or use `curl.exe` / `Invoke-RestMethod` explicitly in the block.
P2 | site/data/benchmarks.ts:128 | `tests.python` is bumped to 1466 (collected, with 9 skipped) while declaring `source: "docs/facts.json"` and `status: "verified"`, but `docs/facts.json` is not updated anywhere in this diff. | An operator or automated consistency check comparing the benchmark against its declared source will see the source still disagreeing with the published "verified" number. | Update `docs/facts.json` in the same change, or point `source` at the new evidence.
P2 | site/components/pages/Home.tsx:79 | The new cross-page `#api` links are not accompanied by any test (the changelog still reports UI 70, unchanged), and the anchor depends on the custom `Section` component forwarding `id="api"` through to the DOM in the static export. | If `Section` does not forward `id`, or the exported `docs/index.html` lacks the anchor, all gates pass while both home CTAs silently land at the top of the docs page. | Add an export/UI assertion that `out/**/docs/index.html` contains `id="api"` and that the home CTA href resolves to `docs/#api`.

VERDICT: PASS
