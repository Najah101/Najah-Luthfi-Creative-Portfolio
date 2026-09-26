# Wayfinder

Code index. Check here before searching the repo. Updating this file is part of "done" for any task that adds, moves or renames code. An index that lies is worse than none.

Format: `what → path → anchor (function / selector / line) → what it does → gotchas`

Last verified against the file tree: 2026-09-26.

---

## Agent docs (repo root)

- **Law:** `GEMINI.md` (CLAUDE.md just imports it). **Plan + approval gate:** `PLAN.md`. **Log + LEARNED lines:** `progress.md`. **Design rules:** `design.md`. **Design values:** `design-tokens.css`. That last one is not imported by the site yet; PLAN.md Phase 1 wires it in.
- `CHECKLIST.md` is Najah's personal reminder list. Agents don't edit it. `Project_Overview.md` is a portfolio write-up, not an agent doc.

## Bootstrap

- **Page markup:** `/index.html` → all sections are inlined. Nav at `#main-nav` (~L63), hero `#hero` (~L84), videos `#videos` (~L108), detail overlay `.project-detail-overlay` (~L130), stills `#stills` (~L154), runway `.typographic-runway` (~L162), contact `#contact` (~L205), overlays `#view-all-stills` (~L271) and `#view-all-works` (~L290). Google Fonts `<link>` at L11.
- **JS entry:** `/main.js` → creates Lenis, syncs it to `gsap.ticker`, calls every `initX(lenis)`, then `ScrollTrigger.refresh()` after 100ms. Also imports `global.css`, `hero.css`, `videos.css`. The rest of the CSS is `<link>`ed in `index.html` L12–21.
- **Build:** `/package.json` (Vite, GSAP, Lenis, Three). There is no `vite.config.js`; Vite runs on defaults. If Vite is ever re-initialised, generate into a temp folder and copy over, or existing assets can be deleted.

## Shared

- **Tokens (live):** `/shared/styles/tokens.css` → `:root`. The current palette uses `--color-tomato-jam` and `--color-carbon-black`. Many sections hardcode hex values instead. To be replaced by `/design-tokens.css` in PLAN.md Phase 1.
- **Global CSS:** `/shared/styles/global.css` imports `reset.css` and `tokens.css`, sets base type, `#app { overflow: clip }` and the `#global-interactive-bg` canvas position.
- **Nav:** `/shared/nav/nav.js` → `initNav()`. The markup is in `index.html` `#main-nav`. It listens for `viewAllStateChange` and `detailStateChange` and turns the logo into the red close button `.is-close-btn` while an overlay is open.
- **Cursor:** `/shared/cursor/cursor.js` → `initCursor()`. Labels come from `data-cursor` attributes. The lerp is frame-rate independent (`gsap.ticker.deltaRatio()`). Overlays must clear its state when they close.
- **Button:** `/shared/components/industrial-btn.js` → `class IndustrialButton`, registered as `<industrial-btn>` (L61). Frosted glass, animated SVG and a ripple that follows the cursor.
- **Background:** `/shared/effects/interactive-bg.js` → `initInteractiveBg()` (L71). Three.js "liquid mercury" shader on `#global-interactive-bg`. It interpolates the theme with scroll through a single `uTheme` uniform.
- **Dead code:** `/shared/effects/HalftoneText.js`. Nothing imports it. It gets deleted in PLAN.md Phase 2.

## Sections

- **Hero:** `/sections/hero/hero.js` → `initHero(id, lenis)`. Image layers are imported at L3–9 from `/resources/Hero BG/Layers/`, with depth config in `layerData`. Pinned fly-through parallax, mouse parallax via `gsap.set({x,y})` so it combines with the ScrollTrigger scale, and a circular mask reveal on the title. **The single `mousemove` listener drives both the parallax and the reveal**, so check both before changing it.
- **Videos carousel:** `/sections/videos/videos.js` → `initVideos(lenis)`. 5-item looping 3D carousel with magnetic arrows. Clicking the center item dispatches `open-video-detail`. Content is the `.video-item` `data-*` attributes in `index.html` ~L116–120.
- **Videos View All:** `/sections/videos/view-all.js` → `initViewAll(lenis)`, `openViewAll()` L122. Infinite drag-to-pan mosaic using `gsap.utils.wrap`; filters are staggered out/in animations, not Flip.
- **Detail overlay (shared by videos and stills):** it currently lives in `/sections/videos/view-all.js` → `openDetailFromElement()` L383, `closeDetail()` L429, and listens for `open-video-detail` at L423. It breaks section isolation: stills depend on it. It moves to `/shared/` in PLAN.md Phase 2.
- **Stills row:** `/sections/stills/stills.js` → `initStills(lenis)`, image list `imagePaths` L7. Infinite auto-scroll drag row. On click it fills in default `data-*` values and dispatches `open-video-detail`.
- **Stills View All:** `/sections/stills/view-all-stills.js` → `initViewAllStills(lenis)`, data in `stillsData` ~L131. Infinite 2D inertia moodboard. Staggers are sorted by on-screen position. Imports Three.js.
- **Contact + runway:** `/sections/contact/contact.js` → `initContact(lenis)`, form submit handler ~L355. Horizontal pin-scroll runway: mask reveals, `.trim-line` underlines, the scroll-drawn `.runway-curve-svg` wave, then the mad-libs form using fixed `ch`-width inputs. Submitting only plays the wipe; it doesn't send yet (PLAN.md Phase 3). Hash links into the pinned track must scroll through Lenis.
- **About:** not built. It will be planned with Najah (PLAN.md).

## Assets and scratch

- `/public/stills/`: still images, served from `/stills/...`. `/resources/`: logos, hero layers, brand images. `/projects/`, `/works/`: source media (`.mp4` is gitignored; production video goes to R2).
- `/bg-previews/`: tracked standalone shader experiments that produced the live background. Not part of the site.
- `/test-stills-bg.*`, `/editor.ps1`, `/scratch/`: local experiments.
