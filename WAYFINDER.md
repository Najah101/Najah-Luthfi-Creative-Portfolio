# Wayfinder

A pointer index into this codebase. Before searching or grepping the repo for where something lives, check here first. After creating, moving, or renaming anything, update the relevant entry — an inaccurate wayfinder is worse than none, because it sends the next agent to the wrong place with false confidence.

Format per entry: what it is → exact path(s) → one line on what lives there → anything non-obvious a new agent needs to know before touching it.

---

## Shared / Global

- **Design tokens (colors, type scale, spacing):** `/shared/tokens/` — *not yet created*
- **Dither shader utility:** `/shared/dither/` — *not yet created*. This is used by the hero and potentially other sections — changing it has cross-section impact, see GEMINI.md's Multi-Agent Structure rule.
- **Animation/scroll helpers (Lenis + GSAP setup):** `/shared/motion/` — *not yet created*
- **Nav component:** `/shared/nav/` — *not yet created*. Owns the full-width → floating frosted-glass morph.
- **Global styles (resets, variables only):** — *not yet created*

## Sections

- **Hero:** `/sections/hero/` — *not yet created*. Cloud parallax layers, dither treatment, load-in animation.
- **Videos:** `/sections/videos/` — *not yet created*. Selected-works view + view-all.
- **Stills:** `/sections/stills/` — *not yet created*. Selected-works view + view-all.
- **Contact:** `/sections/contact/` — *not built yet, deferred per PLAN.md*
- **About:** `/sections/about/` — *not built yet, deferred per PLAN.md*

## Build / Config

- **Entry point:** — *not yet created*
- **Build config:** — *not yet created*

---

## Notes for future agents

*(empty — add anything here that isn't obvious from the file structure itself: a workaround for a browser quirk, why a section is structured unusually, a dependency between two sections that isn't a clean interface yet.)*
