STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states) and 6b (scroll rail) are done and removed, as are finished tasks no longer needed for context. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 5: Media pipeline [O]

- [x] R2 bucket `najah-luthfi-media` live; 72 files uploaded, served from r2.dev for now (2026-10-03)
- [x] `media.najahluthfi.com` serves the bucket, now in the works Cloudflare account (all 74 files re-uploaded there); `VITE_MEDIA_BASE_URL` set as a build variable (2026-10-22)
- [ ] Najah: delete the old `najah-luthfi-media` bucket in the najahluthfi101 account
- [x] Upload About's liquid logo (`liquid-logo-intro.mp4`, `liquid-logo.mp4`) (2026-10-22)
- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 6: About section "Final Cut" [G, O for content data]

- [x] Built: slate, origin scenes, EDL experience with split-wipe expand (Revision 4), skills graph (Revision 7), sign-off (tagline, contact links row, full-width name, legal), travelling viewfinder frame, angled wipe in, stepped scroll (Revisions 1–3), lit backdrop. The full spec and revision notes that code comments cite are in `PLAN.md` at commit `9418376`
- [ ] Najah checks in the dev run: the wipe, the step feel (trackpad and mouse wheel), padding and per-stop framing, the EDL expand
- [ ] Najah tunes the lighting: light alphas, grain (0.035), setup positions per shot; the EDL panel's flat Cod Gray against the lit backdrop
- [ ] Najah confirms each experience row's `works` (guessed from project descriptions) and replaces the stand-in hover `photo`s
- [ ] Najah checks the liquid logo intro's feel and the slate photo tilt, then publish (Phase 5)

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [ ] Cloudflare Worker linked to GitHub `main` (`wrangler.jsonc` in the repo; moved from Netlify 2026-10-22); `VITE_FORMSPREE_ID` and `VITE_MEDIA_BASE_URL` set as build variables; `najahluthfi.com` attached as its custom domain; old Netlify site deleted
- [ ] Opus pre-release review: performance (WebGL, video), console errors, broken links, meta and OG tags
- [ ] Deploy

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

**About** (`sections/about`)
- [ ] Left from the audit: split `about.js` (when no other session is editing About); profile the step motion blur on a mid-range laptop
- [ ] Later (Najah): the tagline / ending's words; works for the CU Societies row
