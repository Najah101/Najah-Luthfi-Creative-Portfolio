# Audit: Hero (`sections/hero`), 2026-10-20

Scope: `sections/hero/hero.js`, `sections/hero/hero.css`, the hero markup in `index.html`, the hero layer and title assets, and the shared `<industrial-btn>` as the hero uses it. Code-level only, after the 2026-10-17 → 10-20 audit fixes. Re-audit of `2026-10-17__sections-hero.md`. Mobile is out of scope for v1; short desktop windows are in scope.

Detector (`impeccable detect --json sections/hero/hero.css sections/hero/hero.js`): 0 findings.

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 2 | Serif lines and button labels still under AA on the bright cloud (accepted by Najah); chevron bounce loops forever |
| 2 | Performance | 3 | Curtain still waits on all 7 layers found late (deferred to the logo intro); fonts not awaited |
| 3 | Responsive | 1 | Desktop-only by design; on windows under ~650px tall the role line runs into the buttons |
| 4 | Theming | 3 | Spacing written as raw rem that equals tokens; 25px line size still has no token |
| 5 | Implementation integrity | 4 | Coherent; one stale comment, one custom property set on `body` |
| | **Total** | **13/20** | Acceptable (12/16 without the out-of-scope row; was 12/20) |

## Integrity verdict: pass

Every item from the last audit that Najah chose to fix is fixed and checks out in code: `will-change` is `transform, opacity` on the layers and title, the bottom gradient and dead queue options are gone, the title is a 3000px export served by `srcset` with real width/height, the nav has a focus ring. The system stays specific to this site: role curves (`EASE`), one fade constant in the contract (`HERO_FADE_START` → `sky-clear`, `heroFlight`), reduced motion as its own build.

## Findings

### Accepted (not counted as work)

**Serif lines and hero button labels under AA contrast**: Najah accepted these on 2026-10-20 (progress.md). Recorded here so it isn't lost: the role line and "Creative Portfolio" measured a median ~3.5:1 and ~2:1 over the cream (3:1 needed at 25px), and the button labels at 40% Cod Gray glass ~2.3:1 on the brightest cream (4.5:1 needed). PRODUCT.md's target is WCAG 2.2 AA, so this is a known gap against the stated target. That's why Accessibility scores 2.

### P2

**[P2] Role line runs into the buttons on short windows**
- Location: `hero.css` `.hero-subtitle` (placed from the centre) vs `.hero-bottom-text` (placed from the bottom).
- Category: Responsive (desktop).
- Evidence: the title is 800 × 342px at any width over ~1143px. The role line's box ends ~201px below the centre; the buttons' top is ~124px above the bottom (1rem + 24px chevron + 2rem + 52px button). They meet at a viewport height of ~650px. A 1366×768 laptop in a browser is ~657px tall, leaving a 4px gap with the haze already over the buttons. At 1280×720 (~600px tall) they overlap by ~14px.
- Impact: on common laptop screens the line that says what Najah does sits on top of the glass buttons, the first frame looks broken, and both get harder to read.
- Fix: limit the title's size by height as well as width, e.g. `width: min(70vw, 800px, 120vh)`, with `sizes` to match. Or move the lockup up on short windows (`max-height` media query) so the role line clears the buttons. Check it at 1366×657 and 1280×600.
- Command: `/impeccable layout`.

**[P2] Chevron bounce never stops** (on PLAN as Later)
- Location: `hero.css` `.scroll-indicator` `animation: bounce 2s infinite`.
- Category: Accessibility, WCAG 2.2.2.
- Still loops forever with motion on. The site-wide pause control in PLAN Phase 9 covers it. A cheap stopgap is `animation-iteration-count: 3`.
- Command: `/impeccable animate`.

### P3

**[P3] Curtain lifts without waiting for the fonts**
- Location: `hero.js` `revealWhenDecoded()`.
- The curtain waits for the title and the layers but not for Libre Baskerville italic (`display=swap`). On a slow font load the two serif lines can show in Georgia and swap mid-fade, the one visible glitch in an otherwise clean opening. Fix: push `document.fonts.ready` into `decodes`. When the logo intro is built, it should keep this.
- Command: `/impeccable optimize`.

**[P3] Title image has no fetch priority**
- Location: `index.html` `.hero-image-title`.
- It's the `h1` and the likely LCP element, but it starts at default priority while the browser is also fetching the layers. Add `fetchpriority="high"`. This is the one cheap part of the deferred loading work that doesn't depend on the logo intro.
- Command: `/impeccable optimize`.

**[P3] Raw spacing that matches tokens**
- Location: `hero.css` `.hero-bottom-text` `bottom: 1rem` (= `--space-sm`), `.hero-buttons` `margin-bottom: 2rem` (= `--space-md`).
- GEMINI.md: never hardcode a value that has a token. `gap: 1.5rem`, the chevron's `padding: 0.25rem` and its `inset: -2.25rem` have no token. Leave them, or flag them alongside the 25px.
- Command: `/impeccable polish`.

**[P3] Hero buttons' hover bounce ignores reduced motion** (shared)
- Location: `shared/components/industrial-btn.css` `.industrial-btn:hover { animation: buttonBounce }`. There's no `prefers-reduced-motion` rule in that file.
- A 3px hop is small, but it's the only motion left in the hero under reduced motion that the hero didn't choose. Affects Contact's buttons too. Shared change; flag it.
- Command: `/impeccable animate`.

**[P3] Small tidy-ups**
- `hero.js` L194: "Move down instead of scale" is a note about history. The line above already says why.
- `hero.js` `updateImageHeight()` sets `--hero-image-height` on `document.body`. Only `#hero` reads it, so set it on `container` to keep the hero's state inside the hero.
- `index.html` head: the "We will need to load a web font for Inter… Didot/Bodoni" comment is stale (site-wide, not hero).
- Command: `/impeccable polish`.

### Still open from before

- **Tab order** (progress.md FLAG, 2026-10-17): first Tab showing the ring on the chevron. Nothing in the hero code explains it: the directory starts `inert`, and the nav is only made inert past 0.95 of its scroll-away. The nav focus ring added on 10-17 may have been the cause (focus reached the nav links with no visible ring). Najah to re-check in the browser before anyone digs further.
- **Loading wait** (curtain until all layers decode, URLs found only after JS): parked for the logo intro (PLAN).

## Patterns

- Layout is placed from two anchors: the title block from the centre, the controls from the bottom. Nothing stops them meeting as the window gets shorter. Any later hero additions need a height check.
- Each hero fix has stayed inside the hero (the 40% glass and the haze are scoped in hero.css; Contact's buttons are untouched). Keep doing that.

## Working well

- Last audit's fixes all landed cleanly. The detector is still at 0.
- Reduced motion is a real alternative: one-screen pin, crossfade only, no parallax, instant jumps, still chevron.
- Faded controls leave hit testing and Tab (`autoAlpha`, nav `inert`). Keyboard focus entering Works early plays the fly-through.
- The GPU stays quiet when nothing shows: idle parallax, the WebGL background held until `sky-clear`, layer size picked by viewport × DPR.
- Comments explain the why throughout (curve roles, backdrop-root traps, haze reach).

## Recommended order

1. [P2] `/impeccable layout`: role line vs buttons on short windows.
2. [P2] `/impeccable animate`: chevron stops after a few loops (or wait for the pause control); reduced motion for the button hop.
3. [P3] `/impeccable optimize`: `document.fonts.ready` before the curtain, `fetchpriority="high"` on the title.
4. [P3] `/impeccable polish`: spacing tokens, the stale comment, `--hero-image-height` on `#hero`.
