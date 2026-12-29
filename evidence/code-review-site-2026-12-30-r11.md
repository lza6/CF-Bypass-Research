# 独立代码复审

- generated_at: 2026-12-30T04:45:28
- duration_sec: 32.3
- diff_bytes: 5172
- untracked_included: (none)
- exit_code: 0

---

P2 | site/content/site.ts:442 (zh) and :867 (en) | The 6.10.1 changelog body embeds hard performance claims ("3119.5 QPS / p99 4.99ms", "实测") in prose, even though the changelog lede states "只列能力变化，不列营销数字" and the benchmarks page is the designated place for measured numbers (each entry carrying `measuredAt`, `conditions`, `source: docs/facts.json`). | If the loadtest is re-run or the fake-backend conditions change, this prose figure silently drifts from `docs/facts.json`/`BENCHMARKS` and operators will read a stale, unqualified number as current; it also contradicts the page's own "no marketing numbers" promise. | Move the QPS/p99 figure into a `BENCHMARKS` entry with explicit `conditions` (flare mode, fake solver backend) and `source`, and have the changelog entry reference the capability ("flare-mode loadtest baseline added") without inline numbers, or at minimum drop "实测"/"measured".

P2 | site/data/benchmarks.ts:151 | `tests.go` is bumped to 60 with `measuredAt: "2026-12-29"`, but its `conditions` remain the bare string "go test" and there is no corresponding note of which test was added, while the parallel `tests.python` entry records a passed/skipped breakdown. | When someone reconciles `docs/facts.json` against the site, a bare "go test" count gives no way to tell whether the +1 comes from the new `gocfsolve` client tests or from a re-collection, making the "verified" status weak. | Mirror the Python entry's convention: record the collected/passed/skipped breakdown (e.g. "go test ./... (60 passed)") so the number is reproducible from the page's conditions alone.

VERDICT: PASS
