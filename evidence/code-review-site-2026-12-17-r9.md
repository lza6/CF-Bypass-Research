# 独立代码复审

- generated_at: 2026-12-17T12:46:18
- duration_sec: 148.8
- diff_bytes: 26261
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/scripts/check-env.mjs:46 | The new invariant ("a URL path must equal SITE_BASE_PATH") is still bypassed whenever `NEXT_PUBLIC_SITE_URL` is unset under `SITE_ALLOW_PLACEHOLDER=1`; the placeholder branch returns `http://localhost:3000` regardless of `SITE_BASE_PATH` | A local prefixed build with `SITE_ALLOW_PLACEHOLDER=1 SITE_BASE_PATH=/repo` (e.g. an ad-hoc run of the basepath flow) emits canonical/OG/hreflang URLs at `/` while assets/links are under `/repo`, which is exactly the disagreement the README now claims is rejected | In the placeholder branch append `envBase` to the localhost canonical (or explicitly reject/diagnose the placeholder + `SITE_BASE_PATH` combination), and add a test pairing `SITE_ALLOW_PLACEHOLDER=1` with `SITE_BASE_PATH`.

P2 | site/content/site.ts:443 | The zh 6.9.1 entry lists "默认窗口改为 25 分钟（1500s 上限）" under 站点修正 (site fixes), while the en entry says "the default window is stated as 25 minutes"; a reader cannot tell whether runtime defaults changed or only the copy was corrected | If the 1500s cap was already in effect, "改为" falsely advertises a behavior change in a changelog that claims to list capability changes; if the default really changed, burying it under site fixes understates a runtime change (and no code/test reference is given) | Use the same "已更正站点文案为 25 分钟" phrasing as the en entry (and move it out of 站点修正 only if the runtime default actually changed, citing the code change).

P2 | site/components/pages/Docs.tsx:23 | `id="api"` is now the target of two homepage CTAs, but the diff gives no evidence that `Section` accepts or forwards an `id` prop; if it only destructures `title/titleAs/lede/tight/children`, the prop is dropped and no anchor element exists in the exported HTML | Both new `/docs/#api` links navigate to `/docs/` and silently fail to scroll (the URL hash changes, so a pathname-only UI-matrix assertion would not catch it) | Confirm `Section` spreads `id` onto its `<section>` (or wrap `TableWrap` in an explicit element with `id="api"`), and add an assertion over the exported docs HTML / UI matrix that `id="api"` exists and the CTA lands on it.

VERDICT: PASS
