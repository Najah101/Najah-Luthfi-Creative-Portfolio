STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 2 (structural cleanup), 3 (contact form) and 6b (scroll rail) are done and removed. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 1: Token consolidation and recolour [G]

- [x] Tokens consolidated into `design-tokens.css`; Brown Red recolour live
- [x] Off-palette colours (2026-10-21): nav and cursor white → Alabaster (Najah); pitch black and the nav gradient on tokens; `#FFDE00`, `#F4F5F4`, `#1A1A1A` already gone. Left as is: Contact's mask `#000` (mask only), the scroll rail's `@property` initial values (must be literal; match tokens), WebGL shader colours, the 4% white glass tint
- [ ] Token gaps from the Videos + Stills polish: the 24px detail info gap, the 0.8rem carousel placeholder size, the `cubic-bezier(0.65, 0, 0.35, 1)` redraw curve on the close X and viewer arrows: Najah decides

## Phase 4: Missing states [G]

Propose first, build after approval, in the same style.
- [x] Video failed to load (SIGNAL LOST) and empty filter results (2026-10-06)
- [x] 404 page: MEDIA OFFLINE full screen, link home (2026-10-21)
- [x] Still failed to load, and the video failure restyled: MEDIA OFFLINE, shared by both (2026-10-21)

## Phase 5: Media pipeline [O]

- [x] Encode pipeline, posters and media wiring (`scripts/media.mjs`, `shared/media/`)
- [x] R2 bucket `najah-luthfi-media` live; 72 files uploaded, served from r2.dev for now (2026-10-03)
- [ ] Najah: custom domain for the bucket on Cloudflare DNS, then `VITE_MEDIA_BASE_URL=https://<domain>` in Netlify env vars (see Open questions)
- [ ] Upload About's liquid logo (`liquid-logo-intro.mp4`, `liquid-logo.mp4`): never published, runs from local `media/` in dev only
- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 6: About section "Final Cut" [G, O for content data]

- [x] Built: slate, origin scenes, EDL experience with split-wipe expand (Revision 4), skills graph (Revision 7), sign-off (tagline, contact links row, full-width name, legal), travelling viewfinder frame, angled wipe in, stepped scroll (Revisions 1–3), lit backdrop. The full spec and revision notes that code comments cite are in `PLAN.md` at commit `9418376`
- [ ] Najah checks in the dev run: the wipe, the step feel (trackpad and mouse wheel), padding and per-stop framing, the EDL expand
- [ ] Najah tunes the lighting: light alphas, grain (0.035), setup positions per shot; the EDL panel's flat Cod Gray against the lit backdrop
- [x] Content from Najah: slate copy, three origin scenes, 7 experience rows (2026-10-13)
- [ ] Najah confirms each experience row's `works` (guessed from project descriptions) and replaces the stand-in hover `photo`s
- [ ] Najah checks the liquid logo intro's feel and the slate photo tilt, then publish (Phase 5)

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [ ] Netlify site linked to GitHub `main` (`netlify.toml` in the repo; `main` pushed for it 2026-10-03); confirm `VITE_FORMSPREE_ID` and `VITE_MEDIA_BASE_URL` are set
- [ ] Opus pre-release review: performance (WebGL, video), console errors, broken links, meta and OG tags
- [ ] Deploy

## Phase 9: Impeccable [G, O]

Najah runs `/impeccable critique <target>` and `/impeccable audit <target>` on each section, then the issues they raise are fixed. Rules:
- `GEMINI.md` and `design.md` outrank Impeccable. Drop any finding that conflicts with them, and ignore mobile/responsive findings (post-v1).
- Fixes follow the usual gate: `npm run build` passes, Najah checks the dev run, one commit per section.

**Hero** (`sections/hero`)
- [x] Critique (2026-09-28) and the reduced-motion fix (`d74bb66`); re-critiqued 2026-10-15 (17/32)
- [x] Critique fixes (2026-10-16 → 10-17): sharper WebP cloud layers, black curtain until decoded, faded controls stay out of clicks and Tab, role line + Creative Portfolio tag with haze, perf (background and parallax rest), role easing curves, `h1` + keyboard chevron + focus rings, Works arrives with the camera (`heroFlight`)
- [x] Audit (2026-10-17, 12/20; report in `.impeccable/audit/`)
- [x] Audit fixes (2026-10-17 → 10-20): `will-change` trim, bottom gradient removed, dead code, nav focus ring, title lockup re-exported at 3000px and served as WebP, darker hero buttons (40%) and a haze behind the chevron. Contrast of the serif lines and button labels accepted as is (Najah)
- [x] Re-audit (2026-10-20, 13/20) and its fixes: the whole hero scales with the title on short or narrow windows, the curtain waits for the serif font, title fetched at high priority, no button hop under reduced motion, spacing tokens and stale comments. Chevron bounce left for the pause control (Najah)
- [ ] Tab order (FLAG in progress.md): the first Tab shows the ring on the chevron, not the nav or glass buttons. Najah runs a focusin console log
- [ ] Logo intro replaces the plain fade from black (waits on Najah's logo animation). Do the loading fix with it: preload the sky and main cloud, lift once the layers that fill the frame have decoded (audit P2)
- [ ] Najah: keep or rethink the centred title layout (critique item; current lean is keep)
- [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second

**Videos + Stills**
- [x] Critique, audit and all fixes done (2026-10-04 → 10-08; reports in `.impeccable/`)

**Contact** (`sections/contact`)
- [x] Window light, shadows and paper grain on the runway and form (2026-10-09; tuned in `/prototypes/contact-light/`)
- [x] Critique (2026-10-09), audit and the P1–P3 fixes (2026-10-11)
- [ ] Contrast in the window light's shade (deferred by Najah)

**About** (`sections/about`)
- [x] Critique (2026-10-15, 23/36; report in `.impeccable/`)
- [x] Critique fixes: keyboard/focus, reduced motion, REC as About's pause control; graph announcements, label contrast, per-frame work, minors (2026-10-16; graph look kept as is, Najah)
- [x] Audit (2026-10-16) and its P1–P3 fixes: REC reachable by Tab, headings, focus return, reduced-motion expand, token cleanups; legal line raised to 9px
- [ ] Left from the audit: split `about.js` (when no other session is editing About); profile the step motion blur on a mid-range laptop
- [ ] Later (Najah): the tagline / ending's words; works for the CU Societies row

## Open questions

- R2 custom domain name (e.g. `media.najahluthfi.com`).
- Tokens flagged in progress.md and not yet decided: 25px hero title lines, the EDL description and hover photo sizes, an ease-out-cubic curve (`.edl-work-caption::before`).
