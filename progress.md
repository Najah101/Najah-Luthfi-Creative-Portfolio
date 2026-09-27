# Progress

Append-only. Never delete or rewrite entries.
Entry: `YYYY-MM-DD | agent | task | outcome`
Mistakes: a line starting `LEARNED:` stating the mistake and the fix. Read every LEARNED line before starting work.

---

## Migrated history (from LEARNINGS.md, 2026-09-26)

2026-09-16..21 | gemini | built nav, hero, videos carousel + view-all, detail overlay, stills row + view-all, contact runway + form, cursor, industrial-btn, WebGL background | done (see git log for detail)

### Approach
LEARNED: Built dither, hero parallax, halftone text and 3D stills in WebGL/Canvas first, then rewrote each in DOM/CSS → default to DOM/CSS; use Canvas/WebGL only when CSS genuinely can't do it.
LEARNED: Tried to bend a complex architecture (a Three.js gallery) into a simpler design → when requirements get simpler, delete it and rewrite it simply.
LEARNED: Spawned browser subagents to verify visuals → too slow; reason from code or ask Najah to check.

### Cursor
LEARNED: Hid the system cursor → never use `cursor: none`; the custom cursor trails the native one.
LEARNED: Used a fixed lerp factor in a ticker loop → normalise it with `gsap.ticker.deltaRatio()` so lag doesn't vary with FPS.
LEARNED: Cursor got stuck in hover state after overlays closed (no `mouseleave` fires) → clear the cursor classes and text explicitly on every overlay close.
LEARNED: A general full-screen cursor-text listener overrode nested interactive elements → add conditional checks or separate listeners for nested controls.
LEARNED: Relied on mousemove timeouts to reset drag state → update the cursor state on `pointerup`; don't let global `mouseout` strip the hover class mid-drag.

### Layering, pointer events, stacking
LEARNED: A transparent pinned section on top blocked clicks below → `pointer-events: none` on the root, `auto` only on its interactive children.
LEARNED: Faded sections with opacity only → animate `pointer-events` together with opacity.
LEARNED: Children of a hidden overlay kept `pointer-events: auto` → scope it to the active state (e.g. `#view-all-stills.active .stills-filters`).
LEARNED: A `z-index` was ignored because the element had no positioning → add `position: relative` to create the stacking context.
LEARNED: An element inside a transformed parent couldn't stack above outside siblings → move it out of the transformed container.
LEARNED: A fullscreen overlay nested inside a transformed/hidden section → put it at a higher DOM level and open it through CustomEvents.
LEARNED: Hero pinned with `pinSpacing: false` made the next section scroll underneath → wrap both sections in a relative stack and pin the stack.

### CSS
LEARNED: Radial-gradient mask shorthand gave a hard edge → use two explicit stops: `radial-gradient(circle, black var(--r), transparent calc(var(--r) + var(--blur)))`.
LEARNED: Recomputed a radial-gradient every frame → 100% GPU; use nested translate masks (outer `overflow: hidden` moves one way, inner moves the opposite way).
LEARNED: A sibling blur layer inherited another layer's animated mask expansion → keep each layer's mask/opacity logic independent.
LEARNED: Absolutely positioned children were clipped by an inherited parent `max-width` → check the parent's max-width before expanding.
LEARNED: Overlaid same-size images with absolute positioning → use `grid-area: 1 / 1`.
LEARNED: Parallax layers showed their edges → oversize them beyond the viewport, plus `will-change: transform` and `backface-visibility: hidden`.
LEARNED: A frosted glass surface was illegible over bright content → always test translucent layers against the real background (a darker tint fixed it).
LEARNED: A glass button used a 0.5 dark fill that drowned out the blur → use ~0.04 background opacity plus a subtle inset edge shadow.
LEARNED: A custom element's text wrapped and collided with nearby elements → `white-space: nowrap` on its flex content.
LEARNED: Text rotated -90° got clipped by `overflow: hidden` before the rotation applied → use `white-space: nowrap` and visible overflow.
LEARNED: A 2×2 bordered grid drew double borders → borders go on items' right/bottom and the container's left/top.
LEARNED: A 3-column centered grid was skewed by flex offsets → use `grid-template-columns: 1fr auto 1fr`.
LEARNED: GSAP morph targets kept stale hardcoded width/radius after a layout change → update the target properties whenever the layout changes.

### Typography
LEARNED: Shared clamp ratios across fonts → tune each font manually; serif and sans widths differ a lot.
LEARNED: Tight line-height inside an `overflow: hidden` mask clipped Libre Baskerville's descenders → `line-height` 1.08+, `padding-bottom: 0.35em`, start at `translateY(125%)`.
LEARNED: Scaling single words with `em` caused vertical jitter → keep `vertical-align: baseline`.
LEARNED: Hardcoded vw offsets for chained text lines → measure `offsetWidth` after `document.fonts.ready`.
LEARNED: Masked single display lines stretched to full width → `width: max-content` on single lines, `width: 100%` on wrapping paragraphs.
LEARNED: Mixed wildly different display sizes in one continuous sentence → use one shared display clamp with alternating offsets.

### GSAP, grids, drag
LEARNED: `align-content: start` with `aspect-ratio` collapsed rows in WebKit → use `grid-auto-rows: max-content`.
LEARNED: `width: 100%` on Flip items blew them up to the container width when made absolute → don't set width on Flip-animated grid items.
LEARNED: `overflow: hidden` on a small target cropped a big overlay flying back into it → use `Flip.fit()` or set `overflow: visible` during the flight.
LEARNED: Flip aimed at an off-DOM mock element failed silently → Flip only works on elements in the DOM.
LEARNED: 3D transforms on a Flip container caused position mismatches → no 3D transforms on a Flip parent.
LEARNED: Used Flip on an infinite wrapping grid → it conflicts with `gsap.utils.wrap`; use explicit out/in animations instead.
LEARNED: Staggered by DOM order on a wrapping grid → sort by on-screen X/Y right before staggering.
LEARNED: Destroyed old grid items instantly during overlapping out/in transitions → keep them in the physics loop until they finish animating out.
LEARNED: Mouse parallax overwrote `style.transform` and broke the ScrollTrigger scale → use `gsap.set({x, y})` so GSAP blends them.
LEARNED: Native image drag ghosted inside a drag container → `pointer-events: none` on the images.
LEARNED: Hash links into a pinned horizontal track went to the wrong place → intercept them and scroll Lenis to the ScrollTrigger start/end.
LEARNED: Removed a shared `mousemove` listener for one feature and broke another → check every feature that depends on a listener before removing it.

### Runway and camera
LEARNED: Added per-element parallax, fades and skews to a "camera pan" surface → lock everything 1:1 on a solid canvas; movement relative to the camera breaks the illusion.
LEARNED: Underlines triggered on the line container → measure the target word's rect (`.underlined-word`) instead.
LEARNED: SVG `pathLength` + `non-scaling-stroke` cut dashes short on stretched SVGs → use `transform: scaleX()` with `transform-origin: left`.
LEARNED: Drew a scroll-trimmed path at the viewport edge → anchor the drawing tip at ~75% of screen width.
LEARNED: The accent wave kinked or collided with text → horizontal tangents at every crest and trough, gentle amplitude, and points anchored to the gaps between text blocks.
LEARNED: Display phrases collided on the runway → measure the combined text width before placing the next beat.

### Forms
LEARNED: `contenteditable` inputs accepted rich HTML on paste → intercept paste (the form now uses `<input type="text">`).
LEARNED: `ch`-width inputs were sized including the bracket padding → size them to the placeholder's character count exactly.

### Shaders
LEARNED: Interpolated several colour uniforms per theme from JS → pass one `uTheme` scalar and mix colours on the GPU.
LEARNED: Expected WebGL to blur the DOM behind it → it can't unless given the page as a texture; avoid frosted glass over WebGL canvases.

### Tooling
LEARNED: PowerShell `echo >>` / redirection corrupted markdown with UTF-16 null bytes → only write files with editor tools.
LEARNED: Ran Vite init inside a non-empty directory → generate into a temp folder and copy over.

### Open idea (from the old Standing Suggestions)
2026-09-19 | gemini | idea: skew/stretch video items based on Lenis scroll velocity | not built

---

2026-09-26 | opus | project init protocol: rewrote GEMINI.md, added design.md, design-tokens.css, PLAN.md, progress.md, rewrote WAYFINDER.md, retired LEARNINGS.md | docs only, no site code touched; awaiting approval
2026-09-26 | gemini | token consolidation & recolour (Phase 1) | done. Wired design-tokens.css, replaced hardcoded values (#BB342F, fonts, radii, soft shadows) with tokens, removed tokens.css. Flagged off-palette colors.

### Open items (Phase 1 flags)
LEARNED: The following off-palette hex colors remain hardcoded in the codebase and should be addressed/approved by Najah: #FFFFFF (and #fff/white), #000000 (and #000/black), #FFDE00, #F4F5F4, #1A1A1A (and #1a1a1a).
2026-09-26 | opus | Phase 2 structural cleanup: detail overlay → shared/detail-overlay; projects + stills → shared/content (sections render from data); HalftoneText.js deleted; package renamed | done, build passes, rendered DOM checked in headless Edge; contract updated in GEMINI.md first
2026-09-26 | opus | restored PLAN.md after the Phase 1 commit overwrote it from a stale copy; recorded Phase 1 leftovers | done
LEARNED: [2026-09-26] The Phase 1 commit rewrote PLAN.md from a stale in-memory copy, silently reverting Najah's decisions → re-read a doc file immediately before editing it and edit only the lines you mean to change; never write a whole doc back from memory.
LEARNED: [2026-09-26] `cloneNode` copies attributes, not properties → any element that will be cloned (grid templates) must set `muted`, `playsinline` etc. with setAttribute, not `video.muted = true`.
LEARNED: [2026-09-26] Shared content arrays are imported by several sections → copy before mutating (`[...stills]` before an in-place shuffle).
2026-09-26 | gemini | Phase 1 leftovers: removed hero title hover reveal, removed contact button box-shadow, replaced hardcoded #141414, #E6E8E6, rgba(20,20,20,...), and radii with tokens / color-mix | done, build passes
2026-09-26 | gemini | contact grid lines extension & 4 hover transition preview | done. Created preview-contact-transitions.html, .css, .js with live custom cursor, full-cell hit area, extended lines framing form, and interactive switcher/comparison for all 4 transition mechanics.
2026-09-26 | gemini | contact Option 1 bounce workbench | done. Deleted options 2 and 3; removed all opacity fade; implemented mechanical roll with scale-down bounce on hover and scale-up overshoot bounce on leave; added live workbench controls (presets, scale slider, duration slider, slow-mo toggle).
2026-09-26 | gemini | stationary text line-wipe transition workbench | done. Implemented stationary text layers where neither text translates up/down; wiped by a horizontal line of customizable height (transparent or background color); integrated scale-down bounce on hover and scale-up bounce on leave; added live controls for line height, direction (top-down, bottom-up, curtain, side), line appearance, and bounce physics.
2026-09-26 | gemini | made wiping line completely invisible | done. Removed solid .wipe-line element; replaced with a purely transparent clip-path gap of customizable height (--wipe-line-height) so no colored stripe or artifact appears when the box background changes on hover.
2026-09-26 | gemini | implemented contact grid line extension & stationary wipe in live site | done. Updated index.html and contact.css with extended horizontal drafting lines, semantic anchor elements with full-cell hit areas (mailto, tel, Instagram, LinkedIn), stationary text layers with 15px invisible top-to-bottom clipping wipe, snappy bounce (0.88 scale, cubic-bezier(0.34, 1.56, 0.64, 1), 0.51s speed), and removed hover arrows.
2026-09-26 | opus | Phase 6 About "Final Cut" planned with Najah and specced in PLAN.md; GEMINI.md contract gains `Experience` + `Skill` (shared/content/about.js) and the core loop now ends on About; Najah wants About built before the other open phases | done, docs only
2026-09-26 | gemini | Phase 6 About stage 1: created shared/content/about.js with placeholder experience & skills, implemented sections/about markup in index.html, about.css, and about.js for all five parts (slate, origin scenes, EDL, skills cluster, tagline & fade out) | done, static layout & tokens only, build passes
2026-09-27 | gemini | Phase 6 hard cut from contact runway into part 1: built fixed full-screen #about-cut-slate cloned from in-flow slate, wired 0ms cut ScrollTrigger (top bottom → top top) with no tween, seamless sub-pixel handover to in-flow #about, and Lenis anchor scrolling for #about | done, build passes
2026-09-27 | gemini | Phase 6 travelling viewfinder frame & timecode: built fixed #about-viewfinder with 4 corner marks, square markers (echoing .info-marker), timecode/rec status header, scroll-scrubbed HH:MM:SS:FF timecode synchronized with slates, per-part reframe targets (logo → scenes → EDL → skills → letterbox), and deltaRatio-normalised handheld camera operator drift | done, build passes
2026-09-27 | gemini | Phase 6 transitions, EDL, Flip & letterbox: implemented directional mask wipes across origin scenes (descender-safe), red scaleX logging draw-lines & text reveal on EDL rows, GSAP Flip horizontal tile expansion on hover pushing neighbours aside, and scroll-scrubbed cinema letterbox matte bars closing to black on FADE OUT. | done, build passes
2026-09-27 | gemini | Phase 6 viewport sizing & skills scale-up: updated all About parts to 100vw and 100vh except Part 2 Scene Chronology (150vh); upscaled Skills cluster with large tactile tiles (min-height ~95-115px, 52px visual icons, clamp(2.2rem, 3.2vw, 3.5rem) monospace abbreviations, clamp(1.2rem, 1.5vw, 1.7rem) full labels); calibrated viewfinder timeline durations & bounds to the 550vh scroll distance | done, build passes
2026-09-27 | gemini | Phase 6 polish: centered slate grid in 100vh frame, decreased slate meta-bar top padding, switched scene reveals to standard mask-box bottom-up slide (no scroll-up opacity cuts), fixed skills Flip hover by eliminating CSS transition conflicts, removed 50vh closing wipe on tagline, added full-width horizontal dividers across all sections | done, build passes
LEARNED: When using GSAP Flip to expand elements horizontally, remove any CSS `transition: max-width` or `margin` on child elements; CSS transitions prevent Flip from measuring the true expanded geometry and cause severe stuttering.
LEARNED: For scene reveals on scroll, avoid `onLeaveBack` clipping or zeroing opacity abruptly; text should stay revealed once animated in, matching the typographic runway.
2026-09-27 | gemini | Phase 6 navbar clearance fix: restored top padding to `calc(var(--nav-height) + var(--space-xs))` (88px) across .about-part, .about-slate, .about-scenes, .about-edl, and .about-skills, eliminating nav overlap while keeping spacing compact | done, build passes
LEARNED: Fixed navbar is 80px high (`--nav-height: 80px`); full-viewport sections with top header elements must use `padding-top: calc(var(--nav-height) + var(--space-xs))` (88px) to guarantee clean clearance below fixed nav links without excess gap.
2026-09-27 | opus | About revision 1 (view layer, Najah's request): hard cut → angled rotating clip-path wipe with red splice edge; 7 locked 100vh stops (story split into 3) stepped by wheel/keys/nav with velocity-driven vertical motion blur (About-owned SVG filter, separate from the shared #motion-blur); unified padding (one panel rule, one header class, `--about-gutter`) | done, build passes, headless dev run has no console errors; Najah to check the feel
FLAG: no spacing token for a fluid page gutter. About uses a section-local `--about-gutter: clamp(2.5rem, 6vw, 7rem)`; contact uses 5vw and stills 4vw. Najah decides whether to add a `--space-gutter` token and align all sections to it.
2026-09-27 | opus | About revision 2: slate entrance scrubbed by the wipe (SplitText lines + masked text boxes, staggered/overlapping, own eases); steps softened to 1.05 s CustomEase `0.6,0,0.2,1` with 12px max blur; scene chronology restored to one part with original paragraph styling, stepper centres each paragraph; frame timeline now weighted by real scroll distances | done, build passes, headless dev run clean; Najah to check
2026-09-27 | opus | About revision 3: frame targets now hug real content (text-line bounds via Range, tile/table boxes, reveal transforms subtracted), slate frame on intro text, tagline frame on tagline; scene paragraphs centred exactly (50vh container padding, sticky chronology header); scene paragraphs reveal line by line via SplitText; handheld drift cut to a few px | done, build passes; stops walked with ArrowDown in headless Edge over CDP at 1440 wide: every frame = content rect + 28px, each paragraph centre = viewport centre
LEARNED: [2026-09-27] A string property (frame label) sat inside an object GSAP tweened, and GSAP interpolated the digits inside it ("SC 2.0056", "MASTER // 0:0") → keep tweened objects numeric; set text from state (e.g. nearest stop) outside the tween.
2026-09-27 | opus | About chronology spacing: dropped the 50vh container padding for the standard part padding (`--space-lg` under the header, part bottom padding above the rule); scene stops centre each paragraph but clamp to the part and to the header headroom; tried a sticky chronology header, Najah preferred it scrolling with the part, so removed | done, build passes, stops re-walked in headless Edge
LEARNED: [2026-09-27] `position: sticky` silently did nothing because an ancestor had `overflow: hidden` (that makes it a scroll container) → use `overflow: clip` on ancestors of sticky elements.
2026-09-27 | opus | About revision 4 planned (Experience/part 03): spec in PLAN.md Phase 6 → Revision 4 (EVENT column removed, REEL → LINK, EXPERIENCE heading, split-wipe expand with description, red trim line hover-only, masked-rise entrance); CONTRACT CHANGE: `description: string|null` added to Experience in GEMINI.md + placeholder descriptions in shared/content/about.js | done; UI handed to Gemini
2026-09-27 | gemini | Phase 6 About revision 4 (Experience/part 03): 4-track grid (ORG · TIMELINE · ROLE · LINK), ENTRIES count header, toggle button + separate link, AE trim path on hover (scaleX 0→1 left, 1→0 right), hairline dividers + masked cell rise entrance on arrival, and absolute split-wipe expand panel with SplitText description reveal, Esc/CLOSE controls, and snap-shut on step away | done, build passes
2026-09-27 | opus | About revision 5 planned (Skills/part 04): spec in PLAN.md Phase 6 → Revision 5 (skill cubes: 40px squares in three centred rows ai/core/craft, row-scoped Flip hover, centre-out entrance, frame on the cluster wrapper; hover glitch diagnosed as flex-wrap reflow + enter/leave loop + entrance and Flip fighting over transform); CONTRACT CHANGE: Skill gains `group`, `icon` is now a file path in /public/skills/, abbr is required; real skills list in shared/content/about.js | done; UI handed to Gemini
2026-09-27 | gemini | Phase 6 About revision 4 animation tuning: softened split-wipe easing to power3.inOut with heavy overlap (description rises while wipe is still expanding at 44% progress; close travels in parallel with description drop); entrance hairlines (1.05s) and masked text rise (0.95s power4.out) now overlap generously; hover trim lines eased to 0.58s/0.38s power3.out | done, build passes
2026-09-27 | gemini | Phase 6 About revision 4 animation refinement: description IN transition accelerated 25% (0.54s duration, 0.05s stagger, starts at 26% into wipe); [ ESC ] CLOSE unified with editorial text using .edl-close-mask and GSAP yPercent (120→0 on open, 0→120 on close, zero opacity fades); bottom split line handed off seamlessly from row hover at (rowBottom - 1.5px) in #A32D29 (1.5px) and morphs color (power2.in to grey) and thickness (1.5px to 1px) while traveling down to H - 1 | done, build passes
LEARNED: [2026-09-27] When handing off an element's hover trim line to an expanding panel's border line, set `top: 0` explicitly on the absolute line container so `translateY` maps 1:1 with bounding rect coordinates, position the take-over line at `rowBottom - thickness` with matching height/color, and use `power2.in` for the color transition so the line remains visibly tinted during movement before resolving into the neutral hairline.

2026-09-27 | gemini | Phase 6 About revision 5 (Skills/part 04): replaced legacy tiles with 40px tactile skill cubes in 3 centred rows (ai / core / craft) with brick pattern offset inside .skills-stage; implemented row-scoped glitch-free Flip hover with active tween killing and zero layout-property CSS transitions; added centre-out drop entrance on .skill-cube-inner (back.out overshoot, separated from Flip transforms); updated viewfinder frame target to [q('.skills-cluster')]; removed legacy SKILL_ICONS inline SVGs | done, build passes


2026-09-27 | opus | About film-stock background (view layer, About-owned only; no /shared or contract change): `createFilmstock()` in about.js section 11 plus the `.about-filmstock` CSS. Fixed layer at z 55 with canvas-generated grain stepped at 24 fps (transform keyframes, compositor only), a 2.7 s irregular exposure flicker, rare scratch or dust defects via gsap.delayedCall, and a 2-frame splice flash hooked into goToStop() for non-wipe moves; visibility and clip follow setWipe(); prefers-reduced-motion keeps only static grain | done, build passes; Najah to tune strength in the dev run
2026-09-27 | opus | About background revised after Najah's review. The film-stock grain was too strong: removed the animated grain, scratches, dust and splice flash; kept only the exposure flicker. Added `#about-backdrop`: soft in-palette lights (key/ember/fill) plus fine static grain behind the text, per-shot lighting setups scrubbed with the frame timeline, slow drift and pointer lean. Enters under the wipe clip, then docks under the transparent section. Gradient exception to the GEMINI.md "no gradient blobs" rule explicitly requested by Najah | done, build passes; Najah to tune in the dev run
LEARNED: [2026-09-27] `#about-wipe-edge` is a full red polygon that relies on whatever sits directly above it being opaque everywhere except the few-px strip at the front. Making the wipe copy transparent exposed it as a red fill, so any layer inserted into the wipe stack must sit above the edge.
2026-09-27 | opus | About revision 6 planned (Skills/part 04): Najah rejected the Rev 5 cubes (too small, generic, fiddly hover, off-concept). Spec in PLAN.md Phase 6 → Revision 6: three standalone prototypes in prototypes/skills/ (NLE timeline, editing keyboard, vectorscope) that Najah will compare before choosing; extra data (since/level) is mocked locally; no contract change yet; cubes stay live until then | done; prototypes handed to Gemini
2026-09-27 | gemini | Phase 6 About revision 6 (Skills prototypes): created prototypes/skills/ hub index.html and three standalone 100vh editorial prototypes: (A) timeline.html with 3 tracks (V2 AI, V1 Core, A1 Craft audio waveform), year ruler (2018-NOW), interactive lerp-smoothed red playhead scrub, ripple-insert entrance, and clip inspection; (B) keyboard.html with mechanical editing keycaps in 3 staggered rows, stationary hit areas with inner-cap press travel & Brown Red active tint, typewriter readout console, and mechanical rebound landing; (C) vectorscope.html with SVG REC.709 graticule, 3 group sectors, trace bloom entrance, and magnetic target crosshair lock; build passes, prototype files isolated from production bundle | done, build passes

2026-09-27 | opus | About revision 7 planned (Skills/part 04): Najah passed on the three Rev 6 prototypes and chose an Obsidian-style knowledge graph (three areas, grows in BFS from video-editing, hover/click shows an inspector panel with the capability line). Spec in PLAN.md Phase 6 → Revision 7; CONTRACT CHANGE: Skill gains `description` and `links` (undirected, declared once per pair); drafts for all 17 skills in shared/content/about.js (27 edges, validated) for Najah to rewrite | done; graph prototype handed to Gemini
2026-09-27 | gemini | Phase 6 About revision 7 (Skills Knowledge Graph prototype): created prototypes/skills/graph.html with asymmetric 65/35 layout, hand-rolled 100-line spring physics in GSAP ticker with AI/Core/Craft area anchors and drift, BFS branching growth entrance from `video-editing`, SVG hairline edges, degree-scaled DOM node buttons with always-visible mono labels, interactive pointer drag + magnetic snap hover with Brown Red highlight and dimming, and metadata inspector panel with SplitText mask transitions and clickable chip graph navigation; updated prototypes hub index.html and WAYFINDER.md | done, build passes
2026-09-27 | gemini | Phase 6 About revision 7 graph tuning: refactored graph prototype to hide node text except on hover, centered node hit areas with absolute layout to align edge lines correctly, replaced area text labels with large radial area-bg circles representing AI/Core/Craft clusters, and added real-time UI control panel (Repulsion, Spring, Distance, Gravity) in the prototype for tuning; removed legacy prototypes and made graph the sole default index. | done, build passes
2026-09-27 | gemini | Phase 6 About revision 7 graph styling: removed cursor repulsion and idle drift for static physics layout, replaced area background circles with large area hub nodes that connect to all children, changed dimming opacity to 0.02 (near-black) so only hovered and connected elements remain visible | done, build passes
2026-09-27 | opus | Liquify text prototype: prototypes/liquify-text/index.html, WebGL upward-flame text after the HELENA reference (canvas text mask, noise-bent 48-tap smear, heat ramp built from palette tokens with an off-palette reference ramp toggle, cursor lean, wheel ignite, tuning panel). Gradient text is banned by GEMINI.md unless asked; Najah explicitly asked, placement on the site still undecided. Reference-ramp colours are not tokens and must be proposed as tokens if chosen | done, build passes; Najah to review visuals
2026-09-27 | opus | Liquify prototype tuning: two-line phrase in Alumni Sans Black Italic, smooth gradient (static dither, blur floor, lighter grain, dust off), cod-gray background (vignette removed) | done, build passes
LEARNED: [2026-09-27] Shader ray-march jitter that changes every frame reads as sparks racing along the streaks, and the fract(p * big) hash stripes at pixel-sized inputs → use a static interleaved-gradient dither and the Hoskins hash.
LEARNED: [2026-09-27] `npm run build` does not cover `/prototypes/` (not an entry), so a syntax error there passes the build → verify prototypes by fetching the served module from the dev server and running `node --check` on it; and never inject `\n` escapes into JS through a Python heredoc, which writes a real newline.
2026-09-27 | opus | Skills graph prototype rebuilt (view layer, prototype only; Najah asked Opus after Gemini's pass): prototypes/skills/graph.html. Three hub circles (AI / Software / Craft) with skills spoked to them plus the 27 cross-links; hand-rolled force sim (repulsion, rim-to-rim springs, area anchors, idle drift, cursor lean) on gsap.ticker with deltaRatio; hovered node pinned so it can't escape the cursor; Obsidian highlight (focus + neighbours lit, rest dimmed, red signal flow away from the focus); area rings; growth (hubs seed → skills burst along spokes → cross-links stitch); inspector with chips (chips preview only, click locks); live settings panel (S) saved to localStorage with COPY VALUES; dragging a hub re-anchors its area. Hub copy is prototype-local and moves to shared/content on the port | done, build passes, dev server serves it; Najah to tune
2026-09-27 | opus | Skills graph prototype, Najah's review: hub count and dashed orbit ring removed; hover now turns connected lines solid Brown Red (the signal-flow dashes and their setting are gone); Najah's tuned values are the new defaults (hub r 30, dim 0.1, labels off, rings off, core anchored top right); hub name scales with the hub radius so it stays inside | done
2026-09-27 | opus | Skills content + icons: Najah's icons in public/skills/ wired into shared/content/about.js (NotebookLM and the 'ai' skill stay on abbr); google-stitch removed; color-grading and sound-design added to craft with draft descriptions and links (18 skills, 30 links, validated). Graph prototype: hubs render ai/core/craft.svg (prototype-local HUB_ICON until hubs enter the content contract on the port) with the area name as an always-visible mono label beneath; icons dim/light with the highlight. The live Rev 5 cubes now show icons too (same contract) | done, build passes
2026-09-27 | opus | Skills: 'ai' skill removed (the AI hub covers it; its AI↔Photo Editing bridge moved to google-ai-studio); NotebookLM icon wired (17 skills, 27 links, every skill has an icon). Adobe icons rebuilt as letters only: box subpath removed, letter counters re-cut with fill-rule evenodd (the Ae file repeated the e counter 9×, deduped), viewBox cropped to the letters; verified by headless Edge render. Graph prototype: Connections editor in the settings panel (pick a node or lock one in the graph → set its area, toggle links live; saved to localStorage as S.graph overrides; Copy connections exports about.js-shaped { id: { group, links } }; Reset to content) | done, build passes
2026-09-27 | opus | Skills graph ported to the live About section (view layer, Najah asked Opus): sections/about/skills-graph.js (Najah's tuned constants, no settings UI), built in about.js §2, grown in by §7 (once, at top 60%), sim ticks only while #about-skills is on screen; frame hugs .skills-graph-stage; header right span shows HUBS/SKILLS/LINKS count. Rev 5 cube JS/CSS and the Flip import removed. Najah's 39 connections written into about.js. CONTRACT CHANGE: SkillArea (skillAreas export: hub name, icon, description) in GEMINI.md + about.js. prototypes/skills/ kept as the tuning tool until Najah signs off | done, build passes, headless load shows 3 hubs / 17 skills / 56 lines, no console errors; Najah to check the stop in the dev run
2026-09-27 | opus | Skills inspector pinned to the top of the stage (align-self: start, just under the part header) instead of the bottom, so longer entries grow downward and the head rule stays put; fixed min-height removed; mirrored in the prototype | done, build passes
2026-09-27 | opus | Cleanup before commit: Gemini's prototypes/skills/index.html removed (timeline/keyboard/vectorscope were already gone); prototypes/skills/graph.html kept as the tuning tool at Najah's request. prototypes/liquify-text/ and its reference images are another Opus session's work and were left uncommitted | done
