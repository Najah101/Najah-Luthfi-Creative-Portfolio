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
- **Nav component:** `/shared/nav/index.html`, `/shared/nav/nav.css`, `/shared/nav/nav.js` → `initNav()` — BUILT. Static, full-width nav bar permanently at the top of the viewport. Uses a CSS masking gradient to create a smooth frosted-glass blur that fades downwards. Left side name, middle links, and right side logo.
- **Global styles (resets, variables only):** `/shared/styles/reset.css` and `/shared/styles/global.css`.

## Sections

- **Hero:** `/sections/hero/hero.js` → `initHero()` — BUILT. Contains:
  - ScrollTrigger-based "fly-through" deep parallax (z-index scaled). The entire section is pinned, and elements scale up/blur/fade out based on depth as you scroll.
  - DOM-based mouse parallax (clouds tracking opposite to cursor). Uses `gsap.set` for `x`/`y` transforms to avoid conflicting with the `scale` applied by the ScrollTrigger timeline.
  - Hero title hover/click interaction: CSS `mask-image` circular wipe reveals the secondary text. Disabled while scrolling via the `.is-scrolling` class and `pointer-events: none`.
- **Videos:** `/sections/videos/videos.js` → `initVideos()` — BUILT. Contains a 16:9 static video placeholder frame.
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