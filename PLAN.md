STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 5 (media pipeline), 6 (About "Final Cut"), 6b (scroll rail) and 7 (real content) are done and removed, and so are Phase 11's 11.1–11.3, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `c253c97`. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 10: Performance improvement [O]

Goal (Najah, 2026-10-30): the site runs smoothly on a low-end laptop (integrated graphics, 4–8 GB RAM), not just on Najah's Lenovo Legion. Effects may be rebuilt with different logic as long as the look holds. Detail and numbers for every step are in `progress.md`.

**Rules for this phase**
- One step = one or more `perf(<scope>): …` commits. Run `npm run build` after moving code. Log each step in `progress.md` with before/after numbers; update `WAYFINDER.md` for new or moved files.
- **No visible change without Najah's OK.** A look check keeps the old path behind a switch until Najah has compared both in `npm run dev`, explained in plain words.
- A new shared module or event is a contract change: `GEMINI.md` first, flagged in the commit and `progress.md`.
- Before blaming a change for a slower frame, restart `npm run dev` and hard-reload (2026-10-22 LEARNED).

**Next session (start here)** (2026-11-24): Phase 10 code work is done, 10.7g included; only its timing run is left, when Najah says. Then Phase 8's pre-release review (Najah will start it).

**Najah's to-dos**
- [ ] Tell Opus when the laptop is ready for the 10.7g timing run (setup below)
- [ ] Watch the logo intro on the live site (or `?intro` to replay it): the hold, the band opening onto the hero, and the step from the intro's black into the page
- [x] Decide 10.8d: skipped for v1 (Najah, 2026-11-24)
- [x] Open All Works in `npm run dev` and check it looks the same after 10.14 (Najah: fine, 2026-11-24)
- Before any perf run: plug in, energy saver off, other apps closed, and leave the laptop alone (~20 min). Using it or power saving nearly doubled the slow numbers on 2026-11-21
- Know: this laptop's Chrome may draw on the Intel chip, so you may see the lite look; `?perf=full` forces the full look (remembered), `?perf=auto` undoes it. `?perf=lite` previews lite.

**Steps**

Done (detail in `progress.md`; full step text in `PLAN.md` at commit `5abcb60`): 10.1 baseline measurement (`npm run perf:trace`, `scripts/perf-trace.mjs`: headful Chrome, 1920×1080, CPU 1× and 6×, fixed scroll path, per-section frame-time table; Lighthouse desktop and 6× runs; numbers in progress.md "Perf baseline"), 10.2 idle loops rest, 10.3 Three.js replaced by raw WebGL, 10.4 WebGL background draws less, 10.5 code-split, 10.6 fonts self-hosted, 10.9 Contact shadows repaint less, 10.10 low-end mode detection, 10.11 what lite changes, 10.12 720p cuts for slow connections, 10.13 re-measure (2026-11-22, before/after in progress.md), 10.14 All Works posters load lazily (2026-11-24).

Where Phase 10 landed (10.13, back to back against the pre-Phase-10 code, Intel UHD): the full look is modestly smoother (slow frames 20% → 18%; Contact and the Hero improved most), About in full is unchanged and is the heaviest section left; the lite look halves About's slow frames, so weak laptops are covered through lite. Load: Lighthouse desktop 80 → 87, hero images 2.3 → 1.25 MB, JS 303 → 183 KB, posters at load 71 → 7. The curtain still lifts at ~5 s on a slow laptop (CPU 6×, 10 Mbps) and barely moved: it waits on processing and decoding, not the download, which is what 10.7g targets.

- [ ] **10.7 Hero: lighter layers, faster first frame.** Done: a) layers cropped to their content, b) a 1920 set for 1080p screens, d) AVIF sky, f) lighter title (quality 65). Dropped: c) merging sky/stars/moon, e) deferring carousel posters. Open:
  - g) **Code done 2026-11-24; timing run waits on Najah.** Lift the curtain once the sky, main cloud and title have decoded, not all seven layers; the rest fade in as they arrive. Ticks Phase 9's "preload the sky and main cloud" item too. This is the remaining lever on load: 10.14 showed cutting downloads doesn't move the curtain (5.06 → 4.96 s), decoding less before the lift should. Time it with the curtain-lift check (cold, CPU 6×, 10 Mbps, 3 runs, before vs after back to back).
- [ ] **10.8 About: fewer layers, no per-frame video filter.** Done: a) liquid logo as alpha VP9 WebM where it plays (Safari keeps MP4 + filter), c) dust canvas at 1×. b) measured, nothing to save. Open:
  - d) **Skipped for v1** (Najah, 2026-11-24: the 10.13 trace shows About unchanged in the full look, and lite already fixes it). Was: only if the 10.13 trace still shows About heavy: draw the lights, dust and grain in one canvas through the 10.3 helper instead of ~8 stacked layers. Large rewrite; Najah decides.

## Phase 8: Launch [O]

- [ ] Opus pre-release review (after Phase 10; can start now, 10.7g and 10.8d don't block it): performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links (meta description, Open Graph tags and sitemap were added in 11.3; robots.txt is Cloudflare's managed file)
- [ ] Privacy page: the contact form collects names and emails, so a short page (what's collected, that it goes through Formspree, how to ask for deletion) linked next to the copyright. Najah decides whether it ships with v1
- [ ] Najah: put `najahluthfi.com` in Instagram and LinkedIn bios (Search Console is set up)

## Phase 11: Final check findings [O, G]

From the read-only audit of 2026-11-14 (commit `c947500`): all site JS and shared CSS read, `npm run build` and a no-undef lint clean, the live site's responses checked, and the production build walked in headless Chrome at 1440×900, 1366×768 and phone size. Najah picks which items get fixed. 11.1 (bugs), 11.2 (smaller code issues) and 11.3 (live site and hosting) are done (2026-11-18) and removed, as are 11.4 (content) and 11.5 (first-time visitor, all left as is by Najah), both 2026-11-21; what changed is in `progress.md`. "Reproduced" = seen happening in that run. Passed and needing nothing: no page errors or failed requests, all 376 media files on R2 (every video, 720p cut, preview and still size), the live build matching `main`, form validation and the "Signal lost" state.

Not covered by the audit: real GPU frame rates (10.13), Safari and Firefox, a real Formspree send, section CSS line by line, the media scripts and the prototypes.

## Phase 9: Impeccable [G, O]

Najah runs `/impeccable critique <target>` and `/impeccable audit <target>` on each section, then the issues they raise are fixed. Rules:
- `GEMINI.md` and `design.md` outrank Impeccable. Drop any finding that conflicts with them, and ignore mobile/responsive findings (post-v1).
- Fixes follow the usual gate: `npm run build` passes, Najah checks the dev run, one commit per section.

**Hero** (`sections/hero`)
- [x] Logo intro replaces the plain fade from black, first visit per session (2026-11-24, `hero-intro.js`). The loading half (audit P2) is 10.7g: the sky and main cloud fetch at high priority and gate the lift, the other layers fade in as they decode
- [ ] **Later:** tab order (FLAG in progress.md): the first Tab shows the ring on the chevron, not the nav or glass buttons. Parked by Najah 2026-11-21: the audience is unlikely to navigate by keyboard. Start with a focusin console log
- [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second

**Contact** (`sections/contact`)
- [ ] Contrast in the window light's shade (deferred by Najah)

**Later: sound design** [G]
- [ ] Subtle, muted mechanical clicks when clicking into or typing in the Mad Libs spans, and a low-frequency hum during the radial wipe. Needs a mute control and must stay silent until the visitor interacts (browsers block autoplaying audio); could share the site-wide pause control's switch

## Post-v1: Mobile [G, O]

Mobile layout is out of scope for v1 (GEMINI.md). Items parked here for that phase:
- [ ] Port 11.1's Contact reveal fix to `mobile-version` (fixed on `main` only, Najah 2026-11-18): `contact.js` now runs `onScrollUpdate()` (reveals, underlines, curve trim) from the track tween's `onUpdate`, not the ScrollTrigger's, so an instant jump reveals once the scrubbed track arrives. On mobile `#contact` sits in the page's flow after the runway, outside the track, so the track's `onUpdate` no longer covers the form's reveal there: keep a scroll-driven check for `#contact` (or reveal it on its own trigger) when merging. Test: `?layout=mobile` with reduced motion, tap Contact, the form's sentence shows without scrolling
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
