STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 6 (About "Final Cut") and 6b (scroll rail) are done and removed, and so are Phase 11's 11.1–11.3, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `9418376`. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 5: Media pipeline [O]

- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work
- [x] Najah: pick poster frames for all 43 videos with `npm run posters` (1 frame for horizontal, 3 for vertical; suggestions are pre-filled), check the tiles and the open/close flight on `npm run dev`, then commit `public/posters` and `shared/content/poster-picks.json`

## Phase 10: Performance improvement [O]

Goal (Najah, 2026-10-30): the site runs smoothly on a low-end laptop (integrated graphics, 4–8 GB RAM), not just on Najah's Lenovo Legion. Effects may be rebuilt with different logic as long as the look holds. Detail and numbers for every step are in `progress.md`.

**Rules for this phase**
- One step = one or more `perf(<scope>): …` commits. Run `npm run build` after moving code. Log each step in `progress.md` with before/after numbers; update `WAYFINDER.md` for new or moved files.
- **No visible change without Najah's OK.** A look check keeps the old path behind a switch until Najah has compared both in `npm run dev`, explained in plain words.
- A new shared module or event is a contract change: `GEMINI.md` first, flagged in the commit and `progress.md`.
- Before blaming a change for a slower frame, restart `npm run dev` and hard-reload (2026-10-22 LEARNED).

**Next session (start here)** (2026-11-03): 10.13. Everything else in Phase 10 is done or waits on Najah.

**Najah's to-dos**
- [ ] Decide 10.7g after making the hero intro animation
- Know: this laptop's Chrome may draw on the Intel chip, so you may see the lite look; `?perf=full` forces the full look (remembered), `?perf=auto` undoes it. `?perf=lite` previews lite.

**Steps**

Done (detail in `progress.md`; full step text in `PLAN.md` at commit `e42ad10`): 10.1 baseline measurement (`npm run perf:trace`, `scripts/perf-trace.mjs`: headful Chrome, 1920×1080, CPU 1× and 6×, fixed scroll path, per-section frame-time table; Lighthouse desktop and 6× runs; numbers in progress.md "Perf baseline"), 10.2 idle loops rest, 10.3 Three.js replaced by raw WebGL, 10.4 WebGL background draws less, 10.5 code-split, 10.6 fonts self-hosted, 10.9 Contact shadows repaint less, 10.10 low-end mode detection, 10.11 what lite changes, 10.12 720p cuts for slow connections.

- [ ] **10.7 Hero: lighter layers, faster first frame.** Done: a) layers cropped to their content, b) a 1920 set for 1080p screens, d) AVIF sky, f) lighter title (quality 65). Dropped: c) merging sky/stars/moon, e) deferring carousel posters. Open:
  - g) **(look check, waits on Najah's hero intro animation)** Lift the curtain once the sky, main cloud and title have decoded, not all seven layers; the rest fade in as they arrive. Ticks Phase 9's "preload the sky and main cloud" item too.
- [ ] **10.8 About: fewer layers, no per-frame video filter.** Done: a) liquid logo as alpha VP9 WebM where it plays (Safari keeps MP4 + filter), c) dust canvas at 1×. b) measured, nothing to save. Open:
  - d) Only if the 10.13 trace still shows About heavy: draw the lights, dust and grain in one canvas through the 10.3 helper instead of ~8 stacked layers. Large rewrite; Najah decides.
- [ ] **10.13 Re-measure and hand over.** Repeat 10.1 exactly: `npm run build && npm run preview`, then `npm run perf:trace -- --url "http://localhost:4173/?perf=full"` (and `?perf=lite`; CPU 1× and 6× by default), plus the two Lighthouse runs. Compare only back-to-back runs (the idle frame interval varied 6–21 ms between runs on 2026-11-02): build the pre-Phase-10 code (`ebf83ed`, in a worktree, on another preview port) and run old and new one after the other, laptop otherwise idle (~30 min of Chrome windows). Before/after table in `progress.md`. Anything still janky gets a new step here or a FLAG (and decides 10.8d). Then tick Phase 10 and run Phase 8's pre-release review.

## Phase 8: Launch [O]

- [ ] Opus pre-release review (after Phase 10): performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links (meta description, Open Graph tags and sitemap were added in 11.3; robots.txt is Cloudflare's managed file)
- [ ] Privacy page: the contact form collects names and emails, so a short page (what's collected, that it goes through Formspree, how to ask for deletion) linked next to the copyright. Najah decides whether it ships with v1
- [ ] Najah: put `najahluthfi.com` in Instagram and LinkedIn bios (Search Console is set up)

## Phase 11: Final check findings [O, G]

From the read-only audit of 2026-11-14 (commit `320d4e5`): all site JS and shared CSS read, `npm run build` and a no-undef lint clean, the live site's responses checked, and the production build walked in headless Chrome at 1440×900, 1366×768 and phone size. Najah picks which items get fixed. 11.1 (bugs), 11.2 (smaller code issues) and 11.3 (live site and hosting) are done (2026-11-18) and removed; what changed is in `progress.md`. "Reproduced" = seen happening in that run. Passed and needing nothing: no page errors or failed requests, all 376 media files on R2 (every video, 720p cut, preview and still size), the live build matching `main`, form validation and the "Signal lost" state.

Not covered by the audit: real GPU frame rates (10.13), Safari and Firefox, a real Formspree send, section CSS line by line, the media scripts and the prototypes.

**11.4 Content (with Phase 7)**
- [ ] Ten featured stills are masters named "Generated Image": if they are placeholders, they are live under Selected Stills
- [ ] Every still has `alt: ''`, so screen readers hear "STILL 1", "STILL 2"… (120 tiles in the row)
- [ ] Experience `photo`s: SU, Creative House, NSS and MES are crops of their own posters (2026-11-21, `npm run media:experience`). French Oven still shows a random café still; ResLife and the societies use their own stills (Najah to confirm). `works` are still first guesses
- [ ] Experience dates: French Oven starts 2026 but its video is dated 2024; Creative House reads "2026 → 2026"
- [ ] Skill and area descriptions are still Opus drafts
- [ ] Only 4 projects are `featured`, so the carousel repeats them (8 tiles); a fifth removes the repeat
- [ ] 13 of 36 videos have no `instagramUrl`, most no `instagramViews` (the rows hide)
- [ ] Najah decides: the phone number is public in Contact and on the End
- [ ] `© 2026` is hardcoded in `index.html`

**11.5 First-time visitor**
- [ ] Najah decides: phones get the desktop layout today (nav links cut off, contact tiles clipped, no form sentence, cursor triangle mid-screen), and Instagram and LinkedIn bio links are mostly opened on phones. Hold the bio link until Post-v1: Mobile, or give phones a plain "best on desktop" page with the contact links
- [ ] The red Directory bar stays over the video detail and the still viewer, under the thing being watched. Hide it while a viewer is open?
- [ ] All Stills' "Drag or scroll to move" hint is pale text over the photos, hard to read
- [ ] The Experience hover photo covers the timeline and role cells of three or four rows
- [ ] No `<main>` landmark around the sections

**11.6 Repo housekeeping**
- [ ] About 32 MB of tracked files nothing references, in `resources/`: `Hero BG/Dark Sky Portrait*` (3), `Images/Videos BG.jpg`, `Images/Najah Luthfi Camera Selfie WB.jpg`, `Creatively Obsessed.png`, `obsession is going to beat talent every time.png`, `NL Title.svg`, the three `Najah Luthfi Logo *.png`. They don't ship; `.git` is 477 MB. Najah decides: untrack, or also rewrite history (a force push)
- [ ] Tracked leftovers: an empty `CHECKLIST.md`, `.impeccable/` notes, `wireframes/`
- [ ] `WAYFINDER.md` still says "Last verified against the file tree: 2026-10-16"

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
- [ ] Port 11.1's Contact reveal fix to `mobile-version` (fixed on `main` only, Najah 2026-11-18): `contact.js` now runs `onScrollUpdate()` (reveals, underlines, curve trim) from the track tween's `onUpdate`, not the ScrollTrigger's, so an instant jump reveals once the scrubbed track arrives. On mobile `#contact` sits in the page's flow after the runway, outside the track, so the track's `onUpdate` no longer covers the form's reveal there: keep a scroll-driven check for `#contact` (or reveal it on its own trigger) when merging. Test: `?layout=mobile` with reduced motion, tap Contact, the form's sentence shows without scrolling
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
