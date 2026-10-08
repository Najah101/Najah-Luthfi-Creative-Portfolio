STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished phases (0 docs restructure, 2 structural cleanup, 3 contact form, 6b scroll rail) and finished checklist items were removed on 2026-09-28; they're in git history and `progress.md`. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 1: Token consolidation and recolour [G] (one item left)

- [ ] Off-palette `#ffffff` in `nav.css` and `cursor.css`, plus the others flagged in progress.md (`#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A`): Najah decides per colour

## Phase 4: Missing states [G]

Propose first, build after approval, in the same style.
- [ ] 404 page
- [x] Video failed to load: SIGNAL LOST tag on the detail frame (2026-10-06)
- [ ] Still failed to load
- [x] A filter with zero results in both view-all overlays: centred empty note (2026-10-06)

## Phase 5: Media pipeline [O]

- [x] Encode pipeline + posters: `npm run media:encode -- <id> "works/<master>.mp4" [--from s] [--poster img]`, `media:poster`, `media:upload` (`scripts/media.mjs`)
- [x] Wire `videoUrl`/`previewUrl`/`posterUrl` from `/shared/content/`: hover plays the loop, primed only on screen, unloaded off-screen; detail plays the full cut with Year/Role/Software/description from data
- [ ] Najah: check hover + detail in the dev run (SU Leaf)
- [ ] Najah: R2 bucket (`najah-luthfi-media`) + custom domain on Cloudflare DNS, `npx wrangler login`, `npm run media:upload -- su-leaf`, then `VITE_MEDIA_BASE_URL=https://<domain>` in Netlify env vars
- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill (`.claude/skills/add-video/`): paste a path + details per video; say "publish" to upload pending files and push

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
4. **Skills as a knowledge graph.** Related skills connect in an Obsidian-style graph with three areas. It grows in on arrival, and an inspector panel shows what Najah can do with each skill. Done (`sections/about/skills-graph.js`; `prototypes/skills/graph.html` is the tuning tool).
5. **Last frame: tagline.** "obsession is going to beat talent every time" set as live text in the display serif with single words scaled for meaning ("obsession" huge, "talent" tiny; LEARNED: keep `vertical-align: baseline`). It sits inside cinema letterbox bars (2.39:1). Then `FADE OUT` in mono, and the page ends.

**Transitions (each one has its own curve and duration; none are shared)**
| From → to | Edit | Behaviour | Motion |
|---|---|---|---|
| Contact → 1 | Angled wipe (replaced the hard cut, Najah 2026-09-27) | A fixed copy of the slate is revealed from the bottom by a clip-path whose right end rises faster than its left, so the front rotates as it climbs and lands flat. A thin red splice line rides the front. Handed back to the in-flow slate at the same pixel position once `#about`'s top reaches the top of the viewport. | Scroll-linked, played by the stepper over 1.15 s cubic in-out |
| 1 → 2 | Reframe | The frame lets go of the logo and tightens onto `SC 01`. | Scrubbed, slow ease-in-out |
| Between scenes | Cut on action | Each scene is revealed by a mask wipe from a different direction. The slate number swaps instantly. LEARNED: Libre Baskerville descender padding in masks. | ~0.5 s, sharp ease-out |
| 2 → 3 | Logging | The frame widens around the list. Grey hairline dividers draw in, then each row's cells rise out of masks, staggered by row. The red line is hover-only (Revision 4). | Own curves for lines and text (see Revision 4) |
| 3 → 4 | Into the bin | The frame collapses around the graph, and the skills graph grows in from its seed. | Fastest move in the section |
| 4 → 5 | Letterbox → fade out | The frame's corners become letterbox bars that close in from the top and bottom until a 2.39:1 band holds the tagline. Further scroll closes them fully, then `FADE OUT`. | Scrubbed, heavy ease-in, slowest move in the section |

**The frame**
- A single fixed element owned by About, visible only while `#about` is in view. Its target rect per part is measured with `getBoundingClientRect` and re-measured after `document.fonts.ready` and on every ScrollTrigger refresh (LEARNED: measure after fonts load; update morph targets on layout change).
- Timecode `HH:MM:SS:FF` in mono, driven by the section's scroll progress, so scrolling reads as scrubbing the edit.
- Optional imperfection: a few px of handheld drift toward the pointer, lerp normalised with `gsap.ticker.deltaRatio()`. The content itself stays 1:1 with scroll (camera logic).

**Background.** `#about-backdrop` holds three soft in-palette lights (Dust Grey key, Brown Red ember, Alabaster fill) plus fine static grain, *behind* the text. Each shot has its own lighting setup (`light` on `shots`), scrubbed with the frame's progress; the key leans toward the pointer and the ember away. The `#about-filmstock` exposure flicker stays over the picture.

**Checklist**
- [ ] Najah tunes the lighting in the dev run: light alphas, grain (0.035), setup positions per shot; check the EDL expand panel's flat Cod Gray against the lit backdrop
- [ ] `npm run build` passes; Najah checks it in the dev run; `WAYFINDER.md` + `progress.md` updated

**Revisions 1–3 (Najah, 2026-09-27), built.** Stepped scroll with 7 locked stops (slate, 3 scenes, EDL, skills, tagline): one gesture moves one stop in a 1.05 s easy-ease (`0.6, 0, 0.2, 1`) with motion blur capped at 12px; the nav About link uses the same stepper. One padding system across stops. The slate enters with the wipe. The frame hugs the content (28px margin) at every stop.
- [ ] Najah checks the wipe, the step feel (trackpad and mouse wheel), the padding and the per-stop framing in the dev run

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

*Checklist* (all built)
- [ ] `npm run build` passes; Najah checks it in the dev run; `progress.md` updated

**Content Najah supplies** (placeholders until then): intro line, origin story split into 2–3 scenes, 4 roles (org, role, years, Instagram link where there is one).

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [ ] Netlify site linked to GitHub `main`; env vars set
- [ ] Opus pre-release review: performance (WebGL, video), console errors, broken links, meta and OG tags
- [ ] Deploy

## Phase 9: Impeccable [G, O]

Najah runs `/impeccable critique <target>` and `/impeccable audit <target>` on each section, then the issues they raise are fixed. Rules:
- `GEMINI.md` and `design.md` outrank Impeccable. Drop any finding that conflicts with them, and ignore mobile/responsive findings (post-v1).
- Fixes follow the usual gate: `npm run build` passes, Najah checks the dev run, one commit per section.

**Hero** (`sections/hero`)
- [x] Critique (2026-09-28: 20/36, 4× P1; `.impeccable/critique/`)
- [ ] Audit
- [ ] Fix the issues raised
  - [x] Reduced motion: no parallax or zoom, crossfade over a one-screen pin, instant jump to Works (`d74bb66`, checked by Najah)
  - [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF)

**Videos + Stills** (`sections/videos`, `sections/stills`, reviewed together with their shared parts)
- [x] Critique (2026-10-04; `.impeccable/critique/`)
- [x] Fix the critique issues (2026-10-06, fdb0857 → 84311c0)
- [x] Audit (2026-10-06: 11/16 Good, responsive not scored; `.impeccable/audit/2026-10-06__videos-stills.md`)
- [x] Fix the audit issues (Najah picks each; P1 first; 2026-10-08, 8459a40 → 40d1e27; the drag-hint contrast stays, Najah's choice)
  - [x] P1 Keyboard: All Works tiles, stills row and All Stills tiles reachable and openable (roving focus, pan follows focus)
  - [x] P1 Overlay focus: All Works, All Stills and the video detail move focus in, keep the page behind `inert`, return focus on close; dialog roles. The still viewer is the model
  - [x] P1 Reduced motion: carousel slide and entrance, both View Alls (open, filter, close), stills row auto-scroll
  - [x] P2 `aria-pressed` on pills; sort and aspect toggles announce their state
  - [x] P2 Carousel ←/→ ignored while a View All is open
  - [x] P2 Shared wrapping-canvas helper for both View All pans; shared `findTile` for both viewers
  - [x] P3 Polish: off-palette literals, easing tokens, raw spacing, stale comments, stills-row glow read

**Contact** (`sections/contact`)
- [ ] Critique
- [ ] Audit
- [ ] Fix the issues raised

**About** (`sections/about`)
- [ ] Critique
- [ ] Audit
- [ ] Fix the issues raised

## Open questions

- About section copy: intro, origin scenes and the 4 roles (Najah). Structure is settled in Phase 6.
- R2 custom domain name (e.g. `media.najahluthfi.com`).
- The last UI deviation, the off-palette colours, is the Phase 1 item above. The rest (nav, accent red, shadows, radii) are resolved.
