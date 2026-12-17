# 独立代码复审

- generated_at: 2026-12-17T16:04:06
- duration_sec: 133.3
- diff_bytes: 26272
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/data/benchmarks.ts:128 | `tests.python` keeps the same id/label/unit ("Python tests", count) but its value now reports the pytest *collected* count (1466, including 9 skipped) rather than a passed count, and only the `conditions` string reveals the split | Readers of the benchmark strip (or anything consuming the id) see "Python tests = 1466" while only 1457 actually pass; if previous measurements were pass-counts, the trend line silently jumps and overstates results | Set `value` to 1457 (passing) and put the collected/skip split in `conditions`, or rename the metric/label to "Python tests collected" and set `unit` accordingly so the number's meaning is unambiguous.

P2 | site/content/site.ts:440 (zh) and :857 (en) | Changelog copy embeds self-referential acceptance assertions ("独立复审 PASS", exact pytest/E2E/UI counts) directly in shipped site content; these are not generated from `docs/facts.json` | When the next run's counts change or an independent review is not performed, the public changelog still asserts a PASS with stale numbers, and there is no source-of-truth check tying it to the benchmark data | Keep changelog bodies to capability changes and move test/review numbers to the `BENCHMARKS` data (already synced from `docs/facts.json`) or a generated section.

VERDICT: PASS
