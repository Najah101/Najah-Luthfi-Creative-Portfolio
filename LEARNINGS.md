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

2026-09-21: Built the Contact section with a Locked Layer scroll transition and a "Mad Libs" typographic form. Specific thing to not do again: When using `contenteditable="true"` spans for inline form inputs, do not forget to intercept and prevent the `paste` event default to strip rich HTML formatting. Otherwise, users pasting text will inject nested divs, fonts, and inline styles into your spans, completely breaking the layout and design.

2026-09-21: Built the cinematic horizontal pin-scroll runway transitioning from Stills into Contact with kinetic typography and Option B morph. Specific thing to not do again: When pinning a parent container that holds horizontal child sections referenced by standard hash links (e.g. `<a href="#contact">`), native anchor navigation will fail or scroll to incorrect offsets. Always intercept anchor clicks targeting sections inside a pinned GSAP timeline and programmatically scroll Lenis to `ScrollTrigger.end` or `ScrollTrigger.start`.

2026-09-21: Switched Contact section and runway to an Alabaster Grey background with Cod Grey typography and unified camera tracking. Specific thing to not do again: When attempting to simulate a physical camera panning across a physical world, do not apply differential parallax offsets, opacity fades, or blur filters to individual text elements. Differential movement makes elements feel like they are floating over a static viewport; locking all elements at 1:1 speed with a solid colored background canvas creates a convincing physical camera pan.

2026-09-21: Implemented asymmetric X-axis overlapping editorial layout and kinetic scroll-velocity animations on the runway. Specific thing to not do again: When laying out sequential phrases on an oversized horizontal canvas, always calculate the combined width of display titles plus character length before placing the next beat; massive display serif words like "...or how BIG" require at least 110vw-120vw of track runway to prevent trailing words from colliding or clipping the edge of adjacent panels.

2026-09-21: Cleaned up runway text to be completely static on the Alabaster Grey surface without individual scroll transforms. Specific thing to not do again: Do not add scrubbed Y-drifts or velocity skews when the design intent is a pure, static editorial print spread where only the camera moves horizontally. Keeping all elements locked at 1:1 without transforms creates the purest physical billboard/magazine feel.

2026-09-21: Harmonized runway text to a single shared typographic scale and balanced top/bottom offsets. Specific thing to not do again: Do not mix wildly varying display scales across a single continuous horizontal sentence sequence; establishing a single shared display font-size clamp with alternating top/bottom margin rhythm creates far stronger editorial cohesion and readability.

2026-09-21: Implemented dynamic JS calculation for sequential 75% text line overlap. Specific thing to not do again: Do not use hardcoded percentage or vw values when chaining sequential text positions relative to previous line widths; measuring actual rendered DOM text line widths (`offsetWidth`) and waiting for `document.fonts.ready` guarantees mathematical accuracy across all screen resolutions.

2026-09-21: Scaled individual words ('small' to 0.4em, 'BIG' to 1.25em) within display lines while maintaining mathematical baseline and line measurements. Specific thing to not do again: When styling individual words with relative `em` scale changes inside an inline text flow, keep `vertical-align: baseline` to prevent the line height from creating vertical jitter relative to sibling words.

2026-09-21: Implemented text-box mask reveals paired with delayed SVG trim-path underlines on scroll. Specific thing to not do again: When combining text-box masks (`overflow: hidden`) with dynamic DOM text measurements (`offsetWidth`), ensure the mask container uses `width: max-content` on single display lines to preserve tight box bounds, while keeping `width: 100%` on paragraph containers so multi-line text wraps cleanly.

2026-09-21: Replaced SVG stroke dash paths with CSS `scaleX` trim-lines and made red underlines scroll-interactive at screen center while locking text mask reveals to animate once. Specific thing to not do again: Do not use SVG `pathLength="100"` with `vector-effect: non-scaling-stroke` on horizontally stretched SVGs, as Chromium/WebKit calculates dash lengths in device pixels rather than normalized path units, prematurely truncating underlines on large text like 'BIG'; use `transform: scaleX()` with `transform-origin: left` on absolute span elements instead for guaranteed 100% width coverage.

2026-09-21: Added screen-center scroll-interactive red underline to 'talk to me.' and fixed descender clipping on 'j' and 'p' in 'Got a project?'. Specific thing to not do again: Do not rely on tight display line-heights (`< 1.0`) inside `overflow: hidden` mask wrappers for fonts with deep descenders like Libre Baskerville (-0.305em); assign `line-height: 1.08+` and explicit `padding-bottom: 0.35em` directly to the text element paired with `translateY(125%)` so descenders never clip while remaining completely masked before entrance.

2026-09-21: Switched underline trigger logic from line-center threshold to word-completion visibility threshold (`rect.right <= screenWidth - 10`). Specific thing to not do again: When triggering word-specific visual accents (like an underline under 'small,' or 'BIG'), measure the bounding rect of the target word (`.underlined-word`) rather than its parent line container, so the accent triggers the exact instant the entire word fully crosses onto the screen regardless of where it sits within a phrase.

2026-09-21: Implemented dynamic scroll-scrubbed accent curve in Tomato Jam flowing through the empty spaces across the 4-beat typographic runway with real-time trim animation. Specific thing to not do again: When generating multi-segment cubic Bezier curves through dynamically laid out DOM points, enforce horizontal tangents (dy/dx = 0) at every peak and trough control point to guarantee C1 continuity without visual kinks or overshoot above/below display text baselines.

2026-09-21: Tuned typographic runway accent curve to arch higher (15vh) and pinned the trim drawing tip to 75% screen width. Specific thing to not do again: When building a scroll-driven path trim animation inside a horizontally translating track, do not calculate stroke-dashoffset based on full viewport entry (100% screen width), as the line draws off-screen or right at the edge where the user cannot see it; anchor the drawing tip explicitly at 70-75% screen width (`0.75 * screenWidth - track.left`) so the viewer actively watches the stroke drawing across the viewport.

2026-09-21: Tuned runway curve peak to 18vh, guaranteed 100% text clearance using exact bounding rect thresholds, and cut trailing cushion to Contact in half (12.5vw). Specific thing to not do again: When generating an accent curve weaving through horizontally overlapping editorial phrases, do not place crest/trough control points at arbitrary text centers; anchor transitions specifically to preceding text end boundaries (`left + offsetWidth`) and succeeding text start boundaries (`offsetLeft`) so the curve only traverses vertically within the completely open horizontal clearances between adjacent text blocks.

2026-09-21: Aligned top two runway texts to identical 18vh top padding, bottom two to 18vh bottom padding, and generated a harmonic Catmull-Rom wave crossing through the vertical center (50vh) in the inter-beat clearance zones. Specific thing to not do again: When editorial text beats alternate between top and bottom with horizontal overlap, do not curve steeply between extremes within tight text boundaries; route the wave through the open vertical midpoint (`50vh`) precisely where adjacent text blocks overlap so the curve maintains a gentle, natural sinusoidal rhythm without ever coming within 20vh of any letterform.

2026-09-21: Integrated calligraphic cursive loops at crests and troughs with symmetric 18vh/82vh Y-heights. Specific thing to not do again: When generating self-intersecting loops on an animated path, do not use simple circular control points that open sideways; compute an explicit crossing neck (`yNeck = yApex ± 1.8*r`) with overshooting bezier handles (`r * 0.7`) to create an authentic calligraphic flourish that draws fluidly during scroll-driven trim animations.

2026-09-21: Removed calligraphic loops and replaced with a continuous, butter-smooth harmonic cubic Bezier wave with gentle, symmetric highs and lows (32vh/68vh) and zero text contact. Specific thing to not do again: Do not force steep vertical swings (e.g. 64vh) across narrow horizontal beat gaps or add artificial cursive loop flourishes unless the visual aesthetic calls for it; a gentle amplitude (`18vh` from vertical center `50vh`) with horizontal control handles ($k = 0.44$, $dy/dx = 0$ at all crests and troughs) produces a silky, sinusoidal wave with guaranteed C1 continuity and 70px+ clearance from all text elements. When trailing editorial phrases contain stacked metadata tags like `[ 03 // DISCOURSE ]`, adjust preceding overlap from 75% to 90% so the ascending wave clears the bracket boundary with 100px+ of overhead breathing room.

2026-09-21: Split contact section into 50/50 vertical layout with a 2x2 grid for contact links on the left and the mad libs form on the right. Added marker squares to the grid corners for an editorial look. Specific thing to not do again: When constructing a 2x2 CSS grid with inner borders and absolutely positioned marker corners, do not use full border styles on every item or you will get double-thick borders. Use `border-right`/`border-bottom` on items and `border-left`/`border-top` on the container.

2026-09-21: Finalized contact form with fixed-width `<input type="text">` inline inputs replacing `contenteditable` spans. Widths are set in `ch` units matching placeholder text length ([ Name ] → 6ch, [ Project ] → 7ch, [ Email ] → 6ch). Overflow clips inside the box; the sentence layout is fully static. Specific thing to not do again: Do not size `ch`-width inputs to include the bracket padding of placeholder text like `[ Name ]` — measure the placeholder character count precisely so the box matches the placeholder width at rest and does not appear wider than the placeholder text.
