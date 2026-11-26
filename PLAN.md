STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 5 (media pipeline), 6 (About "Final Cut"), 6b (scroll rail), 7 (real content), 9 (Impeccable; its deferred items moved to Later), 10 (performance; numbers in `progress.md`, full step text in `PLAN.md` at commit `90cc3b1`) and 11 (final check findings, from the 2026-11-14 audit at commit `c947500`; its untested gaps moved to Phase 8) are done and removed, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `c253c97`. Phase numbers are kept because code comments and `progress.md` refer to them.

**Next session (start here)** (2026-11-26): Phase 8's pre-release review (Najah will start it).

## Phase 8: Launch [O]

- [ ] Opus pre-release review: performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links (meta description, Open Graph tags and sitemap were added in 11.3; robots.txt is Cloudflare's managed file)
- [ ] Safari and Firefox: walk the live site in both (never tested; the 2026-11-14 audit covered Chrome only)
- [ ] Not yet read by any check: each section's CSS line by line, the media scripts (`scripts/`) and the prototypes. Low priority; the review decides whether it's worth it
- [ ] Najah: watch the logo intro on the live site (it plays on every reload): the hold, the band opening onto the hero, and the step from the intro's black into the page
- [ ] Najah: read the privacy page (`/privacy`, linked from the © line at the very end) and confirm its facts
- [ ] Najah: put `najahluthfi.com` in Instagram and LinkedIn bios (Search Console is set up)

## Later [G, O]

Decided for after v1 (or parked until Najah picks them up). Not blocking launch.

- [ ] **Hero tab order** (FLAG in progress.md): the first Tab shows the ring on the chevron, not the nav or glass buttons. Parked by Najah 2026-11-21: the audience is unlikely to navigate by keyboard. Start with a focusin console log
- [ ] **Site-wide pause control** for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second
- [ ] **Contact contrast** in the window light's shade (deferred by Najah)
- [ ] **Sound design** [G]: subtle, muted mechanical clicks when clicking into or typing in the Mad Libs spans, and a low-frequency hum during the radial wipe. Needs a mute control and must stay silent until the visitor interacts (browsers block autoplaying audio); could share the pause control's switch
- [ ] **About in one canvas** (was 10.8d; skipped for v1 by Najah 2026-11-24: the 10.13 trace shows About unchanged in the full look, and lite already fixes it): draw the lights, dust and grain in one canvas through the 10.3 helper instead of ~8 stacked layers. Large rewrite

## Post-v1: Mobile [G, O]

Mobile layout is out of scope for v1 (GEMINI.md). Items parked here for that phase:
- [ ] Port 11.1's Contact reveal fix to `mobile-version` (fixed on `main` only, Najah 2026-11-18): `contact.js` now runs `onScrollUpdate()` (reveals, underlines, curve trim) from the track tween's `onUpdate`, not the ScrollTrigger's, so an instant jump reveals once the scrubbed track arrives. On mobile `#contact` sits in the page's flow after the runway, outside the track, so the track's `onUpdate` no longer covers the form's reveal there: keep a scroll-driven check for `#contact` (or reveal it on its own trigger) when merging. Test: `?layout=mobile` with reduced motion, tap Contact, the form's sentence shows without scrolling
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
