# Audit: Hero (`sections/hero`), 2026-10-17

Scope: `sections/hero/hero.js`, `sections/hero/hero.css`, the hero markup in `index.html`, the hero layer and title assets. Code-level only, after the 2026-10-16/17 critique fixes. Mobile/responsive is out of scope for v1 (PLAN Phase 9 rules); it is scored but not raised as work.

Detector (`impeccable detect --json sections/hero`): 0 findings.

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 2 | The two serif lines fail 3:1 over the bright cloud, haze included |
| 2 | Performance | 3 | The curtain waits for all 7 layers (2.0–3.9 MB), found only after JS runs |
| 3 | Responsive | 1 | Desktop-only by design (v1 scope), not counted as work |
| 4 | Theming | 3 | Raw black in the bottom gradient; 25px line size has no token |
| 5 | Implementation integrity | 3 | Dead option paths and stale comments in the fly-through queue |
| | **Total** | **12/20** | Acceptable (11/16 without the out-of-scope row) |

## Integrity verdict: pass

The hero is a coherent, product-specific system: a named role-curve set (`EASE`), one fade constant shared through the contract (`HERO_FADE_START` → `sky-clear`, `heroFlight`), reduced motion as a real alternative built by `gsap.matchMedia`, and comments that explain the why. The issues below are leftovers, not drift.

## Findings

### P1

**[P1] Serif lines fail contrast over the cream cloud**
- Location: `hero.css` `.hero-title-line` and `::before` haze; "Creative Portfolio" and "Filmmaker · Photographer · Editor".
- Category: Accessibility. WCAG 1.4.3 (25px counts as large text, so the bar is 3:1).
- Evidence: the 7 layers composited at 1920×1080 at rest, Alabaster text against each pixel under the lines, with the haze's strongest value (32% Cod Gray) applied everywhere, which is the best case. Creative Portfolio: median 1.98:1, 59% of the area under 3:1. Role line: median 3.55:1, 43% under 3:1. Worst spots ~1.7:1. The 2px text shadow helps the eye but does not count.
- Impact: the role line is the only text that says what Najah does; on the bright part of the tower it is hard to read, worse on a washed-out laptop screen.
- Fix options (Najah chooses; the lighter haze was a deliberate pick): a stronger haze core (about 55–60% gets the role line's median past 3:1, the tag needs more), or ink the lines in Cod Gray with a light haze where they sit on cream, or nudge their position onto the tower's shadow side.
- Command: `/impeccable colorize` or `/impeccable typeset`.

### P2

**[P2] Curtain waits for every layer, discovered late**
- Location: `hero.js` `revealWhenDecoded()`, `layerWidth()`.
- Category: Performance (LCP).
- The URLs are chosen in JS, so the browser only starts fetching 2.0 MB (2560 set) or 3.9 MB (3840 set) after the module runs, and the black holds until all 7 decode (8 s cap). On a mid-range connection the first frame is several seconds of black.
- Fix: `<link rel="preload" as="image">` the sky and main cloud with `media` queries that mirror `layerWidth()`'s cut-off, and lift the curtain once the layers that fill the frame (sky, main, foreground) have decoded, letting stars and moon fade in after.
- Command: `/impeccable optimize`.

**[P2] Title lockup is a 481 KB PNG, upscaled on retina**
- Location: `resources/Najah Luthfi.png` (1148×504), shown at up to 800 CSS px.
- Category: Performance / quality.
- At DPR 2 it needs 1600 px and gets 1148, so the name, the page's `h1` and the first thing anyone reads, is drawn soft, and it is the hero's largest single file after the layers.
- Fix: export from the master at 1600 and 2400 wide as WebP (likely under 100 KB each) with `srcset`; or SVG if the lettering is vector.
- Command: `/impeccable optimize`.

**[P2] `will-change` left on at rest on full-screen layers**
- Location: `hero.css` `.hero-layer` (`transform, filter, opacity`), `.hero-text-hit-area` (`transform, filter, opacity`), `.hero-bottom-gradient` (`opacity`).
- Category: Performance.
- Seven 105vw × 105vh layers and the title each carry a `filter` hint that nothing animates any more (the blurs were removed). The layers do fade as they push in, so `transform, opacity` is right; the bottom gradient's hint dies with the gradient.
- Fix: drop `filter` from `.hero-layer` and `.hero-text-hit-area`. (Corrected after the audit: the first draft said the layers don't fade.)
- Command: `/impeccable optimize`.

**[P2] The chevron's bounce never stops (already on PLAN as Later)**
- Location: `hero.css` `.scroll-indicator` `animation: bounce 2s infinite`.
- Category: Accessibility. WCAG 2.2.2.
- Reduced motion stops it, but with motion on it loops forever next to the content. Covered by the site-wide pause control item in PLAN Phase 9; a cheap interim is to run it a few times (`animation-iteration-count: 3`) and rest.
- Command: `/impeccable animate`.

### P3

**[P3] Dead options and stale comments in the fly-through**
- Location: `hero.js` lines 200–206, 226–227; `index.html` "Canvas is injected here by hero.js".
- `item.blur` and `item.bgAlpha` are read but no item sets them; the "(removed blur for perf)" / "Reduced blur" notes describe history; there is no canvas in the hero. The `opacity: null` vs undefined rule (`undefined` means fade to 0) is easy to misread.
- Fix: drop the two dead branches and the comments; consider `fade: false` instead of `opacity: null`.
- Command: `/impeccable polish`.

**[P3] Raw colour and dead type rules**
- `hero.css` `.hero-bottom-gradient` uses `rgba(0, 0, 0, 0.7)`, off-palette black (on the progress.md list for Najah); `color-mix(in srgb, var(--color-cod-gray) 70%, transparent)` would match the rest of the hero. `.scroll-indicator` still sets `font-size`, `text-transform`, `letter-spacing` and `font-family` with no text left in it. `25px` is already flagged in progress.md.
- Command: `/impeccable polish`.

**[P3] Nav links have no designed focus ring**
- `shared/nav/nav.css` has no `:focus-visible` rule, so the nav falls back to the browser default while the hero's buttons and chevron got the Alabaster hairline. Not the cause of the parked Tab puzzle by itself (a default ring still shows), but worth checking in the same console session.
- Command: `/impeccable polish`.

## Patterns

- Motion work moved on (blurs removed, role curves added) but the CSS hints and queue options from the earlier version stayed behind. One sweep of what the fly-through actually animates would clear `will-change`, the dead branches and the comments together.
- Assets were upgraded for the layers (WebP, two sizes) but not for the title lockup, which now lags them.

## Working well

- Reduced motion is a real alternative: a one-screen pin, crossfade only, no parallax, instant glide, chevron still.
- Faded controls leave the tab order and hit testing (`autoAlpha`, the nav's `inert`).
- The decode curtain, `sky-clear` and the idle parallax keep the GPU quiet when nothing can be seen.
- Keyboard: the `h1`, a real button for the chevron, Alabaster focus rings sized for 3:1, Tab into Works playing the fly-through.
- `heroFlight` keeps Works' arrival in the videos section, so the hero never reaches into another section.

## Recommended order

1. [P1] `/impeccable colorize`: the serif lines' contrast (Najah picks the approach).
2. [P2] `/impeccable optimize`: preload + earlier curtain, title lockup as sized WebP, `will-change` trim.
3. [P2] `/impeccable animate`: chevron bounce rests after a few loops (or wait for the pause control).
4. [P3] `/impeccable polish`: dead branches, comments, raw black, chevron type rules, nav focus ring.
