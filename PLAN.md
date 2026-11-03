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

Goal (Najah, 2026-10-30): the site runs smoothly on a low-end laptop (integrated graphics, 4–8 GB RAM), not just on Najah's Lenovo Legion. Effects may be rebuilt with different logic as long as the look holds. Detail and numbers for every step are in `progress.md`.

**Rules for this phase**
- One step = one or more `perf(<scope>): …` commits. Run `npm run build` after moving code. Log each step in `progress.md` with before/after numbers; update `WAYFINDER.md` for new or moved files.
- **No visible change without Najah's OK.** A look check keeps the old path behind a switch until Najah has compared both in `npm run dev`, explained in plain words.
- A new shared module or event is a contract change: `GEMINI.md` first, flagged in the commit and `progress.md`.
- Before blaming a change for a slower frame, restart `npm run dev` and hard-reload (2026-10-22 LEARNED).

**Next session (start here)** (2026-11-03): 10.13. Everything else in Phase 10 is done or waits on Najah.

**Najah's to-dos**
- [x] Push `main` (2026-11-03, up to `19491f3`; push again after 10.13)
- [x] 720p cuts encoded and uploaded (2026-11-03, all 36 projects, 429 MB)
- [ ] Decide 10.7g after making the hero intro animation
- Know: this laptop's Chrome may draw on the Intel chip, so you may see the lite look; `?perf=full` forces the full look (remembered), `?perf=auto` undoes it. `?perf=lite` previews lite.

**Steps**

- [x] **10.1 Baseline measurement** (2026-11-01). `npm run perf:trace` (`scripts/perf-trace.mjs`: headful Chrome, 1920×1080, CPU 1× and 6×, fixed scroll path, per-section frame-time table; `--trace`, `--layers`), Lighthouse desktop and 6× runs, bundle make-up. Numbers in progress.md ("Perf baseline").
- [x] **10.2 Idle loops rest** (2026-11-01). Rail, cursor and About viewfinder skip their writes when nothing moves.
- [x] **10.3 Three.js replaced** (2026-11-01) by `shared/effects/fullscreen-shader.js` (raw WebGL); about half the JS bundle.
- [x] **10.4 WebGL background draws less** (2026-11-01/03). Stops under Contact's paper; capped at 60 fps (30 in lite). Half resolution rejected.
- [x] **10.5 Code-split** (2026-11-01). The Lottie player loads after the page; other candidates too small to split.
- [x] **10.6 Fonts self-hosted** (2026-11-01). Six styles in use, hero serif preloaded.
- [ ] **10.7 Hero: lighter layers, faster first frame.** Done: a) layers cropped to their content, b) a 1920 set for 1080p screens, d) AVIF sky, f) lighter title (quality 65). Dropped: c) merging sky/stars/moon, e) deferring carousel posters. Open:
  - g) **(look check, waits on Najah's hero intro animation)** Lift the curtain once the sky, main cloud and title have decoded, not all seven layers; the rest fade in as they arrive. Ticks Phase 9's "preload the sky and main cloud" item too.
- [ ] **10.8 About: fewer layers, no per-frame video filter.** Done: a) liquid logo as alpha VP9 WebM where it plays (Safari keeps MP4 + filter), c) dust canvas at 1×. b) measured, nothing to save. Open:
  - d) Only if the 10.13 trace still shows About heavy: draw the lights, dust and grain in one canvas through the 10.3 helper instead of ~8 stacked layers. Large rewrite; Najah decides.
- [x] **10.9 Contact shadows repaint less** (2026-11-02). Offsets quantised to 0.5 px, unchanged writes skipped. b) shadow twins skipped by Najah.
- [x] **10.10 Low-end mode: detection** (2026-11-02). `shared/perf/perf-tier.js`: `perfTier()`, `data-perf`, load signals + runtime watchdog (one-way downgrade, `perfTierChange`), `?perf=` override.
- [x] **10.11 Low-end mode: what changes** (2026-11-03, each item picked by Najah). In lite: background at 30 fps; no motion blur (carousel, stills row, About steps, viewers); About keeps a third of the dust and still lamps; Contact's shadows hold still (each aimed as when centred in frame); hero layers capped at the 2560 set (at load only); skills graph without idle float. All but the hero follow a mid-visit downgrade.
- [x] **10.12 Full video cuts for slow connections** (2026-11-02/03). The detail view plays `videos/<id>-720.mp4` on Save-Data or 3G-or-worse, and switches to it at the same moment when the 1080p cut stalls mid-play; a missing 720p cut falls back to 1080p. All 36 cuts on R2. Paint-flashing screenshots skipped (Najah). Smaller hover previews moved to Post-v1: mobile.
- [ ] **10.13 Re-measure and hand over.** Repeat 10.1 exactly: `npm run build && npm run preview`, then `npm run perf:trace -- --url "http://localhost:4173/?perf=full"` (and `?perf=lite`; CPU 1× and 6× by default), plus the two Lighthouse runs. Compare only back-to-back runs (the idle frame interval varied 6–21 ms between runs on 2026-11-02): build the pre-Phase-10 code (`ebf83ed`, in a worktree, on another preview port) and run old and new one after the other, laptop otherwise idle (~30 min of Chrome windows). Before/after table in `progress.md`. Anything still janky gets a new step here or a FLAG (and decides 10.8d). Then tick Phase 10 and run Phase 8's pre-release review.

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

## Post-v1: Mobile [G, O]

Mobile layout is out of scope for v1 (GEMINI.md). Items parked here for that phase:
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
