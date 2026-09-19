# Learnings & Suggestions Log

Read this before starting any task. Append to it before ending any session. The goal: every session starts smarter than the last one, not from zero.

## How to use this file

**Before starting work:** read the Mistakes-to-avoid log below. If today's task touches something already logged, don't repeat it.

**While working:** if you notice your context is filling up mid-task — long file reads, a lot of back-and-forth, a big diff — say so explicitly to Najah and suggest a clean stopping point (e.g. "this is a good point to commit and start fresh — the dither shader work is done and isolated"). Don't silently push through until responses degrade.

**Before ending a session:** add one dated entry below. Keep each entry to 2–4 lines: what got built, anything that took longer than it should have or broke in a non-obvious way, and one specific thing to do differently next time (not a vague "be more careful").

**Also before ending a session:** give Najah 1–3 concrete suggestions for improving the site beyond the literal task — a specific interaction idea, a performance concern worth addressing, a detail that would sharpen the aesthetic. Not generic praise. Skip this if you genuinely have nothing specific.

---

## Mistakes to avoid (append here as they happen)

*(empty — nothing logged yet)*

---

## Session Log

`2026-09-16 — [Project Init] — Initialized Vite, GSAP, Lenis, and architectural directory structure. — Initializing a Vite template directly into a non-empty directory requires generating it in a temp folder and copying it over to avoid deleting existing assets.`
`2026-09-16 — [Hero & Videos] — Built WebGL parallax clouds, interactive bayer dither flashlight, and Lenis velocity skew. — Three.js orthographic rendering is a must for 2D post-processing. Next time, use standard ES modules imports for images in Vite to guarantee they bundle properly instead of relying on public static folders.`
`2026-09-16 — [Dither Pivot] — Removed WebGL dither shader in favor of a static CSS background image. — Sometimes simpler CSS approaches (fixed background images) are visually superior and far more performant than complex WebGL shaders.`
`2026-09-16 — [Nav Bar] — Built GSAP scroll-scrubbed morphing nav. — Always test translucent UI overlays against their actual background layers; a white frosted glass pill over bright white clouds creates illegible text. Solved by pivoting to a dark glass tint.`
`2026-09-17 — [Cleanup & Parallax] — Replaced Three.js WebGL parallax with a DOM-based implementation and removed the unused Three.js dependency. — Overcomplicating standard parallax with WebGL should be avoided if DOM transforms suffice.`
`2026-09-17 — [Mouse Parallax] — Switched hero parallax from scroll to mouse-move and fixed layer glitching. — When using DOM elements for parallax, ensure the layers are oversized enough to not reveal edges during extreme translation, and always apply will-change: transform and backface-visibility: hidden to prevent rendering glitches.`
`2026-09-17 — [Hero Interaction] — Implemented flashlight hover mask on text to reveal a quote inside a stroked circle cursor. — CSS mask-image with radial gradients synced to mouse coordinates in GSAP ticker creates a highly polished matte effect without needing complex SVG clip-paths.`
`2026-09-17 — [Hero Interaction Updates] — Scaled flashlight size and added glass grain overlay. — Remember that Abril Fatface character widths differ drastically from geometric sans fonts, so clamp ratios must be manually dialed in rather than mathematically assuming equal character distribution.`
---

# Learnings & Suggestions Log

Read this before starting any task. Append to it before ending any session. The goal: every session starts smarter than the last one, not from zero.

## How to use this file

**Before starting work:** read the Mistakes-to-avoid log below. If today's task touches something already logged, don't repeat it.

**While working:** if you notice your context is filling up mid-task — long file reads, a lot of back-and-forth, a big diff — say so explicitly to Najah and suggest a clean stopping point (e.g. "this is a good point to commit and start fresh — the dither shader work is done and isolated"). Don't silently push through until responses degrade.

**Before ending a session:** add one dated entry below. Keep each entry to 2–4 lines: what got built, anything that took longer than it should have or broke in a non-obvious way, and one specific thing to do differently next time (not a vague "be more careful").

**Also before ending a session:** give Najah 1–3 concrete suggestions for improving the site beyond the literal task — a specific interaction idea, a performance concern worth addressing, a detail that would sharpen the aesthetic. Not generic praise. Skip this if you genuinely have nothing specific.

---

## Mistakes to avoid (append here as they happen)

*(empty — nothing logged yet)*

---

## Session Log

`2026-09-16 — [Project Init] — Initialized Vite, GSAP, Lenis, and architectural directory structure. — Initializing a Vite template directly into a non-empty directory requires generating it in a temp folder and copying it over to avoid deleting existing assets.`
`2026-09-16 — [Hero & Videos] — Built WebGL parallax clouds, interactive bayer dither flashlight, and Lenis velocity skew. — Three.js orthographic rendering is a must for 2D post-processing. Next time, use standard ES modules imports for images in Vite to guarantee they bundle properly instead of relying on public static folders.`
`2026-09-16 — [Dither Pivot] — Removed WebGL dither shader in favor of a static CSS background image. — Sometimes simpler CSS approaches (fixed background images) are visually superior and far more performant than complex WebGL shaders.`
`2026-09-16 — [Nav Bar] — Built GSAP scroll-scrubbed morphing nav. — Always test translucent UI overlays against their actual background layers; a white frosted glass pill over bright white clouds creates illegible text. Solved by pivoting to a dark glass tint.`
`2026-09-17 — [Cleanup & Parallax] — Replaced Three.js WebGL parallax with a DOM-based implementation and removed the unused Three.js dependency. — Overcomplicating standard parallax with WebGL should be avoided if DOM transforms suffice.`
`2026-09-17 — [Mouse Parallax] — Switched hero parallax from scroll to mouse-move and fixed layer glitching. — When using DOM elements for parallax, ensure the layers are oversized enough to not reveal edges during extreme translation, and always apply will-change: transform and backface-visibility: hidden to prevent rendering glitches.`
`2026-09-17 — [Hero Interaction] — Implemented flashlight hover mask on text to reveal a quote inside a stroked circle cursor. — CSS mask-image with radial gradients synced to mouse coordinates in GSAP ticker creates a highly polished matte effect without needing complex SVG clip-paths.`
`2026-09-17 — [Hero Interaction Updates] — Scaled flashlight size and added glass grain overlay. — Remember that Abril Fatface character widths differ drastically from geometric sans fonts, so clamp ratios must be manually dialed in rather than mathematically assuming equal character distribution.`
---

## Standing Suggestions (ideas raised but not yet actioned)

- **Hero Dither Interactive Lighting:** Instead of a static Bayer dither overlay, we could pass the cursor's coordinates to the WebGL shader so the halftone dots grow or shrink depending on their distance to the mouse, simulating a "flashlight" revealing the clouds.
- **Scroll Velocity Skew:** Hook GSAP into Lenis' velocity output to slightly skew or stretch the selected works videos as they scroll past, giving them a physical, fluid momentum.
- **Halftone Dissolve Animation:** The new CSS halftone effect could be animated by slightly rotating or shifting the radial mask positions on mouse move, giving the "eroded edges" a parallax dust feel.

`2026-09-17 — [Effects Pivot] — Scrapped the complex Canvas-based HalftoneText dissolve component in favor of a pure CSS approach using radial-gradient masks and background-clip. — When a visual effect can be achieved by compositing static CSS masks (like punching holes with destination-out), avoid over-engineering it with Canvas pixel manipulation. CSS is far more performant and responsive by default.`
`2026-09-17 — [Hero Title Pivot] — Replaced HTML/CSS text-based title and dither hover effects with a static PNG image from resources. — Be careful not to aggressively remove global event listeners (like mousemove) when removing a specific effect, as other features (like the cloud parallax) might still depend on them.`
`2026-09-17 — [Hit-Testing] — Implemented per-pixel alpha hit-testing for the hero image hover state using a cached offscreen canvas ImageData array. — Extracting pixel data once and caching the Uint8ClampedArray for 1D index lookups during requestAnimationFrame is extremely performant compared to calling getImageData continuously.`
`2026-09-18 � [Hero Hover Image] � Added a hover effect that fades between two hero title PNGs using CSS grid and opacity toggles triggered by JS hit-testing. � Overlaying identical-scale images using CSS grid (`grid-area: 1 / 1`) is much cleaner and more responsive than using absolute positioning with explicit sizes.`
`2026-09-18 � [Hero Optimization] � Replaced heavy Canvas alpha pixel hit-testing with native DOM mouseenter/leave events after the user provided text-cropped PNGs. � Always prefer tight bounding-box crops on assets combined with simple DOM events over complex per-pixel Canvas hit-testing when building interactive hovers; it saves memory, CPU, and thousands of lines of code.`
`2026-09-18 � [Global Cursor] � Restored the default system cursor on the body element. � Do NOT globally hide the system cursor with cursor: none unless explicitly asked; the design intent is for the custom magnetic SVG to trail BEHIND the native OS cursor, not to replace it completely.`
2026-09-18: Added soft backdrop-filter blur mask to hero hover state to highlight hover text without obscuring base image.
- 2026-09-18: Fixed clipping bug on expanded absolute grid items; when pushing items outside their grid boundaries via absolute positioning, ensure they don't inherit a parent max-width that clamps their expansion.
2026-09-18: Added click interaction to reveal obsession text on hero hover, using a blurred edge circular wipe. Re-learned that when animating radial-gradient edges with CSS variables, standard color stops syntax (black var(--r), transparent calc(var(--r) + var(--blur))) must be used since 'circle var(--r) at' syntax sets a hard edge.
2026-09-18: Refined hero reveal wipe: slowed duration to 2.5s, faded out original title, reverted cursor to triangle on click, and added automatic revert on mouseleave.
2026-09-18: Refined hero reveal again: increased wipe to 3s and fixed the static circle matte issue by transitioning the original title's mask-radius to 1500px instead of fading it out. This makes the original image correctly wipe out along with the new image wiping in.
2026-09-18: Fixed a visual artifact where the circular mask was visibly expanding as a giant geometric circle over the background. This happened because the frosted glass blur layer (a solid rect) was also getting the mask-radius expansion. Removed the mask expansion from the blur layer, changing it to a simple fade-out, so the circular wipe edges are only visible as they naturally clip the transparent text PNGs.
2026-09-18: Added a lush 300px feather to the circular wipes. Replaced the hardcoded edge logic on the title image to use the standard --mask-edge property so both images wipe in/out with perfectly matching, highly feathered edges.
2026-09-18: Increased circular wipe feather mask-edge from 300px to 750px for an even softer transition.
2026-09-18: Disconnected 'Creative Portfolio' subtitle from hero interactions to make it static and positioned under the image; remember to utilize parent container's absolute positioning context rather than moving elements to root and relying on JS.
2026-09-18: Moved 'Creative Portfolio' text outside the image container to escape its CSS transform stacking context, allowing the text's z-index to correctly layer above the foreground clouds. Avoid nesting elements inside transformed containers if they need to interleave with elements outside that container.
2026-09-18: Scaled the SVG custom cursor using CSS transform during the click reveal effect and applied vector-effect: non-scaling-stroke to the path. This beautifully morphs the cursor into a massive screen wipe boundary without thickening the stroke.
2026-09-19: Added 'Get In Touch' and 'See Works' buttons with a custom punched-plate look using CSS radial-gradient for rings and mask-image for transparent holes. Remember that -webkit-mask-composite: source-in works effectively for mask intersection in webkit browsers.
