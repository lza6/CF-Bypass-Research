# 独立代码复审

- generated_at: 2026-12-11T17:52:41
- duration_sec: 62.0
- diff_bytes: 12047
- untracked_included: (none)
- exit_code: 0

---

Reviewed both files: the bulk is quote/format normalization; behavioral deltas are the brand `aria-label`, the required `TableWrap` `label` with `role="region"`, and unchanged logic in `languageTarget`, scroll listener, and menu markup.

P0: none

P1: none

P2 | site/components/SiteHeader.tsx:79-84 | Desktop nav marks the active page with `aria-current="page"`, but the mobile nav rendered inside `<details>` never sets it (it also drops the `active` computation) | A screen-reader or keyboard user who opens the mobile menu cannot tell which page is current, unlike the desktop nav — the two navigations describe the same links inconsistently | Compute `active` in the mobile map as in the desktop nav and pass `aria-current={active ? "page" : undefined}`.

P2 | site/components/ui.tsx:128-136 | `label` is now a required `string`, but nothing prevents an empty/whitespace value, which yields `role="region" aria-label=""` — an unnamed landmark (noise in the landmark list) | A caller passing `label=""` or a value that's blank after trimming produces a region announced only as "region" with no name, defeating the accessibility fix this change introduces | Either validate/normalize (fall back to omitting `role="region"` when the trimmed label is empty) or type it as a non-empty string at the call sites.

P2 | site/components/SiteHeader.tsx:13-15 | `languageTarget` maps the zh styleguide path `'/styleguide/'` to `'/en/'`, silently discarding the page segment, while every other zh path is preserved | Clicking the language toggle from the Chinese styleguide page lands on the English home page rather than an English equivalent, so the toggle appears to reset navigation | Map `/styleguide/` → `/en/styleguide/` (or hide/redirect the toggle there) instead of collapsing to the locale root.

VERDICT: PASS
