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
- **Nav component:** `/shared/nav/index.html`, `/shared/nav/nav.css`, `/shared/nav/nav.js` → `initNav()` — BUILT. GSAP scroll-scrubbed morphing nav (full-width → floating frosted-glass rectangle), continuous scroll-driven interpolation. Left side name and right side links. Uses a **dark** glass tint, not white/light — white was illegible over bright cloud backgrounds.
- **Global styles (resets, variables only):** `/shared/styles/reset.css` and `/shared/styles/global.css`.

## Sections

- **Hero:** `/sections/hero/` — BUILT. Contains, per the current pivot history:
  - DOM-based (not WebGL/Three.js) parallax cloud layers, driven by mouse-move (not scroll). Layers oversized with `will-change: transform` + `backface-visibility: hidden` to prevent edge-reveal/glitching.
  - Hero title is a static PNG (pivoted away from live HTML text + dither effect), with a hover/click interaction: a feathered circular wipe (CSS `mask-image` + `radial-gradient`, driven by a `--mask-edge` custom property) reveals a second "obsession text" PNG underneath.
  - Hover trigger uses plain DOM `mouseenter`/`mouseleave` on the cropped PNG's bounds — NOT canvas alpha hit-testing (that approach was built, then removed once assets were tightly cropped).
  - "Creative Portfolio" subtitle is a separate static element, deliberately placed outside the hero's transformed container (needed for correct z-index stacking above the cloud layers).
  - Background dither/halftone treatment is a static CSS approach (not a live WebGL Bayer shader — that was tried and removed for being heavier with no visual gain).
  - *Exact filenames + function/line anchors for all of the above are not yet logged — this section needs a proper pass next time it's touched, to replace these bullet descriptions with real file:line pointers.*
- **Videos:** `/sections/videos/` — not yet created.
- **Stills:** `/sections/stills/` — not yet created.
- **Contact:** `/sections/contact/` — not built, deferred per PLAN.md.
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