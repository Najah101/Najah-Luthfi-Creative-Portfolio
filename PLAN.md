STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 5 (media pipeline), 6 (About "Final Cut"), 6b (scroll rail), 7 (real content), 9 (Impeccable; its deferred items moved to Later), 10 (performance; numbers in `progress.md`, full step text in `PLAN.md` at commit `90cc3b1`) and 11 (final check findings, from the 2026-11-14 audit at commit `c947500`; its untested gaps moved to Phase 8) are done and removed, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `c253c97`. Phase numbers are kept because code comments and `progress.md` refer to them.

**Next session (start here)** (2026-12-20): Phase 12 (user friendliness), item 12.3 (12.1, 12.2 done). Najah has finished the semester and wants the site done so Najah can start job hunting. Phase 8 and the mobile merge wait until Najah says so (Najah, 2026-12-12: "don't do any tasks in plan.md for now, or the mobile version yet").

## Phase 12: User friendliness [G, O]

Najah (2026-12-12): "I feel like the website is not that user friendly." Opus walked the live desktop site (1440×810 and 1920×1080, headless Chrome, `?perf=full`) as a first-time visitor: wheel-scrolled the whole story, used the top nav, opened a video, All Works (+ a filter), All Stills (+ a still), the Directory, the rail, and pressed Send on an empty form (requests to Formspree blocked). Nothing was changed in code.

**What already works (don't redo):** no console errors; every nav link lands on its section in 1.6–3.0 s; the detail view plays with sound and native controls, and shows title, year, role, software and description; Escape closes each layer; empty Send gives a clear red note ("Needs a name · Needs a project · Needs an email", and "Email needs an @ and a domain").

**The pattern:** the site rarely tells a visitor what they're looking at or what they can do next. Fix by adding information, not by removing the motion.

**How to work this phase:** one item at a time. Explain each to Najah in plain words (what the visitor sees now, the options, the tradeoff, "leave it" always an option), let Najah pick, build only that, show it, commit, then the next. Recheck an item in a browser by repeating the walk above for that spot. Items in priority order:

- [x] **12.1 Videos have no names before you open them.** The carousel (`sections/videos/videos.js`, `createCarouselItem()`) shows only "Selected Works", View All and pictures; All Works tiles (`sections/videos/view-all.js`) are an unlabelled wall of posters. A client can't tell a cafe promo from a car edit without clicking. Options put to Najah: **A (Opus's pick)** a caption under the centre tile, e.g. `SU Leaf / Writer, Director, Editor / 1:00`, changing with the slide (there's empty space under the video for it), and the name on hover in All Works; **B** name on hover only, in both; **C** leave it. **Done 2026-12-20: Najah picked A** (caption under the centre tile; name on hover in All Works). Same pass, Najah's asks from a reference site: a shade + progressive blur behind the All Works header, and the filter pills grouped in one long pill with counts. Data is already on each tile (`projectDetailData()` in `shared/content/projects.js`).
- [x] **12.2 The carousel doesn't look like it moves.** Its arrows only appear when the pointer is over the outer side tiles (`.nav-zone`), so a visitor may watch the centre video and never find the other four. Ideas: a quiet always-visible counter or arrows (`01 / 05 ‹ ›`), or a small nudge of the side tiles on arrival. No drag or wheel on the carousel either (only clicks and keys). **Done 2026-12-20: Najah picked the counter and a small nudge.** `01 / 05 ← →` ends the caption line (number rolls with each slide; the arrows slide and light the tile they'd bring in), and once per visit the row leans ~6% of a slot toward the next video a beat after landing. Drag/wheel not added.
- [ ] **12.3 The cursor circle covers what it labels.** On a Contact link tile the red cursor disc sits on the middle of the revealed value (the email address shows as "najahlu…l.com" around it), and after clicking Email no "Copied" was visible under the disc. Shared: `shared/cursor/cursor.js`/`cursor.css`, `shared/components/link-tile.js` (`showCopied()`). Ideas: offset or shrink the disc over link tiles, or show the copy confirmation in the cursor label itself (COPY → COPIED). Same check for the About end's link row, which uses the same tiles. (Headless clipboard may have been refused; confirm in a real browser first.)
- [ ] **12.4 The work is a long scroll away.** Wheel notches (100 px each) from the top: first video section 33, stills 48, contact form 86–92, About 99, end 144. The hero fly-through alone is ~33 notches before any work shows. The nav and the hero's "Explore Works" jump there, so the question is only for people who scroll. Ideas: shorten the hero's pin (`buildFlyThrough()` in `sections/hero/hero.js`) or the runway; or leave it (it's the site's signature). Najah decides; check the scroll rail and directory marks still line up after any change.
- [ ] **12.5 Some text is too small to read comfortably.** Measured at 1440 and 1920 (same at both): cursor label 8.4 px (`shared/cursor/cursor.css:66`, hard-coded), © / All rights reserved / Privacy 9 px (`.closing-legal`, `sections/about/about.css` ~L1844), Directory bar and tile names 10.9 px (`directory.css`, `--text-small` × `--directory-scale` 0.8), rail sub-labels 10.4 px (`scroll-rail.css:237`, `0.65rem`). Suggest a floor of ~12 px for anything a visitor needs to read. Use tokens; flag any missing token in progress.md.
- [ ] **12.6 "Filmmaker · Photographer · Editor" is hard to read.** The one line that says what Najah does is pale serif italic over pale clouds in the hero (`.hero-subtitle`, `sections/hero/hero.css` ~L134). Ideas: a soft dark shadow or scrim behind it, more weight, or Alabaster ink. Check it against the real clouds at both screen sizes.
- [ ] **12.7 The Project blank is one line.** Typing a full sentence in the contact form's Project input scrolls its start out of view (`.inline-input.input-project`, `sections/contact/contact.css` ~L463; `<input type="text">` in `index.html`). The sentence must not reflow (design.md, inline inputs). Ideas: leave it (people can still type it all), or swap to an auto-growing field capped at two lines if the layout allows. Low priority.
- [ ] **12.8 Smaller notes, not raised with Najah yet:** the video section headers say "Selected Works" / "Selected Stills" but the nav says Works / Stills (fine); the All Works "drag / scroll to move" hint sits over busy posters and is hard to read; the Stills row has no names (stills don't need them). Mention them in a batch at the end.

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
