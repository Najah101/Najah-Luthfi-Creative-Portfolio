# Wayfinder

A pointer index into this codebase. Before searching or grepping the repo for where something lives, check here first. After creating, moving, or renaming anything, update the relevant entry — an inaccurate wayfinder is worse than none, because it sends the next agent to the wrong place with false confidence.

Format per entry: what it is → exact path(s) → one line on what lives there → anything non-obvious a new agent needs to know before touching it.

---

## Shared / Global

- **Design tokens (colors, type scale, spacing):** `/shared/styles/tokens.css` — Defines the black/white palette and typography.
- **Animation/scroll helpers (Lenis + GSAP setup):** `/shared/motion/` — Initialized in `main.js`.
- **Effects (Canvas/WebGL):** `/shared/effects/` — Reusable visual effects components (e.g. `HalftoneText.js`).
- **Nav component:** `/shared/nav/` — *not yet created*. Owns the full-width → floating frosted-glass morph.
- **Global styles (resets, variables only):** `/shared/styles/reset.css` and `/shared/styles/global.css`.

## Sections

- **Hero:** `/sections/hero/` — *not yet created*. Cloud parallax layers, dither treatment, load-in animation.
- **Videos:** `/sections/videos/` — *not yet created*. Selected-works view + view-all.
- **Stills:** `/sections/stills/` — *not yet created*. Selected-works view + view-all.
- **Contact:** `/sections/contact/` — *not built yet, deferred per PLAN.md*
- **About:** `/sections/about/` — *not built yet, deferred per PLAN.md*

## Build / Config

- **Entry point:** `/index.html` and `/main.js` — Initializes Lenis, GSAP, and imports global styles.
- **Build config:** `/vite.config.js` and `/package.json` — Standard Vite Vanilla setup.

---

## Notes for future agents

*(empty — add anything here that isn't obvious from the file structure itself: a workaround for a browser quirk, why a section is structured unusually, a dependency between two sections that isn't a clean interface yet.)*
