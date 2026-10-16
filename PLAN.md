STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 2 (structural cleanup), 3 (contact form) and 6b (scroll rail) are done and removed. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 1: Token consolidation and recolour [G]

- [x] Tokens consolidated into `design-tokens.css`; Brown Red recolour live
- [ ] Off-palette `#ffffff` in `nav.css` and `cursor.css`, plus the others flagged in progress.md (`#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A`): Najah decides per colour
- [ ] Token gaps from the Videos + Stills polish: the 24px detail info gap, the 0.8rem carousel placeholder size, the `cubic-bezier(0.65, 0, 0.35, 1)` redraw curve on the close X and viewer arrows: Najah decides

## Phase 4: Missing states [G]

Propose first, build after approval, in the same style.
- [x] Video failed to load (SIGNAL LOST) and empty filter results (2026-10-06)
- [ ] 404 page
- [ ] Still failed to load

## Phase 5: Media pipeline [O]

- [x] Encode pipeline, posters and media wiring (`scripts/media.mjs`, `shared/media/`)
- [ ] Najah: check hover + detail in the dev run (SU Leaf)
- [ ] Najah: R2 bucket (`najah-luthfi-media`) + custom domain on Cloudflare DNS, `npx wrangler login`, `npm run media:upload -- su-leaf`, then `VITE_MEDIA_BASE_URL=https://<domain>` in Netlify env vars
- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 6: About section "Final Cut" [G, O for content data]

- [x] Built: slate, origin scenes, EDL experience with split-wipe expand (Revision 4), skills graph (Revision 7), sign-off (tagline, contact links row, full-width name, legal), travelling viewfinder frame, angled wipe in, stepped scroll (Revisions 1–3), lit backdrop. The full spec and revision notes that code comments cite are in `PLAN.md` at commit `9418376`
- [ ] Najah checks in the dev run: the wipe, the step feel (trackpad and mouse wheel), padding and per-stop framing, the EDL expand
- [ ] Najah tunes the lighting: light alphas, grain (0.035), setup positions per shot; the EDL panel's flat Cod Gray against the lit backdrop
- [x] Content from Najah: slate copy, three origin scenes, 7 experience rows (2026-10-13)
- [ ] Najah confirms each experience row's `works` (guessed from project descriptions) and replaces the stand-in hover `photo`s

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
- [x] Critique (2026-09-28) and the reduced-motion fix (`d74bb66`); re-critiqued 2026-10-15 (17/32)
- [ ] Audit
- [ ] Fix the remaining issues raised
- [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second

**Videos + Stills**
- [x] Critique, audit and all fixes done (2026-10-04 → 10-08; reports in `.impeccable/`)

**Contact** (`sections/contact`)
- [x] Window light, shadows and paper grain on the runway and form (2026-10-09; tuned in `/prototypes/contact-light/`)
- [x] Critique (2026-10-09), audit and the P1–P3 fixes (2026-10-11)
- [ ] Contrast in the window light's shade (deferred by Najah)

**About** (`sections/about`)
- [x] Critique (2026-10-15, 23/36; report in `.impeccable/`)
- [ ] Audit
- [ ] Fix the issues raised
  - [x] P1s: keyboard/focus and reduced motion, plus REC as About's pause control (2026-10-16)
  - [x] Graph screen-reader announcements, label contrast, per-frame work, minors (2026-10-16; graph look kept as is, Najah)
  - [ ] Later (Najah): the tagline / ending's words; works for the CU Societies row

## Open questions

- R2 custom domain name (e.g. `media.najahluthfi.com`).
