# Audit: Videos + Stills (2026-10-06)

Scope: the videos carousel, All Works, the video detail overlay, the stills row, All Stills and the still viewer, plus the shared parts they use (`shared/components`, `shared/media`, `shared/detail-overlay`). Desktop only: responsive isn't scored because mobile is post-v1 (GEMINI.md). This audit follows the critique fixes committed on 2026-10-06 (fdb0857 to 84311c0).

## Health score

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 2 | All Works tiles, the stills row and All Stills tiles can't be reached by keyboard; overlays don't move or hold focus |
| 2 | Performance | 3 | Lean: grids built on first open, media unloaded off screen, pans are transform-only. Small hover cost in the stills row |
| 3 | Responsive | n/a | Not scored (post-v1) |
| 4 | Theming | 3 | Tokens are mostly used; a few off-palette literals and token easings typed out by hand |
| 5 | Implementation integrity | 3 | Coherent and specific to this site. Drag-pan logic is duplicated across both View Alls, plus some stale comments |
| **Total** | | **11/16** | **Good** (the same band as 14/20) |

## Implementation integrity verdict: pass

The system is specific to this site: the slate tags, the filmstrip slide, the uncrop flight, the crop marks and the red hairline language are shared through `viewer-nav`, `close-x`, `filter-pill` and `empty-note`. Nothing reads as a template.

The detector found 3 things:
- `view-all.css:306` animates width/height on a 14px aspect box: real, but negligible.
- `industrial-btn.css:43` animates width/padding on the ripple: real, but small.
- `industrial-btn.css:58` uses a bounce keyframe: a design call, not a defect.

## Findings

### P1: fix before release (WCAG 2.2 AA, PRODUCT.md target)

**P1-1. All Works tiles can't be reached by keyboard**
- Where: `view-all.js` `createGridTemplate`. `.grid-item` is a plain div with no tabindex or role.
- Impact: keyboard users can open only the 5 featured videos (through the carousel), never the rest of the catalogue. Fails 2.1.1.
- Fix: one tab stop into the grid, with arrow keys moving a roving focus across the visible tiles and Enter opening the focused one. Pan the canvas to keep the focused tile on screen.
- Command: `/impeccable harden`

**P1-2. Stills row and All Stills tiles can't be reached by keyboard**
- Where: `stills.js` (`.still-item`) and `view-all-stills.js` (`.moodboard-frame`).
- Impact: no still can be opened without a mouse. Fails 2.1.1.
- Fix: the same pattern as P1-1. For the row, focusing a tile should pause the auto-scroll and bring that tile into view.
- Command: `/impeccable harden`

**P1-3. Overlays don't manage focus**
- Where: All Works, All Stills and the video detail overlay. The still viewer gets this partly right.
- Impact:
  - On open, focus stays on the page behind, so Tab walks the hidden page under the overlay.
  - On close, focus isn't returned to where it was.
  - The video detail and both View Alls lack `role="dialog"` and `aria-modal`.
  - The still viewer moves focus to its X and returns it on close, but doesn't hold Tab inside.
  - Fails 2.4.3 and 4.1.2.
- Fix: one small shared helper, used by all four. On open it marks the page behind `inert`, focuses the close X and remembers the opener; on close it lifts `inert` and refocuses the opener. Add dialog roles and labels.
- Command: `/impeccable harden`

**P1-4. Reduced motion isn't honoured in most of the motion**
- Where: the carousel slide (1s expo plus 40px blur) and its entrance; All Works open, filter and close; All Stills open, filter and close; the stills row's endless auto-scroll and blur.
- Impact: PRODUCT.md requires reduced motion for the carousel and wipes. Only the still viewer, the viewer nav, the empty note and CLEAR ALL respect it today.
- Fix:
  - Under reduce, the carousel slides as a short crossfade with no blur.
  - The overlays fade instead of wiping, and filter swaps crossfade.
  - The stills row stands still.
- Command: `/impeccable animate`

**P1-5. The stills row moves forever with no pause** (WCAG 2.2.2)
- Already logged under Hero as the site-wide pause control. The row is one more thing it has to cover. Until then, P1-4 at least stops it under reduced motion.

### P2: next pass

**P2-1. Filter and sort state isn't announced**
- Where: the filter pills (both overlays), the sort toggles and the aspect toggle.
- Impact: a screen reader hears "Cafe, button" either way, so it can't tell on from off or which way a sort runs. Fails 4.1.2.
- Fix: `aria-pressed` on the pills. On the sort and aspect toggles, an `aria-label` that names the state (for example "Year, newest first", or "Aspect ratio: vertical only").
- Command: `/impeccable harden`

**P2-2. The carousel's ←/→ keys fire while All Works is open**
- Where: `videos.js:248`. Its window keydown checks only whether the section is in the viewport, and the section stays "visible" under the fixed All Works overlay.
- Impact: arrow keys slide the hidden carousel behind All Works. The detail overlay already stops this; All Works doesn't.
- Fix: ignore the key while a View All is open (listen for `viewAllStateChange`, as stills.js does), when `e.defaultPrevented` is set, or when focus is on a form control or button that uses the arrows.
- Command: `/impeccable harden`

**P2-3. Drag-to-pan logic is written twice**
- Where: `view-all.js` and `view-all-stills.js`. Both contain the same `applyWrap` / `isOnScreen` / stagger-by-screen-position / lerp-and-snap ticker.
- Impact: GEMINI.md says "No duplicated logic". A fix in one (the 120Hz fix was one) has to be remembered in the other.
- Fix: a shared `wrapping-canvas` helper in `shared/components`. Each overlay keeps its own feel (Works has no momentum, Stills coasts).
- Command: `/impeccable distill`

**P2-4. Tile lookup on close is written twice**
- Where: `findTile()` in `detail-overlay.js` and `still-viewer.js`.
- Impact: the visible-nearest-centre search is near-identical in both. The same duplication rule applies.
- Fix: share it.
- Command: `/impeccable distill`

**P2-5. The All Stills drag hint is low contrast**
- Where: `view-all-stills.css:76`.
- Impact: Dust Grey on the bottom edge shade over the light grid is about 2.7:1, under the 4.5:1 AA needs for small text. Najah chose Dust Grey on purpose for both hints (2026-10-06). Logged for the record, not to overturn.
- Fix (only if Najah wants it): Alabaster, or the dark ink the empty note uses.

### P3: polish

**P3-1. Off-palette literals**
- `#f4f5f4` (All Stills background; already in the Phase 1 list).
- `#fff` plus a `rgba(255,255,255,.08)` border on the `.grid-item .video-placeholder` fallback.
- `rgba(0,0,0,…)` text-shadow on the Stills h2.
- The shader colours are typed in GLSL, which is fine, but its comment still says "Tomato Jam" (`view-all-stills.js:102`).

**P3-2. Token easings typed out by hand**
- `cubic-bezier(0.25,1,0.5,1)` is `--ease-out-quart`: the sort arrows, the aspect box and the viewer arrows.
- `cubic-bezier(0.16,1,0.3,1)` is `--ease-out-expo`: the pill ripple and the moodboard lift.

**P3-3. Raw spacing where tokens exist**
- The detail meta uses gap 8px (`--space-xs`) and padding 16px (`--space-sm`), and the info column uses gap 24px (no token).
- The 3rem header gap is already noted in the CSS as having no token.

**P3-4. Stale and dead code**
- Stale comments in `videos.css`: "Increased by 15%", "Slightly reduced padding", and the `.magnetic-arrow` note.
- A stale comment in `videos.js`: "Increased animation curve as requested".
- An empty `.aspect-toggle {}` rule.
- `object-fit` and `transition: color` on the span fallback `.grid-item .video-placeholder`.

**P3-5. A small per-frame cost in the stills row on hover**
- Where: `renderGlow` in `stills.js:244`.
- Impact: while hovered it reads the wrapper rect every frame after writing `--mouse-x/y` on the tiles, which forces a style recalc each tick.
- Fix: read the rect once per frame before any writes, or cache it on scroll and resize.

**P3-6. Detail overlay heading level**
- The detail title is an `h3` inside an overlay with no h2. It should become the dialog's label (see P1-3).
- Resolved 2026-10-08: the title is now the dialog's label (aria-labelledby). Najah set its size down on purpose; the level stays as is.

## Working well

- Media lifecycle: previews prime only on screen, a hover-only mode exists for the pan grid, sources are released after a grace period, the full cut is swapped onto the same element, and failed loads are handled.
- Pans and wraps are compositor-only: the tile is written only when it crosses an edge, and nothing is done at rest.
- Blur writes are stepped and filter regions are clipped.
- Everything is built on first open: the WebGL grid, 64 Works tiles and 180 Stills tiles.
- Escape layering is correct across all four overlays.
- The carousel is keyboard accessible with a branded focus state.
- The empty and failed states use `role="status"` and work under reduced motion.
- The still viewer is the model to copy for focus handling.
- The shared components (`viewer-nav`, `close-x`, `filter-pill`, `empty-note`) keep the two sections consistent.

## Recommended order

1. **[P1] `/impeccable harden`**: keyboard access to All Works, the stills row and All Stills; overlay focus and dialog roles; pill and sort state; the ←/→ leak.
2. **[P1] `/impeccable animate`**: reduced-motion paths for the carousel, both View Alls and the stills row.
3. **[P2] `/impeccable distill`**: one wrapping-canvas helper and one shared `findTile`.
4. **[P3] `/impeccable polish`**: literals, easing tokens, stale comments, the stills-row glow read.
