# Wayfinder

A pointer index into this codebase. Before searching or grepping the repo for where something lives, check here first.

**This is not optional bookkeeping.** Updating this file is part of the definition of "done" for any task that adds, moves, or meaningfully changes code — a task is not finished until its entry exists here, same priority as the code working. Do it immediately after writing the code.

A folder path is not enough on its own — point to *where inside the file* the code starts: function/component name or a line anchor, not just "it's in this file."

Format per entry:
`what it is → exact file path → function/component name or line anchor → one line on what it does → anything non-obvious`

---

## Shared / Global

- **Design tokens (colors, type scale, spacing):** `/shared/styles/tokens.css` — defines the black/white palette and typography. *Anchor not yet logged — add specific variable names next touch.*
- **Animation/scroll helpers (Lenis + GSAP setup):** `/shared/motion/` — initialized in `main.js`. *Anchor not yet logged.*
- **Effects (Canvas/WebGL):** `/shared/effects/` — **`HalftoneText.js` is DEAD CODE.** The Canvas-based halftone dissolve component it contains was scrapped in favor of a pure CSS radial-gradient mask + `background-clip` approach (see Hero, below). Delete this file if nothing else references it, or mark it clearly as unused if kept for reference.
- **Nav component:** `/shared/nav/index.html`, `/shared/nav/nav.css`, `/shared/nav/nav.js` → `initNav()` — BUILT. Static, full-width nav bar at top of viewport. Left side name, middle links ("WORKS", "Stills", "Contact", "About"), and right side logo. Logo morphs into an animated Tomato Jam red close button (`.is-close-btn`) whenever an overlay (view-all or project detail) is open.
- **Global styles (resets, variables only):** `/shared/styles/reset.css` and `/shared/styles/global.css`.

## Sections

- **Hero:** `/sections/hero/hero.js` → `initHero()` — BUILT. Contains:
  - ScrollTrigger-based "fly-through" deep parallax (z-index scaled). The entire section is pinned, and elements scale up/blur/fade out based on depth as you scroll.
  - DOM-based mouse parallax (clouds tracking opposite to cursor). Uses `gsap.set` for `x`/`y` transforms to avoid conflicting with the `scale` applied by the ScrollTrigger timeline.
  - Hero title hover/click interaction: CSS `mask-image` circular wipe reveals the secondary text. Disabled while scrolling via the `.is-scrolling` class and `pointer-events: none`.
- **Videos:**
  - Carousel: `/sections/videos/videos.js` → `initVideos()` — BUILT. 5-item looping 3D carousel with magnetic arrows. Center item click dispatches `open-video-detail`.
  - View All Catalog: `/sections/videos/view-all.js`, `/sections/videos/view-all.css` → `initViewAll()` — BUILT. Full-screen cinematic mosaic: oversized 8×8 infinite looping drag-to-pan grid with dynamically cloned template tiles. Grid uses `gsap.utils.wrap` on coordinates for infinite panning, replacing CSS grid bounds. Category filtering relies on staggered out/in animations instead of GSAP Flip. Shares the `.project-detail-overlay` with Flip flights for open state.
- **Stills:** 
  - Preview Row: `/sections/stills/stills.js`, `/sections/stills/stills.css` → `initStills()` — BUILT. Simple native horizontal scrolling row of 3:4 images. WebGL/Canvas implementation removed in favor of basic DOM structure.
  - View All Stills: `/sections/stills/view-all-stills.js`, `/sections/stills/view-all-stills.css` → `initViewAllStills()` — BUILT. 2D infinite wrapping draggable grid of stills with momentum physics and dynamically sorted GSAP staggered open/close transitions.
- **Contact & Typographic Runway:** `/sections/contact/contact.js`, `/sections/contact/contact.css` → `initContact(lenis)` — BUILT. Seamless horizontal pin-scroll runway (`.horizontal-track`) transitioning from dark Selected Stills onto an expansive Alabaster Grey (`#E6E8E6`) canvas with Cod Grey (`#141414`) typography ("Got a project? Doesn't matter how small, or how big — talk to me.") moving uniformly with the camera into the Mad Libs contact form. Features single-time text mask reveals (`.mask-box` with ample descender padding for 'j'/'p'), scroll-interactive red underlines on "small,", "BIG", and "talk to me" triggered the instant the word is completely shown on screen (`.trim-line` with GPU `scaleX`), a dynamic scroll-scrubbed cubic Bezier accent curve (`.runway-curve-svg`) in Tomato Jam (`#BB342F`) starting at the Alabaster background boundary at Beat 2 Y-level and counter-flowing through the empty spaces across the 4 beats with real-time `strokeDashoffset` trim animation, custom cursor light-theme adaptation, Lenis anchor scrolling, and a full-screen Tomato Jam radial wipe on form submit.
- **About:** `/sections/about/` — not built, deferred per PLAN.md.

## Build / Config

- **Entry point:** `/index.html` and `/main.js` — initializes Lenis, GSAP, imports global styles.
- **Build config:** `/vite.config.js` and `/package.json` — standard Vite vanilla setup. Note: if re-initializing Vite into this directory again, generate into a temp folder and copy over — doing it directly into a non-empty directory risks deleting existing assets.

---

## Notes for future agents

- Dither/halftone visuals now default to pure CSS masking (radial-gradient + background-clip), not Canvas/WebGL — see Mistakes/Errors in LEARNINGS.md. Don't reintroduce a shader-based approach without a specific reason.
- The hero's `mousemove` listener is shared across multiple features (parallax + hover reveal) — don't remove/replace it for one feature without checking what else depends on it.
- System cursor must stay visible (`cursor: none` is not used globally); any custom cursor trails behind the native one.
- **This file is behind the actual codebase.** The Hero and Nav entries above were reconstructed from LEARNINGS.md's history, not verified against the live file tree — treat them as a starting point, and correct/complete them with real paths and anchors the next time either section is touched.