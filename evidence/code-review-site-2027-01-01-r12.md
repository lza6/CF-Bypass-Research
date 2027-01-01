# 独立代码复审

- generated_at: 2027-01-01T19:19:33
- duration_sec: 48.7
- diff_bytes: 4087
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/content/site.ts:440 | New 6.12.0 changelog item carries the same date `2027-01-01` as the pre-existing 6.11.0 entry directly below it, so the public changelog asserts two distinct releases on the same day; looks copy-pasted from the 6.11.0 block | If 6.11.0 actually shipped earlier, the changelog misstates release chronology, and any date-driven consumers (sitemap lastmod, generated feeds) inherit the wrong date | Verify the real 6.11.0 release date against docs/facts.json / CHANGELOG.md and correct whichever entry is wrong.

P2 | site/content/site.ts:443 | User-facing 6.12.0 body embeds internal review-round narration ("复审 r1 FAIL → r2 FAIL → r3 PASS 收口", en: "Review r1 FAIL → r2 FAIL → r3 PASS"), and the zh `changelog.description` meta also carries "复审 r1–r3 收口" while the en meta description omits it | Readers of the public changelog see QA churn instead of capability notes, and the zh/en meta descriptions diverge in content, so localization parity checks on description fields cannot catch real divergence because one side legitimately lacks the sentence | Drop the review-round sentence from the shipping changelog (keep it in CHANGELOG.md or the evidence reports) and keep zh/en meta descriptions semantically aligned.

VERDICT: PASS
