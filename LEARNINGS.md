# Learnings & Suggestions Log

Read this before starting any task. The goal: every session starts smarter than the last, not from zero.

## How to use this file

**Before starting work:** read Mistakes/Errors below. If today's task touches something logged, don't repeat it.

**While working:** if context is filling up mid-task, say so explicitly and suggest a clean stopping point. Don't push through until output degrades.

**What gets logged:** this is a lessons library, not a diary. No entry for a task that went fine. Log only: a mistake that could recur, an actual bug + its fix, a non-obvious time-sink, or a specific improvement idea (→ Standing Suggestions). One consolidated lesson per recurring pattern — if the same kind of mistake happens three times, that's one entry, not three.

**When editing this file:** REPLACE the relevant section. Do not append a second copy of the whole file underneath the first — that just happened and had to be cleaned up manually.

---

## Mistakes / Errors

- **Prefer DOM/CSS over WebGL/Canvas when it achieves the same result.** This was the single most repeated pattern — dither shader, hero parallax, and the halftone text effect were all built in WebGL/Canvas first, then rewritten in DOM/CSS because it was simpler, more performant, and visually equal or better. Default to DOM/CSS; escalate to Canvas/WebGL only when CSS genuinely can't do it.
- **Test translucent overlays against their real background before committing.** A white frosted-glass nav pill was illegible over bright clouds — fixed with a dark glass tint. Always check contrast against actual content behind it, not an assumed background.
- **DOM-based parallax layers need headroom.** Oversize layers beyond the viewport so edges never reveal during extreme translation; apply `will-change: transform` and `backface-visibility: hidden` to prevent rendering glitches.
- **Don't assume equal type-scale ratios across fonts.** Display serif (Abril Fatface) character widths differ drastically from geometric sans — clamp/scale ratios need manual tuning per font, not a shared formula.
- **Prefer simple DOM hover events over per-pixel canvas hit-testing when the asset allows it.** Per-pixel alpha hit-testing (cached ImageData + RAF lookup) works and is performant, but once assets were tight-cropped PNGs, plain `mouseenter`/`mouseleave` did the same job for far less code and memory. Use canvas hit-testing only when the asset genuinely can't be cropped to its bounds.
- **Global event listeners can be shared across features — check before removing.** Removing a `mousemove` listener for one effect broke an unrelated feature (cloud parallax) that depended on the same listener.
- **Never globally hide the system cursor (`cursor: none`) unless explicitly asked.** A custom cursor should trail behind the native OS cursor, not replace it, unless told otherwise.
- **Radial-gradient masks for circular wipes need explicit two-stop syntax.** Use `radial-gradient(circle, black var(--r), transparent calc(var(--r) + var(--blur)))` for a feathered edge — the `circle var(--r) at ...` shorthand produces a hard edge instead.
- **Sibling layers can inherit an unwanted mask expansion.** When one element's mask radius animates, a separate backdrop-blur layer stacked with it can visibly inherit that same expansion if not decoupled — keep each layer's mask/opacity logic independent even when they're animated together.
- **Don't nest elements inside a transformed container if they need independent z-index layering.** An element inside a CSS-transformed parent can't correctly stack above unrelated siblings outside that container — move it out, use the parent's positioning context instead of re-parenting via JS.
- **`grid-area: 1 / 1` beats absolute positioning for overlaying same-scale images.** Cleaner and more responsive than absolute positioning with explicit width/height for swapping/crossfading two images in the same space.
- **Absolute-positioned children can inherit a clamping `max-width` from their parent.** If an element is meant to expand beyond its grid cell via absolute positioning, confirm it doesn't inherit a parent's `max-width` that clips the expansion.

---

- **Avoid calculating CSS radial-gradients inside a requestAnimationFrame loop.** Mutating gradient stops every frame spiked GPU usage to 100%. Replaced it with a hardware-accelerated mask: translate a container with \overflow: hidden\ one way, and translate the image inside it the opposite way.
- **Custom elements wrap text unexpectedly if not explicitly prevented.** \<industrial-btn>\ wrapped on smaller screens, drastically increasing button height and colliding with absolute positioned subtitles. Fix with \white-space: nowrap\ on flex content.

## Standing Suggestions (ideas raised but not yet actioned)

- **Scroll Velocity Skew:** hook GSAP into Lenis' velocity output to slightly skew/stretch the video items as they scroll past, for a physical, fluid momentum feel. Not yet built.

*(Two earlier suggestions — interactive WebGL dither lighting, and dither-based dissolve edges — are removed: both approaches were superseded by the CSS-mask pivot above and no longer apply.)*

2026-09-19: Replaced basic hero buttons with a custom <industrial-btn> Web Component. Encapsulating complex HTML structures (like animated SVGs and injected mouse-tracking ripples) inside a custom element is a much cleaner pattern than dumping repetitive DOM nodes into the main HTML or relying on global querySelectors.

2026-09-19: Redesigned the navigation bar to split the layout (name on the left, logo and links on the right) and changed the scroll-morph target from a pill (`borderRadius: '40px'`) to a rectangle (`borderRadius: '0px'`). Ensure GSAP target properties like width and border-radius are explicitly updated to match the new layout structure when changing morph targets, rather than relying on previous hardcoded constraints.

2026-09-19: Pivoted the navigation again from a scroll-driven morphing shape to a static, full-width bar with a downward-fading frosted glass gradient (using `mask-image: linear-gradient`). Used a CSS Grid (`grid-template-columns: 1fr auto 1fr`) to perfectly distribute the left, center, and right elements without flexbox offset skewing.

2026-09-19: Implemented a deep parallax fly-through scroll using GSAP ScrollTrigger by pinning the hero container. To avoid conflicting with the `requestAnimationFrame` mouse parallax, we switched the mouse parallax to use `gsap.set(..., {x, y})` rather than manually overwriting the `style.transform` string, allowing GSAP to correctly blend both `scale` (from ScrollTrigger) and `translate` (from mouse movement).

2026-09-19: Restructured Hero and Videos sections to overlap. Instead of using `pinSpacing: false` (which causes the subsequent section to scroll up underneath during pinning), wrapping both sections in a relative stack and pinning the stack ensures the next section remains stationary behind the pinned element while fading in.

2026-09-19: Upgraded the base state of the `<industrial-btn>` to use a true frosted glass effect by dropping the background opacity to `0.04` and adding a subtle inset box-shadow to simulate the glass edge. Previously it used a dark 0.5 opacity, which drowned out the blur on dark backgrounds.

2026-09-19: Made the custom cursor's position calculation frame-rate independent. Never use a hardcoded lerp factor (like `0.15`) inside a GSAP ticker or requestAnimationFrame loop, because lag will artificially increase when GPU load drops the FPS. Use `gsap.ticker.deltaRatio()` to normalize lerp values.

2026-09-19: Fixed interaction bug on overlapped sections. If a pinned section (like `#hero`) sits on top of a subsequent section (like `#videos`) with a higher z-index, it must have `pointer-events: none` on its root container, and `pointer-events: auto` applied only to its specific interactive children. Otherwise, the transparent full-screen container will block all hovers and clicks on the section beneath it.

2026-09-19: Do not spawn autonomous browser subagents to verify visual changes unless explicitly requested by the user. It is too slow and interrupts the workflow. Rely on code reasoning or ask the user to verify manually.

2026-09-19: Integrated left/right video navigation arrows directly into the global custom cursor. Specific thing to not do again: Do not add `cursor: none` to new interactive elements; this violates the rule already established in LEARNINGS.md that the OS cursor must remain visible at all times.

2026-09-19: Implemented GSAP Flip for category filtering in CSS Grid. Two specific things to not do again: 1) Do not use `align-content: start` with `aspect-ratio` on grid items, it collapses rows in WebKit—use `grid-auto-rows: max-content` instead. 2) Do not put `width: 100%` on grid items being animated by Flip; when Flip pulls them into `position: absolute`, they will wildly expand to the container width instead of maintaining their column track width.

2026-09-19: Added a morphing Aspect Ratio toggle that stacks seamlessly with the category filters via a centralized GSAP Flip function. Specific thing to not do again: When rotating text -90 degrees inside a narrow flex container, do not use `overflow: hidden`. The browser lays out the text horizontally first, clipping it *before* the transform rotation applies. Use `white-space: nowrap` and allow visible overflow instead.

2026-09-19: Built a full-screen GSAP Flip overlay mechanism for individual videos. Specific thing to not do again: Do not leave `overflow: hidden` on a small target grid item when animating a massive overlay element back down into it. The browser will instantly crop the giant flying element to the tiny grid bounds, hiding the animation. Either use `Flip.fit()` to bypass early DOM reparenting, or temporarily set `overflow: visible` on the target during the flight.

2026-09-20: Nav bar updated and project detail overlay decoupled from view-all-works section. Specific thing to not do again: Do not nest fullscreen overlays inside transform-hidden parents if they need to be opened globally—move them to a higher DOM level and use CustomEvents (`open-video-detail`) to communicate between sections cleanly.

2026-09-20: Fixed canvas background missing and pointer-events overlaps between hero and videos sections. Specific thing to not do again: Do not animate opacity on stacked sections without also animating pointer-events; otherwise, invisible overlay elements will block interactions on the visible sections below them.

2026-09-20: Replaced interactive background shader with Liquid Mercury implementation. Specific thing to not do again: When interpolating colors/themes across scroll sections in a shader, do not pass separate color uniform interpolations if a single `uTheme` scalar can cleanly map inside the shader logic—it reduces CPU JS overhead and shifts the color mixing to the GPU.
- 2026-09-20: Implemented WebGL custom shaders for Stills cards to achieve perfect anti-aliased rounded corners without heavy geometries. Avoid true frosted glass over CSS canvases in WebGL unless passing the canvas as a texture, as WebGL cannot natively blur DOM elements behind it.

2026-09-20: Recreated Unveil.fr 3D card stack in Stills section using Three.js WebGL canvas. Specific thing to not do again: Do not try to replicate complex spatial curve overlapping depth sorting with CSS 3D transforms, it will break across browsers. Use WebGL/Three.js instead for accurate Z-depth rendering.

2026-09-20: Scrapped the complex 3D Stills gallery for a simple horizontal DOM flex row. When the design requirements change to something fundamentally simpler, don't try to hack the previous complex architecture (e.g. Three.js canvas) to look simple—just delete it and rewrite it using basic HTML/CSS.

2026-09-20: Built an infinite auto-scroll carousel in the DOM with click-to-drag, motion blur, and dynamic custom cursor text ("DRAG" vs "VIEW"). Using GSAP's `wrap` function paired with `translate3d` over cloned sets is the most performant way to infinite-scroll without relying on external carousel plugins. Setting `pointer-events: none` on images inside a drag container is crucial to prevent the native browser drag ghosting.

2026-09-20: Built a 2D infinite wrapping draggable grid for View All Stills with inertia physics and a dynamic GSAP stagger. Specific thing to not do again: Do not rely on static DOM order for GSAP grid staggers if the elements can wrap or change visual positions (like in an infinite canvas). Always dynamically sort the elements array based on their visual X/Y screen coordinates right before passing them into the stagger animation. Also, never use `echo >>` in PowerShell to append to markdown files as it corrupts the file with UTF-16 null bytes; always use the built-in file editing tools instead.

2026-09-20: Fixed cursor text hover states for View All Stills to differentiate between dragging, hovering over the grid, and hovering over interactive filter pills. Specific thing to not do again: When adding generic full-screen mouse listeners that update cursor text based on general state, do not forget to add conditional checks or separate listeners for specific interactive elements nested within that screen, otherwise they will constantly override each other's text state.

2026-09-20: Updated View All Stills filter transitions to overlap old and new items with a top-to-bottom stagger. Specific thing to not do again: When building overlapping out/in grid transitions on an infinite panning canvas, do not instantly destroy the old DOM elements or remove them from the panning physics array. They must be preserved and explicitly tracked in the physics loop while they animate out, so they don't freeze in place while the user drags the new grid.

2026-09-20: Fixed global cursor hover state bug when closing overlays. Specific thing to not do again: When managing a global custom cursor with DOM elements, explicitly clear the cursor state (`classList` and `textContent`) whenever an overlay is closed via `opacity: 0` or `pointer-events: none`. The browser often fails to fire `mouseleave` when an element is functionally removed from interaction, causing the cursor to remain permanently stuck in a hover state (e.g. as a red circle with specific text).

2026-09-21: Fixed custom cursor disappearing on Stills View All page during drag due to global mouseout events removing the hover class. Also fixed DRAG text sticking after releasing drag by updating text on pointerup. Do not rely solely on mousemove timeouts for state resets during drag operations.

2026-09-21: Fixed View All button in Stills page not being clickable and showing DRAG cursor. The .stills-row-wrapper was painting on top of the .stills-header because the header lacked position: relative, causing its z-index: 20 to be ignored. Added position: relative to establish the stacking context.

2026-09-21: Implemented GSAP Flip for Stills grid. Fixed an issue where the Stills preview row attempted to animate an off-DOM mock element, causing Flip to fail silently. Generalized the overlay to handle dynamic aspect ratios and <img> elements.

2026-09-21: Fixed invisible filter pills intercepting hover events near the View All button when the View All Stills overlay is closed. Specific thing to not do again: Do not apply pointer-events: auto to child elements inside an overlay without scoping it to the overlay's active state (e.g., #view-all-stills.active .stills-filters). Otherwise, children with pointer-events: auto will override the parent container's pointer-events: none and remain interactive (triggering custom cursor states and intercepting clicks) even when the overlay is visually hidden (opacity: 0).

2026-09-21: Repaired LEARNINGS.md null byte corruption caused by shell redirection. Specific thing to not do again: Never use echo >> or PowerShell output redirection to append to markdown or source files on Windows. PowerShell defaults to UTF-16LE, which injects null bytes (\x00) and corrupts UTF-8 files. Always use editor file tools or proper UTF-8 streams when writing or appending to files.

2026-09-21: Replaced the 4-column scrollable CSS grid in the All Videos page with an oversized 5-column mosaic layout using drag-to-pan physics, elastic bounds, and a radial vignette. Dropped 3D perspective tilt to avoid GSAP Flip compatibility issues — Flip captures screen-space coords via getBoundingClientRect, and 3D transforms on the parent container can cause position mismatches when Flip sets items to absolute positioning. Vignette + mixed-size tiles achieve the cinematic depth feel without the 3D risk.

2026-09-21: Refactored the Videos View All mosaic into an infinite looping grid. Specific thing to not do again: Do not attempt to use GSAP Flip for sorting/filtering an infinite looping grid. Infinite panning requires manual coordinate tracking, duplicate elements, and modulo math (`gsap.utils.wrap`), which fundamentally conflicts with Flip's reliance on the browser's CSS flow. When building infinite grids, replace Flip-based shuffling with explicit out/in transition animations for sorting and filtering.
