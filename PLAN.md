STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

## Phase 0: Project docs restructure (done)

- [x] Rewrite `GEMINI.md` as the constitution (stack, ownership, contract, invariants, rules)
- [x] Add `design.md`, `design-tokens.css` (not wired yet), `progress.md`
- [x] Migrate the `LEARNINGS.md` lessons to `LEARNED:` lines in `progress.md`; delete `LEARNINGS.md`
- [x] Rewrite `WAYFINDER.md` against the real file tree
- [x] Najah reviews and approves → commit `docs: restructure agent docs around GEMINI.md constitution`

## Phase 1: Token consolidation and recolour [G]

Goal: every design value comes from `design-tokens.css`. The only intended visual change is Tomato Jam #BB342F → Brown Red #A32D29.
- [x] Wire `design-tokens.css` in through `global.css`. Map or remove the legacy names in `shared/styles/tokens.css` (`--color-tomato-jam`, `--color-carbon-black`, `--color-black`, `--color-white`) so nothing references a missing variable
- [x] Replace the hardcoded hex values in `/shared` and `/sections` with tokens. That includes `rgba(187, 52, 47, …)`, which is the old red. Flag any colour outside the palette (`#FFFFFF`, `#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A`) in progress.md and don't guess a replacement
- [x] Apply the Brown Red recolour. Najah checks the red against the dark and Alabaster surfaces before it's committed
- [x] Replace hardcoded `font-family`, font sizes, easings and radii with tokens where an exact token exists
- [x] Remove the soft drop shadows (`0 4px 20px rgba(0,0,0,.06)`, `0 4px 16px …`, `0 12px 32px …`) and the red glow `0 8px 40px rgba(187,52,47,.25)`. The glass edge on nav/industrial-btn (`--glass-edge`) stays
- [x] Remove the off-token radii (`6px`, `3.5px`, `2.5px`) so those corners go square (`--radius-none`)
- [x] Remove Abril Fatface, Barlow Condensed and Montserrat from the Google Fonts `<link>` (checked 2026-09-26: they appear only in that link)

**Phase 1 leftovers (found 2026-09-26 by Opus; `[~]` = partial):**
- [x] `sections/contact/contact.css` ~L453 still has `box-shadow: 0 4px 20px rgba(0,0,0,.06)` (decided: remove)
- [x] ~30 hardcoded `#141414` / `#E6E8E6` (and `rgba(20,20,20,…)`) in `contact.css`, `industrial-btn.css`, `cursor.css` → tokens / `color-mix`
- [x] Radii `2px`, `4px`, `50px` hardcoded in industrial-btn, contact, stills, view-all-stills, view-all → `--radius-*`
- [x] **Remove the hero title hover reveal completely** (Najah, 2026-09-26). Hovering "NAJAH LUTHFI" currently shows `obsession is going to beat talent every time.png` through a circular mask and turns the cursor into a circle. Remove:
  - `index.html` ~L88–90: the `.hero-mask-container` div and its `.hero-image-hover` img
  - `hero.js`: the `mouseenter`/`mouseleave` block (~L59–80, including the commented-out click handler), the `maskX`/`maskY` vars, the mask-tracking block inside `animate()` (~L102–122), and the `is-hovering`/`is-revealed`/`is-hovering-text` class handling in the ScrollTrigger `onUpdate` (~L143–151)
  - `hero.css`: `@property --mask-radius` / `--mask-edge`, the `.hero-mask-container` and `.hero-image-hover` rules, and the `.is-hovering` / `.is-revealed` states
  - **Keep:** the `.hero-text-hit-area` wrapper and the title `<img>` (the scroll fly-through scales the wrapper at ~L162), the shared `mousemove` listener and `mouseX`/`mouseY` (they drive the cloud parallax), and `is-hovering-text` in `cursor.css`/`cursor.js` (generic cursor state; delete it only if nothing else sets it after this change)
  - Check afterwards: the title still scales on scroll, the clouds still follow the mouse, and the cursor stays normal over the title
- [ ] Off-palette `#ffffff` in `nav.css` and `cursor.css`, plus the others flagged in progress.md: Najah decides per colour

## Phase 2: Structural cleanup [O] (done 2026-09-26)

- [x] Move the detail overlay out of `sections/videos/view-all.js` into `/shared/detail-overlay/` (JS + CSS), keeping the `open-video-detail` contract identical
- [x] Move content into `/shared/content/` (`projects.js`, `stills.js`) using the `Project`/`Still` shapes from GEMINI.md. Sections render from that data instead of hardcoded `index.html` attributes and inline arrays
- [x] Delete `shared/effects/HalftoneText.js`. Check whether `view-all-stills.js` actually needs Three.js; drop it if it's unused (it's used for the `#stills-grid-bg` shader, so it stays)
- [x] Rename the package from `temp-vite` to a real name

## Phase 3: Contact form [O, G for states]

- [x] Najah creates the Formspree form and gives the ID. Store it as `VITE_FORMSPREE_ID` in `.env.local` and in the Netlify env (`.env.local` done 2026-09-28; Netlify env var is Najah's, at deploy)
- [x] Propose success, error, sending and validation states in the existing style → Najah approves → build
- [x] Integrate following the GEMINI.md contract. On success the form swaps in place to the confirmation, with Send Another (radial wipe dropped by Najah 2026-09-28)

## Phase 4: Missing states [G]

Propose first, build after approval, in the same style.
- [ ] 404 page
- [ ] Video failed to load / still failed to load
- [ ] A filter with zero results in both view-all overlays

## Phase 5: Media pipeline [O]

- [ ] R2 bucket + custom domain. Upload the videos and generate posters
- [ ] Wire `videoUrl`/`posterUrl` from `/shared/content/`. Pause and unload videos when they're off-screen

## Phase 6: About section "Final Cut" [G, O for content data] (planned with Najah 2026-09-26; BUILD NEXT, before any other open phase)

**Concept.** The About section is the site's final edit and the last thing on the page. It's a full vertical section after the contact runway, with no horizontal scroll and no photo of Najah. It uses editing-suite language (slate, scenes, an EDL, a bin, letterbox, fade out). One device carries it from start to finish: **a travelling viewfinder frame** (four corner marks + a timecode) that stays fixed to the screen while the content scrolls 1:1 underneath, and resizes to frame each part in turn. The corner marks echo the `.info-marker` corners on the contact links.

**Placement and structure**
- `<section id="about">` goes directly after `#stills-contact-stack` in `index.html`, as a sibling. It must NOT be inside `.horizontal-track` or any transformed parent (LEARNED: fixed/stacking elements inside transformed containers). The nav's existing `#about` link targets it.
- Files: `sections/about/about.js` (exports `initAbout(lenis)`, called from `main.js`) and `sections/about/about.css`. Content data: `shared/content/about.js` (`experience`, `skills`, shapes in GEMINI.md). Prose (intro, origin scenes, tagline) lives in the `index.html` markup like the other sections' copy.
- About never edits contact's files or its ScrollTrigger. The hard cut has to be done entirely from About's side.

**The five parts**
1. **Slate: logo + intro.** Dark (Cod Gray) surface. `resources/Najah Luthfi Logo.svg` large and off-center, as a static SVG (no MP4). Short description beside it in body sans ("Started editing in India, came to the UK to study…", placeholder until Najah writes it). The frame and timecode first appear here.
2. **Origin story as scenes.** 2–3 scenes, each with a mono slate label (`SC 01 — INDIA`, `SC 02 — UK`, …) and the story in the display serif at editorial scale. The scenes sit at different horizontal offsets, not in one even column.
3. **Experience** (EDL styling). 4 rows in mono columns: `ORG · START → END/NOW · ROLE · ↗`. Semantic `<ol>`, rendered from `experience`. Clicking a row opens its description with a split wipe. See **Revision 4**, which replaces the original row spec.
4. **Skills as a knowledge graph.** Related skills connect in an Obsidian-style graph with three areas. It grows in on arrival, and an inspector panel shows what Najah can do with each skill. See **Revision 7**, which replaces Revisions 5 and 6. Live on the site since 2026-09-27.
5. **Last frame: tagline.** "obsession is going to beat talent every time" set as live text in the display serif with single words scaled for meaning ("obsession" huge, "talent" tiny; LEARNED: keep `vertical-align: baseline`). It sits inside cinema letterbox bars (2.39:1). Then `FADE OUT` in mono, and the page ends.

**Transitions (each one has its own curve and duration; none are shared)**
| From → to | Edit | Behaviour | Motion |
|---|---|---|---|
| Contact → 1 | Angled wipe (replaced the hard cut, Najah 2026-09-27) | A fixed copy of the slate is revealed from the bottom by a clip-path whose right end rises faster than its left, so the front rotates as it climbs and lands flat. A thin red splice line rides the front. Handed back to the in-flow slate at the same pixel position once `#about`'s top reaches the top of the viewport. | Scroll-linked, played by the stepper over 1.15 s cubic in-out |
| 1 → 2 | Reframe | The frame lets go of the logo and tightens onto `SC 01`. | Scrubbed, slow ease-in-out |
| Between scenes | Cut on action | Each scene is revealed by a mask wipe from a different direction. The slate number swaps instantly. LEARNED: Libre Baskerville descender padding in masks. | ~0.5 s, sharp ease-out |
| 2 → 3 | Logging | The frame widens around the list. Grey hairline dividers draw in, then each row's cells rise out of masks, staggered by row. The red line is hover-only (Revision 4). | Own curves for lines and text (see Revision 4) |
| 3 → 4 | Into the bin | The frame collapses around the cluster, and the cubes drop in from the centre outwards with a light overshoot (Revision 5). | Fastest move in the section, back/elastic-light |
| 4 → 5 | Letterbox → fade out | The frame's corners become letterbox bars that close in from the top and bottom until a 2.39:1 band holds the tagline. Further scroll closes them fully, then `FADE OUT`. | Scrubbed, heavy ease-in, slowest move in the section |

**The frame**
- A single fixed element owned by About, visible only while `#about` is in view. Its target rect per part is measured with `getBoundingClientRect` and re-measured after `document.fonts.ready` and on every ScrollTrigger refresh (LEARNED: measure after fonts load; update morph targets on layout change).
- Timecode `HH:MM:SS:FF` in mono, driven by the section's scroll progress, so scrolling reads as scrubbing the edit.
- Optional imperfection: a few px of handheld drift toward the pointer, lerp normalised with `gsap.ticker.deltaRatio()`. The content itself stays 1:1 with scroll (camera logic).

**Checklist**
- [x] [O or G] `shared/content/about.js` with placeholder `experience` (4 rows) and `skills` following the GEMINI.md shapes
- [x] Markup + CSS skeleton for the five parts, dark surface, tokens only (any missing token → flag in progress.md)
- [x] Hard cut from the contact runway into part 1
- [x] Travelling frame + timecode, re-measured on refresh
- [x] Part transitions per the table
- [x] EDL hover markers and link rows; skills Flip expansion; icons for colour grading and sound design
- [x] Letterbox ending + `FADE OUT`
- [x] Nav `#about` link lands on the section; cursor state is correct across the section
- [x] Background (Najah, 2026-09-27; the first film-stock pass had grain that was too strong, so only its flicker was kept): `#about-backdrop` holds three soft in-palette lights (Dust Grey key, Brown Red ember, Alabaster fill) plus fine static grain, *behind* the text. Each shot has its own lighting setup (`light` on `shots`), scrubbed with the frame's progress; slow per-light drift; the key leans toward the pointer and the ember away. It enters under the wipe's clip. The `#about-filmstock` exposure flicker stays over the picture
- [ ] Najah tunes the lighting in the dev run: light alphas, grain (0.035), setup positions per shot; check the EDL expand panel's flat Cod Gray against the lit backdrop
- [ ] `npm run build` passes; Najah checks it in the dev run; `WAYFINDER.md` + `progress.md` updated

**Revision 1 (Najah, 2026-09-27):**
- [x] Replace the hard cut with the angled wipe (see the table)
- [x] Stepped scroll: 7 locked stops (slate, 3 scenes, EDL, skills, tagline). One wheel gesture, ↑/↓, PgUp/PgDn or Space moves exactly one stop in a 0.72 s whip with velocity-driven vertical motion blur. The nav About link uses the same stepper
- [x] One padding system: every stop uses nav clearance on top, one `--about-gutter` on the sides and `--space-lg` at the bottom, with one shared `.about-part-header`
- [ ] Najah checks the wipe, the whip feel (trackpad and mouse wheel) and the padding in the dev run

**Revision 2 (Najah, 2026-09-27):**
- [x] The slate enters with the wipe: the frame drifts up and each text box rises out of its own mask, staggered and overlapping (logo, intro lines, specs, header)
- [x] Softer steps: 1.05 s snappy easy-ease (`0.6, 0, 0.2, 1`), motion blur capped at 12px
- [x] Scene chronology back to one part with the original paragraph styling; the stepper centres each paragraph in turn
- [x] ~~Najah checks revision 2 in the dev run~~ → revision 3

**Revision 3 (Najah, 2026-09-27):** exact shot list. The frame hugs the content (28px margin) at every stop:
- [x] 01 slate: frame around the intro text (right column), not the logo
- [x] 02 chronology: three stops, each paragraph at the vertical centre with the frame around it; header stays pinned while the camera moves; paragraphs reveal line by line (SplitText masks, overlapping stagger)
- [x] 03 frame around the EDL table · 04 around the skill tiles · 05 around the tagline
- [x] Fixed: frame label digits were being tweened by GSAP ("SC 2.0056")
- [ ] Najah checks revision 3 in the dev run

**Revision 4 (Najah, 2026-09-27): Experience (part 03).** Everything stays inside the existing Experience rectangle. The viewfinder frame and the stepper stops don't change.

*Copy and columns* (`index.html` ~L381–399, `about.js` §1 and the §4 shot label)
- Header: `[ 03 // EXPERIENCE ]`. Right span: `ENTRIES: 04`, with the count taken from `experience.length`. Frame label: `EXPERIENCE // 04 ENTRIES`.
- Columns: `ORGANIZATION · TIMELINE · ROLE · LINK`. The EVENT/number column is removed, so the grid in `.edl-col-headers` and the rows goes from 5 tracks to 4.

*Row markup* (a button can't contain a link)
- `li.edl-row` is the 4-track grid. Inside it:
  - `button.edl-row-toggle` spans the org, timeline and role cells, with `aria-expanded`, `aria-controls` and `data-cursor="EXPAND"`.
  - `a.edl-row-link` sits in the LINK cell (`↗`, `target="_blank" rel="noopener noreferrer"`, `data-cursor="OPEN"`), only when `link` is set. Otherwise the cell is empty.
- Rows with `description: null` render as plain text: no button, no cursor label, no expand.

*Hover: red trim line, hover only*
- Delete the scroll-triggered red line in `about.js` §6.
- Row hover: the red `.edl-draw-line` trims on from the left (scaleX 0→1, ~0.45 s power2.out).
- Leave: it trims *off to the right* (transform-origin flips to right, scaleX 1→0, ~0.28 s power2.in), like an AE trim path. No fade.
- The `[` `]` markers stay. The `↗` still nudges and turns red on its own hover.

*Entrance on arrival* (replaces the opacity + 6px fade)
- Grey hairline dividers draw in first, then each row's cells rise out of their own masks with an overlapping stagger by row.
- Lines and text each get their own curve and duration. It plays once and stays revealed (LEARNED).

*Expand: the split wipe*
- `.edl-expand` is an absolute panel over `.edl-list` (Cod Gray) and exactly the list's box. Layout never changes, the frame stays put and nothing re-measures.
- Two hairlines start at the clicked row's top and bottom borders:
  - The **top line** travels up to the top of the list, the divider directly under the column headers.
  - The **bottom line** travels down to the last job's bottom line.
  - They land together (~0.75 s, strong in-out such as `expo.inOut`). The top line leads by ~0.05 s.
- The panel is revealed between the lines with `clip-path: inset(...)` on the same timeline, so it covers the other rows as the lines pass them. The first and last rows naturally have no top or bottom travel.
- The row's org, timeline, role and link cells ride up with the top line and become the panel's top row. The link stays clickable.
- The description rises line by line from SplitText masks after the lines land (~0.5 s power4.out, 0.08 stagger). Its size must fit the remaining height at 1280×720: body sans or serif at a moderate size, tokens only.
- A mono `[ ESC ] CLOSE` control sits at the panel's bottom right, with `data-cursor="CLOSE"`.

*Close*
- Clicking the open row's cells, CLOSE or Esc plays the reverse:
  - The description drops out fast (~0.18 s).
  - The lines travel back to the row's slot (~0.45 s power3.in, a different curve from the open) and the clip closes.
  - Focus returns to the row's button.
- Only one row can be open at a time. While one is open, the panel covers the other rows.

*Scroll while open*
- The stepper works as normal: one gesture moves one stop (down = 04 Skills). There's no scroll lock.
- Once the step lands on another stop, the panel snaps shut (`progress(0)`, no animation), so the list is collapsed when you come back.

*Accessibility*
- Focus moves into the panel on open. `aria-expanded` stays in sync. The panel is `role="region"`, labelled by the org.

*Checklist*
- [x] [O] Contract: `description` on Experience (GEMINI.md) + placeholder descriptions in `shared/content/about.js`
- [x] [G] Heading, columns and count (EVENT removed, REEL → LINK, EXPERIENCE)
- [x] [G] Row markup: toggle button + separate link; null-description rows are static
- [x] [G] Red trim line on hover only; scroll-driven red line removed
- [x] [G] Masked-rise entrance (grey dividers → cells)
- [x] [G] Split wipe expand/close, description reveal, Esc/CLOSE, focus handling
- [x] [G] Snap shut after stepping away
- [ ] `npm run build` passes; Najah checks it in the dev run; `progress.md` updated

**Revision 5 (Najah, 2026-09-27): Skills (part 04).** The tiles become **skill cubes**, and the hover glitch gets fixed.

*Why it glitches today* (this is what the build must fix, not the frame)
1. `.skills-cluster` is a wrapping flexbox (`about.css` ~L804), so a widening tile makes tiles jump lines.
2. The hovered tile slides out from under the cursor, so `mouseleave` collapses it, it slides back, and `mouseenter` fires again in a loop.
3. The entrance tween (`about.js` §7, `y` + opacity, `overwrite: 'auto'`) and the Flip hover (§2) both animate `transform` on the same `.skill-tile`, and a running Flip is never killed before the next starts.

*Layout*
- Three rows rendered from `group`: `ai` on top (7), `core` in the centre (5), `craft` at the bottom (5). Each row is its own `display: flex; flex-wrap: nowrap; justify-content: center`.
- The outer rows are offset by half a cube in opposite directions (top left, bottom right), so it reads as a brick pattern, not a flat grid.
- The cluster is centred on the **part** (the 100vh stop), horizontally and vertically, not in the space under the header. For example, position it absolutely at 50%/50% inside `#about-skills`.
- Tight gaps between cubes (spacing tokens only).

*Cube*
- Section-local `--cube: 40px` (30% of the old tile). `height: var(--cube)`, `min-width: var(--cube)`, no set `width` (LEARNED: Flip). At rest it's a perfect square.
- Content is ~16px: `abbr` in mono. When `icon` is set, it's a `span.skill-icon` with `mask: url(icon) center / contain no-repeat` and `background-color: currentColor`, so the icon can tint red.
- Delete `SKILL_ICONS` and the inline SVGs in `about.js`. No hand-drawn SVG: Najah supplies the icons.
- Sharp corners, hairline border, tokens only. Classes are renamed `skill-cube*`.

*Hover: expand outwards, glitch-free*
- The hovered cube grows horizontally to reveal `name` (small body sans).
  - Its row is centred and never wraps, so the cube grows equally to both sides and pushes its neighbours outward on both sides.
  - The cursor stays inside the cube, so the enter/leave loop can't happen.
- Only the cubes of the hovered row go to Flip. The other rows never move.
- Keep a reference to the running Flip. On every enter or leave: `getState` first, then kill the old Flip, then toggle the class, then `Flip.from`.
- Enter ~0.38 s `power3.out`. Leave ~0.3 s `power2.inOut`.
- No CSS `transition` on anything Flip measures (the name's width, margin and padding) (LEARNED). Colour and border transitions are fine.
- The hovered cube's border and content turn Brown Red.

*Entrance* ("into the bin", the fastest move in the section)
- Cubes drop in from the centre outwards: the core row first, from its middle cube, then the ai and craft rows together, staggered by distance from the centre. Light overshoot (`back.out`).
- Animate an inner wrapper (`.skill-cube-inner`) or clip-path, **never** the cube's own transform, so it can't fight Flip. It plays once and stays revealed.

*Frame*
- The skills shot's frame hugs the cluster's rest bounds (the three rows, measured with hover off) plus the standard 28px pad.
- It doesn't follow hover expansion. An expanded row may poke past it (Najah: fine).
- In `about.js` §4, change the target from `.skill-tile` to the cluster wrapper.

*Checklist*
- [x] [O] Contract: Skill gains `group`, `icon` becomes a file path in `/public/skills/`; the real skills list is in `shared/content/about.js` with placeholder abbreviations
- [x] [G] Three centred rows (ai / core / craft) with brick offset, centred on the part
- [x] [G] 40px square cubes; abbr or mask-image icon; `SKILL_ICONS` removed
- [x] [G] Row-scoped Flip hover that kills the previous Flip; no transitions on measured properties
- [x] [G] Centre-out entrance on an inner wrapper
- [x] [G] Frame targets the cluster wrapper
- [ ] [Najah] Icons in `public/skills/` (single colour, transparent background); set each `icon` path
- [ ] `npm run build` passes; Najah checks hover in the dev run (slow and fast sweeps, row ends, hover during the entrance, 1280×720 and 1920×1080); `progress.md` updated

**Revision 6 (Najah, 2026-09-27): Skills (part 04), three prototypes.** *Resolved: Najah saw all three and chose none. The knowledge graph in Revision 7 replaces them.* The cubes missed on four counts:
- too small for a 100vh stop
- they look like a generic tools strip
- the hover is fiddly
- they're off-concept for the editing-suite story

Gemini builds three standalone prototypes. Najah picks one, which is then specced as Revision 7 and replaces the cubes in `#about-skills`. Nothing in the live section changes until then.

*Shared rules for all three*
- **Files.** `prototypes/skills/timeline.html`, `keyboard.html` and `vectorscope.html`, plus an `index.html` that links all three.
  - Each is self-contained: its own `<style>` and `<script type="module">`, and no imports from `sections/`.
  - Each imports `skills` from `/shared/content/about.js`, loads `/shared/styles/global.css` (tokens) and uses the same Google Fonts as the site. Tokens only.
- **Build.** Vite has no config, so `npm run build` bundles only the root `index.html` and the prototypes never ship. View them with `npm run dev` → `/prototypes/skills/`.
- **Context.** Each page is one 100vh Cod Gray stop that copies the real part: the `[ 04 // … ]` header, the viewfinder corner frame hugging the content with a 28px pad, and nav clearance. Add a small mono "REPLAY" control at the bottom left that reruns the entrance.
- **Fix all four complaints.**
  - The content fills the stop: at least 60% of the viewport width at 1280×720, at editorial scale.
  - Names are readable without hunting.
  - Editing-suite language throughout.
- **Hover.** It never moves the hovered element out from under the cursor (the Rev 5 enter/leave loop). No CSS transitions on anything GSAP measures (LEARNED). Each animation gets its own easing and duration.
- **Reduced motion.** Show the final state, with no loops.
- **Extra data.** Anything the prototype needs beyond the contract (years, proficiency) lives in a local mock map inside the prototype, keyed by skill `id`. The `Skill` contract doesn't change until Najah picks one.
- **Cursor.** The custom cursor isn't loaded in the prototypes. Still put `data-cursor` attributes on interactive elements, ready for the real build.

*A. NLE timeline* (`timeline.html`)
- **Tracks.** Three tracks with mono labels on the left: `V2 · AI`, `V1 · CORE`, `A1 · CRAFT`. A1 is styled as an audio track with a waveform.
  - Each skill is a clip that starts at the year it was first used and runs to `NOW`.
  - Overlapping clips stack as sub-lanes inside their track.
  - A year ruler runs along the bottom, with a timecode at the top right.
- **Clip.** A hairline box with the name in body sans, always visible. The group tint sits only on the clip's top edge. Brown Red is reserved for the playhead.
- **Entrance.** Clips ripple-insert left to right, each wiping open from its in-point with clip-path. Then the red playhead sweeps from the start to `NOW`, and each clip lights up as the playhead passes.
- **Hover.**
  - The playhead scrubs to the cursor's x position (lerp normalised with `gsap.ticker.deltaRatio()`). The clips under it light up and the timecode follows.
  - Hovering a clip shows a mono readout: `IN 2019 · OUT NOW · 6Y`.
  - Clips never resize.
- **Mock data:** `{ [id]: { since: year } }`.

*B. Editing keyboard* (`keyboard.html`)
- **Keycaps.** About 88–96px. Set the size locally, and flag it in `progress.md` if it should become a token.
  - Staggered like real key rows: ai on top, core in the middle, craft at the bottom.
  - A group colour strip along each keycap's top edge, like a colour-coded editing keyboard.
  - The abbr is large in mono. Use the icon mask when `icon` is set.
- **Readout.** A mono bar above the board types the full name on hover, character by character (`> PREMIERE PRO_` with a blinking caret), and keeps the last name shown.
- **Press.**
  - On hover or keyboard focus, the inner cap travels down with translateY and an edge/shadow change. The key's own box never moves, so the hit area stays put.
  - The cap face tints Brown Red.
  - On leave it springs back up on a different curve.
- **Entrance.** Keys drop onto the board row by row and land with a mechanical settle: a hard stop plus a 1–2px bounce. Don't reuse Rev 5's `back.out`.

*C. Vectorscope* (`vectorscope.html`)
- **Graticule.** A large circular graticule (about 70vh) in hairline grey, with rings, the six colour-target boxes (R Mg B Cy G Yl) and the skin-tone line.
  - Each of the three groups sits in its own sector.
  - Distance from the centre shows proficiency (0–100).
- **Points.** Each skill is a glowing trace point with a short tail. A small mono label next to each point is always visible.
  - Draw the graticule and labels in SVG.
  - Use Canvas only if CSS or SVG filters can't do the glow or the trace (LEARNED).
- **Entrance.** The graticule draws in first. Then the trace blooms out from the centre: points overshoot slightly along their angle and settle.
- **Hover.**
  - The cursor snaps to the nearest point within a generous radius, so small targets aren't fiddly.
  - A crosshair locks onto that point, the point turns Brown Red and the other points dim slightly.
  - A mono readout shows `LOCK: DAVINCI RESOLVE · 92 IRE`.
- **Mock data:** `{ [id]: { level: 0–100 } }`.

*Checklist*
- [x] [G] `prototypes/skills/index.html` linking all three; `WAYFINDER.md` updated
- [x] [G] A. NLE timeline prototype
- [x] [G] B. Editing keyboard prototype
- [x] [G] C. Vectorscope prototype
- [x] `npm run build` passes and `dist/` contains no prototype files
- [x] [Najah] Compare at 1280×720 and 1920×1080 → none chosen; new direction in Revision 7
- [x] [O] Spec Revision 7

**Revision 7 (Najah, 2026-09-27): Skills (part 04) as a growing knowledge graph.** This works like Obsidian's graph view:
- related skills are connected
- the graph grows in when you arrive
- it clusters into three areas (ai / core / craft)
- hovering or clicking a skill shows what Najah can do with it

Najah's decisions:
- **Prototype first.** Build it as `prototypes/skills/graph.html`, tune it there, then port it.
- **The description sits in a side inspector panel.**
- **The content is Opus's drafts.** Najah will rewrite them.

The Rev 6 shared rules still apply (self-contained file, tokens only, 100vh Cod Gray stop, header, corner frame, REPLAY, `data-cursor`, reduced motion), except the local mock data rule: this one reads real contract fields.

*Data* (contract updated in GEMINI.md). Each `Skill` now has:
- `description`: the capability line shown in the inspector.
- `links`: the ids of related skills, declared once per pair.

Mirror the links into an undirected edge set and ignore unknown ids. The drafts in `shared/content/about.js` give 27 edges and 17 nodes, with no isolated nodes. The cross-area bridges (Ps↔Photo Editing, Illustrator↔Claude Design, NotebookLM↔Social, AI↔Photo Editing, Pr↔Video Editing …) make it read as one connected brain, not three islands.

*File.* `prototypes/skills/graph.html`. Reuse the Rev 6 scaffold from `vectorscope.html`: the stop, the header, the frame, REPLAY, and the gsap + `skills` imports. Add a link to it in `prototypes/skills/index.html`.

*Layout.* Asymmetric, never centred:
- The graph field is about 65% of the width, on the left.
- The inspector is about 28%, on the right.
- The frame hugs both.
- **Area anchors.** Each area is pulled toward its own off-centre anchor: ai upper-left, core centre-right, craft lower-middle.
- **Area labels.** Each area has a faint mono label (`AREA // AI`, …) that drifts with its cluster's centroid.

*Rendering.* DOM + SVG, with no Canvas and no library:
- **Edges.** `<line>`s in one SVG.
- **Nodes.** `<button>`s: a dot plus an always-visible mono label, so there's no hunting.
- **Node size.** Dot radius scales with degree (Obsidian's hubs), and core tools get an extra size step. The draft degrees are fairly flat (2–4), so that step is what makes the hubs read.
- **Per tick.** Write the transform on each node and x1/y1/x2/y2 on each line.

*Physics.* Hand-rolled, about 100 lines, no d3 dependency.
- **Forces:**
  - O(n²) repulsion between nodes.
  - A spring on every edge.
  - A weak pull toward each node's area anchor.
- **Stepping.** Damp velocities and step in `gsap.ticker`, normalised with `deltaRatio()` (LEARNED).
- **Settling.** Alpha cools so the graph settles. After that, a very low idle drift keeps it alive.
- **Cursor field.** Nodes within ~80px lean gently away from the pointer. This is off while a node is hovered, so the target never escapes (the Rev 5 lesson).

*Grows* (the entrance).
- **Order.** Breadth-first from the seed `video-editing`, Najah's core craft.
- **Each child** spawns at its parent's position while the sim is hot. Its edge draws out (stroke-dashoffset or a growing endpoint) as the node springs outward.
- **Stagger.** Waves go by BFS depth, so it reads as branching growth, not a fade-in.
- **Area labels** come in last.
- **Timing** is its own. Reuse nothing from the other entrances.

*Interaction* (Obsidian behaviour).
- **Hover or focus.**
  - The node, its neighbours and its edges go to full strength.
  - The hovered node and its edges turn Brown Red.
  - Everything else dims to ~0.15.
  - The inspector previews the skill.
- **Click.** Locks the selection, so the inspector stays. A click on empty field or Esc unlocks it.
- **Drag.** Pointer-drag a node. The sim reheats and the neighbours follow on their springs. On release the node floats back. Update the cursor state on `pointerup` (LEARNED).
- **Hit area.** Snap to the nearest node within a generous radius. Reuse the nearest-point logic from `vectorscope.html` `updateHover`.
- **Cursor labels.** `data-cursor="INSPECT"` on nodes, and `DRAG` while dragging.

*Inspector panel.* Styled like an NLE clip-metadata inspector.
- **Empty state:** `INSPECT // —`, `17 NODES · 27 LINKS` (counted from the data) and a mono hint.
- **Filled:**
  - The area in mono (`INSPECT // CORE`).
  - The name in the display serif at large scale.
  - The `description` in body sans.
  - `LINKED`, then clickable chips for the neighbours. Clicking a chip selects that node, so you can walk the graph from the panel.
- **Change.** The old text drops out and the new text rises out of masks, on different in and out curves. Keep enough line-height for Libre Baskerville's descenders (LEARNED).
- **Accessibility.** `aria-live="polite"`.

*Reduced motion.* Pre-run about 300 ticks and render the settled layout, with no growth and no drift. Hover and the inspector still work.

*Port notes* (for the later port, not the prototype):
- Pointer drag must not trigger the About stepper.
- There's no wheel zoom, so the wheel stays with the stepper.
- The frame hugs the stage box, not the live node bounds.

*Checklist*
- [x] [O] Contract: `description` + `links` on Skill (GEMINI.md); drafts in `shared/content/about.js`
- [x] [G] First graph prototype (`prototypes/skills/index.html`); Najah wasn't happy with it
- [x] [O] Opus rebuild at `prototypes/skills/graph.html` to Najah's direction:
  - Three big hub circles (AI / Software / Craft) with smaller skill circles spoked to them, plus cross-links.
  - Obsidian hover: the connected graph lights up and the rest darkens.
  - Inspector panel.
  - A live settings panel (saved locally, with COPY VALUES).
- [x] [Najah] Tuned in the prototype (values baked into `skills-graph.js`); connections set with the editor (17 skills, 39 links)
- [x] [O] Ported into `#about-skills`:
  - `sections/about/skills-graph.js`, built in about.js §2, grown in by §7, sim active only while the part is on screen.
  - Rev 5 cube JS, CSS and the Flip import removed.
  - CONTRACT: `skillAreas` (hub name, icon, description) added to `shared/content/about.js`.
  - `npm run build` passes; loads with no console errors.
- [ ] [Najah] Check it on the live About section (growth on arrival, hover, drag, inspector; 1280×720 and 1920×1080); rewrite the draft descriptions
- [x] Gemini's prototype files removed; `prototypes/skills/graph.html` stays as the tuning tool (Najah)

**Content Najah supplies** (placeholders until then): intro line, origin story split into 2–3 scenes, 4 roles (org, role, years, Instagram link where there is one), the final skills list.

## Phase 6b: Scroll rail "The Timeline" [O] (Najah asked 2026-09-27; prototype first)

**Concept.** The native scrollbar is replaced by a vertical NLE timeline on the right edge, always visible. Track V1 shows the five main sections (Home, Works, Stills, Contact, About) as clips, with About's parts (Scenes, Experience, Skills, Tagline; About itself is the slate) as ticks inside its clip. Track V2 shows the two View All overlays as clips layered beside their parent. The red playhead hops onto V2 while an overlay is open, and leaves a tick on V1 where you were. The rail flips its ink on the Alabaster runway and contact. It opens as the pointer comes within reach of the right edge: a scrim fades in and the labels rise out of masks, staggered outward from the pointer. Simplified after Najah's first look (2026-09-27): no timecode, readout, preview text or index numbers; every clip is the same length and the About ticks are evenly spaced. Second pass: the labels are one evenly spaced list centred against the rail, not tied to clip positions, the active label turns accent red with no size change, subs are one type step smaller, and the rail has equal space above and below. Hover shows a magnetic scrub preview. Click to jump, drag to scrub, keyboard buttons, reduced motion supported.

- [x] Prototype: `prototypes/scroll-rail/` (`scroll-rail.js` + `.css` written as the real module, `index.html` mock page with the real scroll shapes and a tuning panel on `S`)
- [ ] Najah checks the prototype in the dev run and tunes it (proximity, magnet, gaps, idle dim) → COPY VALUES into `RAIL_DEFAULTS`
- [x] Contract first (GEMINI.md): `scrollMarks` `{ owner, marks: [{ id, y }] }` after each ScrollTrigger refresh (hero: home/works; contact: stills/runway/contact; about: about + about-slate…about-tagline from `stops`); `viewAllStateChange` gains `id`; new `open-view-all` `{ id }` handled by both view-all overlays
- [x] Port to `/shared/scroll-rail/`, init from `main.js`, CSS `<link>` in `index.html`, hide the native scrollbar in `global.css`. The light switch uses contact's measured `runway` mark instead of a tuned fraction
- [x] Opus review (contract change: additive only; nav ignores `id`); `npm run build`; headless load has no console errors and the rail gets all marks
- [ ] Najah checks the live rail in the dev run: surface flip on the runway, ALL WORKS / ALL STILLS from anywhere, jumps into About's stops, drag through the pins

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [ ] Netlify site linked to GitHub `main`; env vars set
- [ ] Opus pre-release review: performance (WebGL, video), console errors, broken links, meta and OG tags
- [ ] Deploy

## UI deviations

Places where the built site conflicts with the rules. Each one needs a decision from Najah.

1. **Nav:** the old rule described a nav that morphs into a floating pill as you scroll. The built nav is a fixed full-width frosted bar (a deliberate pivot on 2026-09-19). GEMINI.md now matches what's built.
2. **Accent red:** the site renders #BB342F, but the chosen palette is #A32D29. Fixed in Phase 1.
3. **Off-palette colours:** `#FFFFFF`, `#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A` appear in the CSS. Phase 1 flags each one.
4. **Soft drop shadows:** `0 4px 20px rgba(0,0,0,.06)`, `0 4px 16px …`, `0 12px 32px …` and a red glow `0 8px 40px rgba(187,52,47,.25)`. **Decided 2026-09-26: remove** (Phase 1).
5. **Radii:** `6px`, `3.5px` and `2.5px` don't match any token. **Decided 2026-09-26: remove** (square corners, Phase 1).

## Open questions

- About section copy: intro, origin scenes, the 4 roles and the skills list (Najah). Structure is settled in Phase 6.
- Formspree account and form ID.
- R2 custom domain name (e.g. `media.najahluthfi.com`).
- ~~CLAUDE.md import case~~: resolved 2026-09-26, CLAUDE.md now imports `@GEMINI.md`.
