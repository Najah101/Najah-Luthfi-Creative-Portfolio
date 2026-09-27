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

- [ ] Najah creates the Formspree form and gives the ID. Store it as `VITE_FORMSPREE_ID` in `.env.local` and in the Netlify env
- [ ] Propose success, error, sending and validation states in the existing style → Najah approves → build
- [ ] Integrate following the GEMINI.md contract. The radial wipe plays only on success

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
3. **Experience as an EDL** (edit decision list). 4 rows in mono columns: `001 · ORG · START → END/NOW · ROLE · ↗`. Semantic markup (a table or `<ol>`), rendered from `experience`. Rows with a `link` (Instagram) are `<a target="_blank" rel="noopener noreferrer">` with `data-cursor="OPEN"` and the ↗ marker. Rows without one have no arrow and no cursor label. Every row gets the same hover: red in/out bracket markers run along the row.
4. **Skills cluster.** Square, sharp-cornered tiles in a loose, uneven cluster (not a symmetric grid). A tile shows `abbr` in mono (`Ae`, `Ps`, `Pr`…) or, for colour grading and sound design, a line-glyph icon (vectorscope circle, waveform) drawn inline as SVG in `currentColor`. No Adobe brand colours. On hover a tile expands horizontally to reveal `name` and **pushes its neighbours aside**, animated with GSAP Flip across the cluster (LEARNED: don't set a width on Flip items).
5. **Last frame: tagline.** "obsession is going to beat talent every time" set as live text in the display serif with single words scaled for meaning ("obsession" huge, "talent" tiny; LEARNED: keep `vertical-align: baseline`). It sits inside cinema letterbox bars (2.39:1). Then `FADE OUT` in mono, and the page ends.

**Transitions (each one has its own curve and duration; none are shared)**
| From → to | Edit | Behaviour | Motion |
|---|---|---|---|
| Contact → 1 | Angled wipe (replaced the hard cut, Najah 2026-09-27) | A fixed copy of the slate is revealed from the bottom by a clip-path whose right end rises faster than its left, so the front rotates as it climbs and lands flat. A thin red splice line rides the front. Handed back to the in-flow slate at the same pixel position once `#about`'s top reaches the top of the viewport. | Scroll-linked, played by the stepper over 1.15 s cubic in-out |
| 1 → 2 | Reframe | The frame lets go of the logo and tightens onto `SC 01`. | Scrubbed, slow ease-in-out |
| Between scenes | Cut on action | Each scene is revealed by a mask wipe from a different direction. The slate number swaps instantly. LEARNED: Libre Baskerville descender padding in masks. | ~0.5 s, sharp ease-out |
| 2 → 3 | Logging | The frame widens around the EDL. Each row draws a red line left to right (the scaleX technique from LEARNED, not `pathLength`), then its text fills in. Stagger by on-screen position. | Line ~0.6 s linear, text ~0.3 s |
| 3 → 4 | Into the bin | The frame collapses around the cluster, and the tiles drop in with a light overshoot. | Fastest move in the section, back/elastic-light |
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

**Content Najah supplies** (placeholders until then): intro line, origin story split into 2–3 scenes, 4 roles (org, role, years, Instagram link where there is one), the final skills list.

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
