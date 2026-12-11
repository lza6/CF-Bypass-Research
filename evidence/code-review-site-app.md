# 独立代码复审

- generated_at: 2026-12-11T17:51:01
- duration_sec: 381.3
- diff_bytes: 21853
- untracked_included: (none)
- exit_code: 0

---

**Findings**

P2 | site/app/globals.css:336 | At `max-width: 360px` the brand wordmark (`.brand__text`) is set to `display: none`, which removes it from the accessibility tree as well as the layout. The remaining `.brand__mark` is a decorative gradient span with no text. | If `SiteHeader`'s brand `<a>` has no `aria-label`, narrow-viewport users get an unnamed "link" in the a11y tree — a WCAG 2.4.4/4.1.2 failure that only reproduces on small screens, so it will not show up in the desktop review the diff was tested with. | Either keep the text with a visually-hidden/sr-only utility (`.sr-only { position:absolute; clip-path: inset(50%); … }`) instead of `display:none`, or add an explicit `aria-label` to the brand link in `SiteHeader`.

P2 | site/app/globals.css:315 | `.footer p a { padding-block: 9px; }` adds vertical padding to *inline* anchors inside footer paragraphs. Inline padding does not affect line box layout, so the enlarged hit area overlaps the text lines immediately above and below. | On touch, tapping the line just below a footer link activates the link (mis-navigation), and adjacent links in the same paragraph can have overlapping tap regions. The change also silently reflows nothing, so the "comfortable tap height" intent is not actually achieved in layout. | Give the footer links `display: inline-block` / `inline-flex` with `min-height` and matching line-height, or convert them to block-level list items; do not rely on padding on inline boxes.

P2 | site/app/globals.css:207 | `contain: layout paint` on `.scene` establishes a new containing block and stacking context for the absolutely positioned overlays (`.scene__labels`, `.scene__controls`, `.scene__panel`). Paint/layout containment also clips descendants to the padding box. | Any overlay that currently positions against a further ancestor now re-anchors to `.scene`, and overlays with a `z-index` above the sticky header (`z-index: 40`) can no longer paint over it — e.g. a scene control panel/tooltip will be hidden behind the scrolled header instead of layering above it. The clipping of focus outlines on `.scene__controls button` is likewise new behavior beyond the existing `overflow: hidden` (which only clipped overflow, not containment-fixed descendants). | Use `contain: layout style` (or no containment, since `overflow: hidden` already handles clipping) and verify overlay z-index/positioning against the header manually.

P2 | site/app/(en)/en/layout.tsx:21 | `themeColor` literals were changed (`#0f1419`→`#06080d`, `#f6f8fa`→`#f4f7fb`) but the diff contains no matching change to the `--bg` / light-theme token in `globals.css`, and the two hex pairs are duplicated verbatim in the zh layout. | If `--bg` is still `#0f1419`/`#f6f8fa` (the previous themeColor values look like exactly those tokens), iOS/Android browser chrome now renders a different shade than the page background — a visible seam on every load — and the drift must be fixed in three files next time the palette changes. | Confirm `--bg` equals the new literals; regardless, export the palette from `site/lib/metadata` (or a token module) and build `themeColor` from that single source instead of repeating hex values in both layouts.

P2 | site/app/globals.css:59 | `viewport-fit=cover` is newly enabled, but only horizontal safe-area insets are compensated (`body { padding-inline: … }`); no `safe-area-inset-top`/`-bottom` is applied to the sticky `.site-header` or the footer. | In installed/standalone mode or landscape on a notched device, the sticky header can sit under the status bar/notch and the footer under the home indicator, with page content scrolling behind the un-inset strips; the previous behavior (no `cover`) at least kept content inside the safe area. | Add `padding-top: env(safe-area-inset-top)` to `.site-header` (or `padding-block` on `body`) and `padding-bottom: env(safe-area-inset-bottom)` on the footer, or scope `viewport-fit: cover` behind the same test that verified the notch case.

VERDICT: PASS
