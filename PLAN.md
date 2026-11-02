STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 6 (About "Final Cut") and 6b (scroll rail) are done and removed, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `9418376`. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 5: Media pipeline [O]

- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 10: Performance improvement [O]

Goal (Najah, 2026-10-30): the site runs smoothly on a low-end laptop (integrated graphics, 4–8 GB RAM), not just on Najah's Lenovo Legion (16 GB, discrete GPU). Najah allows effects to be rebuilt with different logic, like the carousel rewrite (slots placed by transform instead of reordering the DOM), as long as the look holds. Done before Phase 8's pre-release review, which then re-checks it.

Source: Opus audit, 2026-10-23, done by reading the code plus a production build, not profiled. The main problem: several full-screen effects stack on every frame, and some run even when nothing moves. A strong GPU absorbs that; integrated graphics can't. The baseline at audit time was a 1.09 MB main JS bundle (312 KB gzip), 2.1 MB of hero layers for the 2560 set (4.1 MB for the 3840 set; about 100 MB / 230 MB decoded), and 9 Google font styles.

**Rules for this phase**
- Steps are in the order to do them. Measure first, then the changes nobody can see, then asset work, then rebuilt effects (these need Najah's eye), then the low-end mode on top.
- One step = one or more commits, each `perf(<scope>): …`. Run `npm run build` and lint for undefined names after moving code (the 2026-10-23 LEARNED in progress.md). Log each step in `progress.md` with before/after numbers, and update `WAYFINDER.md` for any new or moved file.
- **No visible change without Najah's OK.** Steps marked **(look check)** change how something is drawn: build it on the live site, keep the old path until Najah has compared both in the dev run, and explain the difference in plain words.
- A new shared module or event is a contract change: update `GEMINI.md` first and flag it in the commit and `progress.md`.
- A slower frame is not always the code: before blaming a change, restart `npm run dev` and hard-reload (2026-10-22 LEARNED).

**Najah's to-dos** (collected as the steps run; none blocks the next step)
- [ ] Push `main` when ready: 26 commits ahead of GitHub as of 2026-11-02 evening (Phase 10.1–10.12 so far and their docs); a push deploys the live site through Workers Builds (Najah: after Phase 10 is done)
- [x] Optional: stop the old `vite preview` servers left running on ports 4173–4175 from earlier sessions (2026-11-02: already free)
- [x] Add `VITE_MEDIA_BASE_URL=https://media.najahluthfi.com` to `.env.local`, so local builds load media without it on the command line (10.1) (2026-11-02)
- [x] Delete the old files in `perf/` (the `*-x1.json` / `*-x6.json` traces are ~500 MB; gitignored) (10.1) (2026-11-02; the 2026-11-02 traces since then can go too, any time)
- [ ] Optional: Paint-flashing screenshots of the Contact pan and About (DevTools → ⋮ → More tools → Rendering → Paint flashing) (10.1)
- [x] In `npm run dev`: hover the scroll rail (it still brightens), drag along it (the ghost marker follows smoothly), move the mouse in About (the lights still lean) (10.2) (2026-11-02: fine)
- [x] Answer 10.7f: does the hero title lockup exist as vector art? (2026-11-02: no, it's a Photoshop raster with blur, so no SVG; Claude tries a lower WebP quality instead and shows a side-by-side)
- [x] Decide 10.7c (look check, not built): merge sky + stars + moon into one image (7 layers → 5); stars and moon would then stop growing slightly (1.5×) during the fly-through (2026-11-02: skipped; after 10.7a it would only save ~15 MB and one layer)
- [ ] Decide 10.7g (look check, not built): lift the curtain once the sky, main cloud and title have decoded instead of all seven layers; the rest fade in as they arrive (2026-11-02: Najah wants it after he makes the hero intro animation)
- [x] Judge 10.7b: on a 1080p screen, the 1920 hero set (1.3 MB instead of 2.2 MB) makes the clouds' halftone dots slightly softer. Use it for 1080p screens, or only in the low-end mode (10.11)? (2026-11-02: every screen)
- [x] Judge 10.7f: open the title comparison page Claude made and pick the smallest quality that looks the same (2026-11-02: all looked the same at normal zoom; D, quality 65)
- [ ] Run `npm run media:720` (no ids: every project without a 720p cut; long, ~36 projects) then `npm run media:upload -- --pending` (10.12). Until then slow connections just fall back to the 1080p cut, as today
- [ ] Optional, decide (10.12): also switch a playing detail video to 720p when the 1080p one actually stalls (buffering mid-play), for connections Chrome doesn't rate as slow. Claude builds it if you want it
- [ ] Know (10.10): this laptop's Chrome may draw on the Intel chip (the test browser does); if so, once 10.11 exists you'll see the lite look here. `?perf=full` in the URL forces the full look on this browser (remembered; `?perf=auto` undoes it)
- [ ] Decide 10.4b and 10.4c (look checks, not built yet; Claude builds both behind a switch for a side-by-side when you're free): the liquid background drawn at half resolution (only its fine grain could change, moved to a CSS grain layer), and drawn at 30 fps instead of every frame (the mouse stir may feel less smooth)

**Next session (start here)** (2026-11-02): everything left needs Najah's eye or hands. Build the look checks one at a time, each behind a switch (old path kept) so Najah flicks between old and new in `npm run dev`, explained in plain words (his memory rule): **10.4b/c first** (background at lower resolution and/or 30 fps; it draws ~165×/s on his 165 Hz screen, so a frame cap matters most), then 10.8c (About dust at 1×), 10.8a (liquid logo as alpha WebM), 10.9b (Contact shadow twins). Then 10.11, item by item with Najah, then 10.13 (re-measure, compare only back-to-back runs: the idle frame interval varied 6–21 ms between runs today). Why these matter: the 2026-11-02 trace showed the pan, About and the hero are GPU-bound on integrated graphics, not main-thread-bound (progress.md).

**Steps**

- [x] **10.1 Baseline measurement.** (2026-11-01; Paint-flashing screenshots still to take by hand) Nothing gets optimised before this exists. Record every number in `progress.md` under a "Perf baseline" line; 10.13 repeats it.
  - Lighthouse (load performance only; it doesn't measure scroll smoothness): `npm run build && npm run preview` (port 4173; needs `.env.local` for `VITE_FORMSPREE_ID` and `VITE_MEDIA_BASE_URL`), then `npx lighthouse http://localhost:4173 --preset=desktop --output=html --output-path=<scratchpad>/lh-desktop.html` and a low-end run: `npx lighthouse http://localhost:4173 --form-factor=desktop --screenEmulation.disabled --throttling-method=devtools --throttling.cpuSlowdownMultiplier=6 --output=html --output-path=<scratchpad>/lh-lowend.html`. Chrome is installed at the default path. Record LCP, TBT, Speed Index, total transfer and JS size. Najah can also run Lighthouse himself from DevTools → Lighthouse.
  - Scroll smoothness (the real target), by a terminal script so every run is identical and 10.13 can repeat it exactly. Write `scripts/perf-trace.mjs` (Najah agreed, 2026-10-30; `puppeteer-core` as a devDependency, driving the installed Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`). Run it **headful**, not headless: headless Chrome draws without the GPU, so its frame times mean nothing for this site (the 2026-10-04 LEARNED). It: opens the given URL (default `npm run preview` on port 4173) at 1920×1080; turns on CPU throttling through CDP (`Emulation.setCPUThrottlingRate`, rate 1 and rate 6 as two runs); waits for the hero curtain to lift; starts a trace (`page.tracing.start` with the `devtools.timeline` categories); scrolls top to bottom along a fixed path through Lenis (`window.scrollTo` in steps, or wheel events at a fixed rate, the same every run); opens and closes All Works and All Stills on the way (through the rail's `open-view-all` event); stops the trace. Alongside, a `requestAnimationFrame` frame-time recorder injected into the page labels each frame with the section it was in (read from the `scrollMarks` positions). Output to the scratchpad or a gitignored `perf/` folder: the raw trace (opens in DevTools → Performance), and a summary table per section (hero fly-through, Works, Stills, Contact runway, About, each View All): median and 95th-percentile frame time, % of frames over 16.7 ms and over 33 ms, the longest frame, and long tasks over 50 ms. Paste the summary into `progress.md`.
  - By hand, for what the script can't show: Najah (or a session with Claude in Chrome connected) takes DevTools → Rendering → "Paint flashing" screenshots of the Contact pan and About, and the Layers panel layer count and memory for the hero and About.
  - Claude in Chrome (the browser extension, connected with `/chrome`) is for looking: console errors, screenshots, checking a change in the real browser. It can't throttle the CPU or open DevTools, so it can't take the low-end numbers.
  - Bundle make-up: `dist/assets/main-*.js` size per dependency (try `npx vite-bundle-visualizer`; if it doesn't support Vite 8 / rolldown, compare `dist` sizes with and without each import). The audit estimated Three.js at over half the bundle; confirm it.

- [x] **10.2 Let idle loops rest.** (2026-11-01) No visible change. Each `gsap.ticker` callback must return early when nothing it draws has changed, so a still page costs close to nothing (laptops then also run cooler and throttle less).
  - `shared/scroll-rail/scroll-rail.js` frame loop (section 5, ~L572): today it writes `--wake` on the root every frame (a style recalc of the whole rail), calls `gsap.set` on the playhead and left tick every frame, and toggles `.is-idle` every frame. Write `--wake` only when it changes by more than 0.001, and snap it to the target when close. Remember the last `ph`, `pV1` and `hop` values and skip the `gsap.set`s when they're unchanged. Toggle `is-idle` only when its value flips. The `ghost` lerp likewise.
  - `shared/cursor/cursor.js`: when the cursor has reached the mouse (distance < 0.1px), the angle has settled and the offset has reached its target, skip both transform writes.
  - `sections/about/viewfinder.js` ticker (~L187): past the wipe it calls `frameTl.progress()` and `lightTl.progress()` every frame even when `frameProgress` has reached its target, and runs the lean lerp when the mouse is still. Skip the progress calls when |target − frameProgress| < 1e-5 and the lean/drift have settled. Keep `backdrop.dust.nudge()` working (the dust has its own loop).
  - Check the rest stay gated: stills row (already: on screen + no overlay), All Works list Lenis (already), skills graph (runs only while its part is visible; its float is by design, so leave it for the lite tier in 10.11), `sections/about/stepper.js` blur ticker (cheap; leave it).
  - Verify: DevTools Performance, page at rest for 5 s with the mouse still: scripting time per frame near zero outside About.

- [x] **10.3 Replace Three.js with a small shared WebGL helper.** (2026-11-01) No visible change, about half the JS bundle. Three is used only for two full-screen quads with a fragment shader: `shared/effects/interactive-bg.js` (the liquid background) and `createGridBackground()` in `sections/stills/view-all-stills.js` (All Stills' crosshair grid). Neither uses textures, meshes or a camera in any real way.
  - Contract/stack change: update `GEMINI.md` → Stack ("Three.js only where…" becomes "raw WebGL through `shared/effects/fullscreen-shader.js`") before the code, and get Najah's OK.
  - New `shared/effects/fullscreen-shader.js` → `createFullscreenShader(canvas, { fragment, uniforms, resolutionScale = 1 })` returns `{ set(name, value), render(), resize(), destroy() }`. One triangle covering the screen (no index buffer), WebGL1 context `{ alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }` (match Three's defaults so the colours don't shift), and a fixed vertex shader that passes `vUv`. The fragment source gets `precision highp float;` prepended (Three injected it). Uniform locations cached once. Handle `webglcontextlost` / `webglcontextrestored` (rebuild the program; until then draw nothing, and the CSS background under the canvas stays).
  - Port both shaders unchanged apart from removing `projectionMatrix * modelViewMatrix`. Keep their tickers, scroll marks and mouse lerps exactly as they are.
  - Remove `three` from `package.json` and rebuild. Verify the colours by screenshots at the same scroll positions before and after (Works, Stills blend midpoint, All Stills open), and update WAYFINDER (Background, Stills View All).

- [ ] **10.4 WebGL background: draw less.** (a done 2026-11-01; b, c wait for Najah) `shared/effects/interactive-bg.js` draws the whole screen at up to 2× pixel density on every frame from the hero's `sky-clear` mark to About's `about` mark, most of the page. On integrated graphics this is the single largest cost.
  - a) No visible change: stop drawing while Contact's paper covers the screen. `.typographic-runway` and the contact panel have opaque Alabaster backgrounds (contact.css ~L56, ~L269), so from contact's `contact` scroll mark (stills fully out of frame) to the end, the canvas is hidden. Add it to the existing `scrollMarks` listener like `coveredFrom`, with a margin, plus a short lag window for scrolling back up (contact's pan is `scrub: 0.8`, like the hero's `SCRUB_LAG_S`). Verify by scrubbing back and forth across the stills → runway handover: no frozen frame may show.
  - b) **(look check)** Render at half resolution: `resolutionScale` 0.5 in the 10.3 helper (the canvas's CSS size stays 100%; the browser stretches it). The liquid is soft, so only the grain changes. The grain in the shader is a static hash of `vUv` (no time term), so move it out of the shader to a CSS grain layer over the canvas, using the shared `grainTileURL()` (`shared/effects/grain-tile.js`), and tune the strength to match. Compare at 1×, 0.5× and 0.35× with Najah.
  - c) **(look check)** 30 fps option: the liquid moves slowly (`uTime * 0.05`), so render every other tick, keeping `uTime` real time. The mouse stir may feel less smooth: Najah decides. If kept only for the lite tier, wire it in 10.11 instead.

- [x] **10.5 Code-split what isn't needed at first paint.** (2026-11-01: the Lottie player and comp split; the other candidates measured at 7–11 KB each and left in, see progress.md) No visible change. A low-end CPU spends real time just parsing and compiling a 1 MB bundle before anything responds. No dynamic `import()` exists yet.
  - Rule: every `initX(lenis)` stays synchronous and is still called only from `main.js` (contract). Inside, a section keeps a light stub that registers its events, `window.close*` globals and scroll marks, and `import()`s its heavy module on first open. Then, while the browser is idle (`requestIdleCallback`, with a `setTimeout` fallback), it pre-imports the module so the first open isn't delayed.
  - Candidates, biggest first: All Stills (`view-all-stills.js` + its shader), All Works (`view-all.js`, which pulls Flip and a second Lenis), the stills viewer (`still-viewer.js`, opened from `stills.js` and through `open-still-detail`), the skills graph (`skills-graph.js`, import when About's skills part nears the viewport), lottie-web for the nav mark (`shared/nav/nav.js` `initMark()`: show the static logo SVG first, import the player after load).
  - Do **not** lazy-load About's core (`about.js` `measureLayout()` emits scroll marks during init and the rail depends on them), the hero, the carousel or the detail overlay (the carousel opens it; Flip needs it ready).
  - Verify: `dist` now has separate chunks; the main chunk is noticeably smaller; each overlay opens correctly on the very first click, with no network cache, on throttled 3G in DevTools (it waits for its chunk, then opens).

- [x] **10.6 Self-host and trim the fonts.** (2026-11-01) No visible change. `index.html` loads Inter (400/500/600), Libre Baskerville (400, 700, 400 italic) and Space Mono (400, 700, 400 italic, 700 italic) from Google: 9 files after two extra connections.
  - Grep every `font-family` / `font-weight` / `font-style` (and the tokens in `design-tokens.css`) to list the styles actually used; drop the rest.
  - Download those styles as latin-subset `woff2` into `/public/fonts/`, write the `@font-face` rules in `shared/styles/global.css` (with `font-display: swap`, as now), and remove the Google `<link>`s and preconnects from `index.html` and `404.html`.
  - `<link rel="preload" as="font" type="font/woff2" crossorigin>` only the serif style the hero's `.hero-title-line` uses (hero.js `revealWhenDecoded()` waits for it before lifting the curtain).
  - Verify the curtain lifts no later than before, and the text renders identically (same fallback metrics).

- [ ] **10.7 Hero: lighter layers, faster first frame.** (2026-11-01: surveyed, see progress.md; a done 2026-11-01; e measured and dropped; b, d and f done 2026-11-02; c skipped; g waits for Najah's intro animation) Overlaps Phase 9's hero item "preload the sky and main cloud…": do it here and tick both. Files: `scripts/hero-layers.mjs`, `sections/hero/hero.js`, `hero.css`, `index.html`.
  - a) **Done** (`9e4052c`): decoded memory 98 → 61 MB (2560 set), 220 → 137 MB (3840 set); crops placed by `layers.json` + `.hero-layer-frame`; verification method and the two LEARNEDs (no `decoding="async"`, 16 px macroblock-aligned crops) in progress.md. Original spec: crop each layer to its content. Most of each frame is transparent, but it still costs full-frame decode memory and full-screen drawing. In `hero-layers.mjs`, find each master's opaque bounding box (sharp `trim()` or by reading the alpha channel), crop to it plus a small margin, and print the box as fractions of the 5504×3072 frame into a generated `resources/Hero BG/Layers/layers.json`. In `hero.js`, each `.hero-layer` keeps its current size and transforms; inside it, a child box reproduces the frame's `cover` placement (aspect `LAYER_ASPECT`, centred, covering the layer), and the cropped image is placed in that box at the stored percentages. Check every layer lines up pixel-exact against the old build (screenshot diff at rest and mid fly-through).
  - b) **Done** (2026-11-02). Add a 1920 set and pick it in `layerWidth()` for small viewports × DPR (and for the lite tier, 10.11). Since 10.7a: add 1920 to `WIDTHS` in `hero-layers.mjs` (it writes the 1920 boxes into `layers.json` too) and leave the committed sky files as they are unless the sky gains a 1920 encode. Verify the same way as a: headful puppeteer screenshots of the old and new builds (on separate preview ports) at rest and at 4 points of the fly-through, at a viewport that picks 1920, and diff them.
  - c) **(look check)** Merge sky + stars + moon into one image if Najah accepts the small motion change (sky doesn't scale, stars and moon do, at 1.5×, starting at 0.30 and 0.25). 7 layers → 5.
  - d) **Done** (2026-11-02: the sky only; the halftone clouds were no smaller at equal quality). Try AVIF beside WebP (sharp supports it). AVIF is smaller, but slower to decode on a weak CPU. Keep it only if decode time (`img.decode()` timing on a 6× throttled CPU) doesn't grow; serve it with WebP fallback.
  - e) Don't let the 10 carousel posters compete with the hero: they're under the hero in the pinned stack, so they download at once. Defer setting their `src` until the curtain has lifted (an option in `createProjectMedia()` in `shared/media/video-playback.js`, e.g. `data-poster-src` filled by videos.js; shared change, flag it).
  - f) **Done** (2026-11-02: no vector; quality 65 / alpha 50, 99/164 KB). The title lockup is 200 KB (1600) / 336 KB (2400). Ask Najah whether it exists as vector art; an SVG would be a few KB and sharp at any size. Otherwise try lower WebP quality.
  - g) Curtain: lift once the layers that fill the frame (sky, main cloud, title) have decoded, not all seven; the rest fade in as they arrive (the Phase 9 audit P2 item).

- [ ] **10.8 About: fewer layers, no per-frame video filter.** Files in `sections/about/`.
  - a) Liquid logo **(look check)**: `.about-logo-intro` / `.about-logo-loop` are luma-keyed by the `#about-logo-key` SVG filter (about.css ~L528), which reprocesses every video frame. Encode alpha versions instead: VP9 WebM with alpha (`-c:v libvpx-vp9 -pix_fmt yuva420p`) from the ProRes masters in `resources/`, with alpha computed from brightness exactly as the feColorMatrix in `about.js`'s defs does (read its matrix and reproduce it in ffmpeg, e.g. `split` → `format=gray` as alpha → `alphamerge`, colour un-premultiplied to match). Upload as R2 `videos/liquid-logo-intro.webm` and `videos/liquid-logo.webm`. In `liquid-logo.js`, use the WebM and drop the filter where the browser plays VP9 alpha (Chromium, Firefox); Safari keeps the MP4 + filter path (HEVC alpha can't easily be made on Windows). Compare edges with Najah on both dark and lit backdrops.
  - b) **Measured and dropped** (2026-11-02: the outer `.backdrop-light` layers draw no content, so each light already has one texture; nothing to save). No visible change: the backdrop lights have `will-change` on both `.backdrop-light` and `.backdrop-glow` (about.css ~L99, ~L105), so 6 huge layers (up to 100vmax square each). Give each light one layer: fold the glow's drift (`LIGHT_DRIFT` in `film-light.js`, tweened on the inner glow) into the light's own transform, computed in the viewfinder ticker next to the per-shot setup and the lean (one quickSetter per axis). Check the layer count and GPU memory in the Layers panel before and after.
  - c) **(look check)** Dust canvas (`about-dust.js` ~L144) draws at up to 2× DPR: draw at 1× (soft motes don't need retina) and compare.
  - d) Only if the 10.13 trace still shows About heavy: draw the lights, dust and grain in one canvas through the 10.3 helper instead of about 8 stacked layers. Large rewrite; Najah decides.

- [ ] **10.9 Contact window light: shadows without repainting.** Files: `sections/contact/window-light.js`, `contact.css` (Window Light section ~L750). On every frame of the pan, `update()` writes `--shadow-x/-y` on every visible caster, which changes a *blurred* `text-shadow` / `box-shadow` (repaint of every word), while the casters blend with `darken` over the `multiply` window layer.
  - a) **Done** (2026-11-02; Paint is only ~3 ms/frame of the pan at 6×, and the pan is GPU-bound, so b is a look check for its own sake, not a must). No visible change, first: quantise the offsets to 0.5 px and skip the write when a caster's value hasn't changed. Measure with Paint flashing. If the pan holds 60 fps on a 6× throttled CPU, stop here.
  - b) **(look check)** Otherwise, new logic: each caster gets an `aria-hidden` shadow twin (a copy of the word or tile outline, painted in `--shade-rgb`, `filter: blur(var(--shadow-soft))` set once, its own layer), placed under the caster and moved only by transform each frame. Blurred once, then moved by the compositor, nothing repaints during the pan. The darken blend stays on the twin. Keep the near "contact" shadow (`* 0.12`, 1px) as a static text-shadow if it reads the same. Najah compares side by side at three points of the pan and at the pin end.

- [x] **10.10 Low-end mode: detection.** (2026-11-02, `0c7250b`; on this laptop's Intel UHD the watchdog turns lite in Contact even at full CPU speed, see progress.md) New shared module `shared/perf/perf-tier.js` (contract change: add it, the `data-perf` attribute and the event to `GEMINI.md` first, then WAYFINDER).
  - Exports `perfTier()` → `'full' | 'lite'` and sets `data-perf="full|lite"` on `<html>` before the sections init (imported first in `main.js`).
  - Signals at load: `navigator.deviceMemory <= 4` (Chromium only), `navigator.hardwareConcurrency <= 4`, `navigator.connection?.saveData`, and the WebGL renderer string (`WEBGL_debug_renderer_info`) for known weak integrated GPUs (older Intel HD/UHD; not Iris Xe or Apple silicon). Decide from two or more signals, not one.
  - Watchdog at runtime: sample frame times from `gsap.ticker` while the page is scrolling (ignore idle frames). If the median over ~2 s is above ~22 ms, switch to lite once, then dispatch `perfTierChange { detail: { tier } }` and update `data-perf`. Never switch back in the same visit (no flicker between looks).
  - Override for testing and for Najah: `?perf=lite` / `?perf=full`, remembered in localStorage (wrapped in try/catch).
  - Relates to Phase 9's later site-wide pause control: separate concerns, but the two may share the same module style.

- [ ] **10.11 Low-end mode: what changes.** Najah picks, item by item, which effects drop in lite. Explain each one plainly before building it (his memory rule). Proposal:
  - Motion blurs off (crossfade or plain slide instead): carousel `#motion-blur` (`videos.js`, `BLUR_PEAK` 25 px on a wide track), stills row `#stills-motion-blur`, About's step blur `#about-motion-blur` (`stepper.js`), viewer slides (`viewer-nav.js` `setBlur`). SVG Gaussian blurs on large areas, re-run every moving frame, are among the heaviest things on integrated graphics. Optional, Najah's call: a cheap "smear" (2–3 faded copies trailing by transform) so lite still feels like motion.
  - WebGL background: 0.35× resolution at 30 fps, or a static frame.
  - About: dust off or a third of the motes; light drift off (setups still change per shot).
  - Contact: shadows fixed at their pin-end direction instead of following the pan.
  - Hero: the 1920 layer set (10.7b) even on larger screens (1080p screens already get it).
  - Skills graph: idle float off (`setDrift(false)`, as REC pause already does).
  - Each module reads `perfTier()` at init and listens for `perfTierChange` to downgrade live.

- [ ] **10.12 Full video cuts for slow connections.** (code done 2026-11-02, `ba2b070`; waits for Najah's `npm run media:720` + upload. Chosen on Save-Data or a 3G-or-worse connection, not `downlink < 5`: Chrome read 1.7 Mbps on a line that streams 1080p fine, and the perf tier measures graphics, not bandwidth) `scripts/media.mjs` encodes full cuts at 1080p up to 8 Mbps (the largest is 246 MB); on a slow connection the detail view stalls.
  - Add a 720p rendition in `encode` (`-crf 23 -maxrate 3M`) named `videos/<id>-720.mp4`. A naming convention, so `Project` gains no field, but write it in GEMINI.md's data contract. Uploaded with `--pending` as usual.
  - In `loadFullCut()` (`shared/media/video-playback.js`), choose 720p when `navigator.connection.downlink < 5`, Save-Data is on or the tier is lite; if the 720p file errors, fall back to the 1080p one (no MEDIA OFFLINE for a missing rendition).
  - Re-encoding every project is long: Najah runs it (`npm run media:encode` per id, or add a `--only-720` flag that skips the existing full cut and preview).
  - Optional: previews are 1280 on the long side for small tiles; 960 may be enough. Measure before changing.

- [ ] **10.13 Re-measure and hand over.** Repeat 10.1 exactly (same commands, same throttle, same scroll path) in both tiers (`?perf=full`, `?perf=lite`). Put a before/after table in `progress.md`. Anything still janky gets a new step here, or a FLAG in progress.md. Then tick this phase and run Phase 8's pre-release review.

## Phase 8: Launch [O]

- [ ] Opus pre-release review (after Phase 10): performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links, meta description and OG/link-preview tags, sitemap and robots.txt
- [ ] Privacy page: the contact form collects names and emails, so a short page (what's collected, that it goes through Formspree, how to ask for deletion) linked next to the copyright. Najah decides whether it ships with v1
- [ ] Najah: add `najahluthfi.com` to Google Search Console (Domain property, verified by a DNS record in Cloudflare), request indexing; put the address in Instagram and LinkedIn bios

## Phase 9: Impeccable [G, O]

Najah runs `/impeccable critique <target>` and `/impeccable audit <target>` on each section, then the issues they raise are fixed. Rules:
- `GEMINI.md` and `design.md` outrank Impeccable. Drop any finding that conflicts with them, and ignore mobile/responsive findings (post-v1).
- Fixes follow the usual gate: `npm run build` passes, Najah checks the dev run, one commit per section.

**Hero** (`sections/hero`)
- [ ] Tab order (FLAG in progress.md): the first Tab shows the ring on the chevron, not the nav or glass buttons. Najah runs a focusin console log
- [ ] Logo intro replaces the plain fade from black (waits on Najah's logo animation). Do the loading fix with it: preload the sky and main cloud, lift once the layers that fill the frame have decoded (audit P2)
- [ ] Najah: keep or rethink the centred title layout (critique item; current lean is keep)
- [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second

**Contact** (`sections/contact`)
- [ ] Contrast in the window light's shade (deferred by Najah)

**Later: sound design** [G]
- [ ] Subtle, muted mechanical clicks when clicking into or typing in the Mad Libs spans, and a low-frequency hum during the radial wipe. Needs a mute control and must stay silent until the visitor interacts (browsers block autoplaying audio); could share the site-wide pause control's switch
