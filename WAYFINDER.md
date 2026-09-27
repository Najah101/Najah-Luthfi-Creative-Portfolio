# Wayfinder

Code index. Check here before searching the repo. Updating this file is part of "done" for any task that adds, moves or renames code. An index that lies is worse than none.

Format: `what → path → anchor (function / selector / line) → what it does → gotchas`

Last verified against the file tree: 2026-09-27.

---

## Agent docs (repo root)

- **Law:** `GEMINI.md` (CLAUDE.md just imports it). **Plan + approval gate:** `PLAN.md`. **Log + LEARNED lines:** `progress.md`. **Design rules:** `design.md`. **Design values:** `design-tokens.css`. Imported in `global.css`.
- `CHECKLIST.md` is Najah's personal reminder list. Agents don't edit it. `Project_Overview.md` is a portfolio write-up, not an agent doc.

## Bootstrap

- **Page markup:** `/index.html` → all sections are inlined. Nav at `#main-nav` (~L63), hero `#hero` (~L84), videos `#videos` (~L108), detail overlay `.project-detail-overlay` (~L130), stills `#stills` (~L154), runway `.typographic-runway` (~L162), contact `#contact` (~L205), overlays `#view-all-stills` (~L271) and `#view-all-works` (~L290). Google Fonts `<link>` at L11.
- **JS entry:** `/main.js` → creates Lenis, syncs it to `gsap.ticker`, calls every `initX(lenis)`, then `ScrollTrigger.refresh()` after 100ms. Also imports `global.css`, `hero.css`, `videos.css`. The rest of the CSS is `<link>`ed in `index.html` L12–21.
- **Build:** `/package.json` (Vite, GSAP, Lenis, Three). There is no `vite.config.js`; Vite runs on defaults. If Vite is ever re-initialised, generate into a temp folder and copy over, or existing assets can be deleted.

## Shared

- **Tokens:** `/design-tokens.css` → `:root`. The single source of truth for the palette and type scale.
- **Global CSS:** `/shared/styles/global.css` imports `reset.css` and `../../design-tokens.css`, sets base type, `#app { overflow: clip }` and the `#global-interactive-bg` canvas position.
- **Nav:** `/shared/nav/nav.js` → `initNav()`. The markup is in `index.html` `#main-nav`. It listens for `viewAllStateChange` and `detailStateChange` and turns the logo into the red close button `.is-close-btn` while an overlay is open.
- **Cursor:** `/shared/cursor/cursor.js` → `initCursor()`. Labels come from `data-cursor` attributes. The lerp is frame-rate independent (`gsap.ticker.deltaRatio()`). Overlays must clear its state when they close.
- **Button:** `/shared/components/industrial-btn.js` → `class IndustrialButton`, registered as `<industrial-btn>` (L61). Frosted glass, animated SVG and a ripple that follows the cursor.
- **Detail overlay:** `/shared/detail-overlay/detail-overlay.js` → `initDetailOverlay()`, with `openDetailFromElement()` and `closeDetail()` inside it. CSS is in `detail-overlay.css`, `<link>`ed right after `view-all.css`; markup is `.project-detail-overlay` in `index.html`. Opened only through the `open-video-detail` event (videos carousel, videos view-all grid, stills row, stills view-all). Nav and both view-all overlays close it through `window.closeDetailOverlay`. The media element is moved into the overlay and Flipped back with `Flip.fit`.
- **Content data:** `/shared/content/projects.js` → `projects`, `/shared/content/stills.js` → `stills` (the `still()` helper builds ids), and `/shared/content/about.js` → `experience`, `skills`. This is the only place titles, durations, categories, aspect ratios, media paths, experience rows, skill items and featured flags live. Shapes are in GEMINI.md → API / data contract. `featured` decides the carousel (first 5, rotated so the first is centered) and the stills preview row.
- **Background:** `/shared/effects/interactive-bg.js` → `initInteractiveBg()` (L71). Three.js "liquid mercury" shader on `#global-interactive-bg`. It interpolates the theme with scroll through a single `uTheme` uniform.

## Sections

- **Hero:** `/sections/hero/hero.js` → `initHero(id, lenis)`. Image layers are imported at L3–9 from `/resources/Hero BG/Layers/`, with depth config in `layerData`. Pinned fly-through parallax and mouse parallax via `gsap.set({x,y})` so it combines with the ScrollTrigger scale. The `mousemove` listener drives the cloud parallax.
- **Videos carousel:** `/sections/videos/videos.js` → `initVideos(lenis)`. 5-item looping 3D carousel with magnetic arrows. It renders its items from `projects` (`createCarouselItem()`). Clicking the center item dispatches `open-video-detail`.
- **Videos View All:** `/sections/videos/view-all.js` → `initViewAll(lenis)`, `openViewAll()`. Tile templates come from `projects` via `createGridTemplate()`; they're cloned into an 8×8 grid on every rebuild. Grid clicks dispatch `open-video-detail`. Infinite drag-to-pan mosaic using `gsap.utils.wrap`; filters are staggered out/in animations, not Flip.
- **Detail overlay:** see Shared → Detail overlay.
- **Stills row:** `/sections/stills/stills.js` → `initStills(lenis)`, renders the `featured` stills ×3 sets. Infinite auto-scroll drag row. On click it fills in default `data-*` values and dispatches `open-video-detail`.
- **Stills View All:** `/sections/stills/view-all-stills.js` → `initViewAllStills(lenis)`, `stillsData` is a shuffled copy of `stills`. Infinite 2D inertia moodboard. Staggers are sorted by on-screen position. Uses Three.js for the `#stills-grid-bg` background shader.
- **Contact + runway:** `/sections/contact/contact.js` → `initContact(lenis)`, form submit handler ~L355. Horizontal pin-scroll runway: mask reveals, `.trim-line` underlines, the scroll-drawn `.runway-curve-svg` wave, then the mad-libs form using fixed `ch`-width inputs. The left `.contact-info-grid` features extended horizontal drafting lines, full-cell hit areas (`mailto`, `tel`, Instagram, LinkedIn), and stationary text layers with an invisible 15px top-to-bottom clipping wipe and snappy bounce. Submitting only plays the wipe; it doesn't send yet (PLAN.md Phase 3). Hash links into the pinned track must scroll through Lenis.
- **About:** `/sections/about/about.js` → `initAbout(lenis)`. Markup in `index.html` `#about`, CSS in `about.css`. Parts (`.about-part`, each with a shared `.about-part-header`): slate, `#about-scenes` (one tall part holding the three `.scene-item` paragraphs, revealed line by line with SplitText in section 5), EDL (from `experience`, 4-track grid: org, timeline, role, link; section 1 populates rows with toggle button + separate link, AE trim path on hover, and `.edl-expand` absolute split-wipe panel with SplitText description; section 6 hairline draw lines + masked cell rise on arrival), skills cubes (from `skills`, section 2 populates 3 rows ai/core/craft with brick pattern offset centered on the 100vh part inside `.skills-stage`, 40px `.skill-cube` squares at rest with row-scoped glitch-free Flip hover killing previous Flip; section 7 centre-out drop entrance on `.skill-cube-inner`), letterbox tagline + `FADE OUT`. Section 3: angled clip-path wipe from contact via fixed `#about-cut-slate` (cloned slate, hidden with `visibility` so SplitText can measure it) + `#about-wipe-edge` red splice line, driven by `setWipe(p)`, which also scrubs the copy's entrance timeline (SplitText lines + `.about-reveal-mask` text boxes). Section 4: the `shots` array is the single list of stepper stops and frame targets; each shot's `frame()` returns the content rect (`textBounds()` = tight glyph-line bounds via Range, `boxBounds()` = element boxes, both subtracting reveal translateY; skills targets `[q('.skills-cluster')]`); `measureLayout()` (on every ScrollTrigger refresh) computes `stops` (`stops[0]` = contact pin end = `#about` top − 100vh; scene paragraphs are centred, clamped to their part and to the header headroom) and rebuilds the paused frame timeline with durations = scroll distances. One ticker smooths frame progress, timecode and handheld drift. Section 9: stepper. A capture-phase window `wheel` listener and `keydown` (↑/↓/PgUp/PgDn/Space) call `goToStop()` → `lenis.scrollTo` with `lock` and the `aboutStep` CustomEase; the About-owned `#about-motion-blur` SVG filter (`.is-stepping` on parts) scales with velocity. `scrollEnd` snaps a stray position to the nearest stop. Stepping away from EDL automatically calls `snapClose()`. Section 11 (module-level, created in section 3 before the first `setWipe()`): `createBackdrop()` → fixed `#about-backdrop` (3 radial-gradient lights key/ember/fill + a static canvas-generated grain tile). It sits at z 4 under the transparent `.has-backdrop` section, and at z 49 with the wipe's clip while the wipe plays (between the transparent wipe copy at 50 and the full-polygon red edge at 48, so only the edge's strip shows). The per-shot `light` setups on `shots` feed `lightTl`, built in `measureLayout()` next to `frameTl` and scrubbed by the same `frameProgress`; pointer lean is quickSetter xPercent/yPercent in the frame ticker. `createFilmstock()` → `#about-filmstock` at z 55: the CSS exposure-flicker veil only. Gotchas: the stepper yields while any overlay is open (`viewAllStateChange`/`detailStateChange`); `--about-gutter` is declared on both `.about-section` and `.about-cut-slate` because the wipe copy lives outside the section.

## Assets and scratch

- `/public/stills/`: still images, served from `/stills/...`. `/resources/`: logos, hero layers, brand images. `/projects/`, `/works/`: source media (`.mp4` is gitignored; production video goes to R2).
- `/bg-previews/`: tracked standalone shader experiments that produced the live background. Not part of the site.
- `/test-stills-bg.*`, `/preview-contact-transitions.*`, `/editor.ps1`, `/scratch/`: local experiments.
