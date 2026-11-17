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

## Phase 11: Final check findings [O, G]

From the read-only audit of 2026-11-14 (commit `320d4e5`): all site JS and shared CSS read, `npm run build` and a no-undef lint clean, the live site's responses checked, and the production build walked in headless Chrome at 1440×900, 1366×768 and phone size. Nothing was fixed; every item below is open and Najah picks which ones are done. "Reproduced" = seen happening in that run. Passed and needing nothing: no page errors or failed requests, all 376 media files on R2 (every video, 720p cut, preview and still size), the live build matching `main`, form validation and the "Signal lost" state.

Not covered by the audit: real GPU frame rates (10.13), Safari and Firefox, a real Formspree send, section CSS line by line, the media scripts and the prototypes.

**11.1 Bugs (reproduced)**
- [x] (fixed on `mobile-version`, 2026-11-17) Closing a video within about a second of opening it plays the full cut with sound and controls for 0.3–0.8 s while it flies back. The opening `Flip.from`'s `onComplete` (`detail-overlay.js` ~L170) still fires after `closeDetail()` has started and calls `playFullCut()`. If the close ends first, `current` is null there and it throws
- [ ] The cursor keeps its red VIEW circle over the open video, even when the mouse moves inside it, until it touches the arrows or the X. The tile's media is moved into the overlay under a still pointer, so no `mouseout` fires, and `cursor.js` only resets on leaving a labelled element. Reset on open, as on close
- [ ] All Works' Clothing pill always gives "No takes match": no project has that category (`index.html` ~L574). Remove the pill, or build the pills from the categories in `projects.js`
- [ ] A filter pill switched on from the keyboard goes blank (dark label on a dark pill). The fill grows from the click point and a keyboard click reports 0,0, so the ripple lands off the pill (`filter-pill.js` L12; measured: pill at x 880–978, ripple at −111–114). Both View Alls. Fall back to the pill's centre when there is no pointer position
- [x] (fixed on `mobile-version`, 2026-11-17: the checks run from the pan's own update) Reduced motion: the nav's Contact link (and "Get in touch") lands on a form with no sentence until the next scroll. `checkTextReveals()`, `checkUnderlines()` and `updateRunwayCurveTrim()` run from the ScrollTrigger's `onUpdate` (scroll events), not from the track tween's own `onUpdate`, so an instant jump checks before the scrubbed track arrives (`contact.js` ~L294). Any instant jump does the same
- [x] (fixed on `mobile-version`, 2026-11-17) The Directory grid closes only from its toggle or a tile: no Escape, no click outside (`directory.js` ~L196)
- [ ] The custom cursor shows before the first mouse move: a triangle mid-screen over the hero title at load, and for good on a touch screen. Hide it until the first `mousemove`

**11.2 Smaller code issues (from reading, not reproduced)**
- [ ] All Stills close: `isActive` stays true and Lenis stays stopped for the whole 1.5 s close, so the page can't scroll, the View All button is ignored, and a second Escape restarts the close (`view-all-stills.js` ~L545). All Works' X clicked twice restarts its close tween too
- [ ] Escape during the Experience row's opening animation is ignored (`isAnimating`, about a second)
- [ ] `stepper.js` L45: one `overlayOpen` boolean is written by both `viewAllStateChange` and `detailStateChange`, so closing a detail over a View All clears it. No reachable fault found; a Set, as `stills.js` uses, is safer
- [ ] ←/→ slide the hidden carousel while the hero still covers it (`videos.js` ~L384 only checks the section's rect)
- [ ] Unused variable `flightTween` (`still-viewer.js` L199)
- [ ] Instagram and LinkedIn addresses are written twice: `contact-links.js` and `directory.js` `TILES`
- [ ] Stale comments: `projects.js` L3 "Placeholder entries"; "Tomato Jam" in `view-all-stills.js` and `contact.css`
- [ ] `#C4C6C4` at `contact.css` L13 has no token (flag or add one)
- [ ] `html { font-size: 16px }` (`global.css`) overrides the visitor's browser text size; `100%` respects it
- [ ] `dialog-focus.js` uses `checkVisibility()`, missing in Safari before 17.4: Tab is not held inside an overlay there
- [ ] `cursor.css` L32 `transition: all`; duplicated divider comment at `contact.js` L26

**11.3 Live site and hosting**
- [ ] Najah: `http://najahluthfi.com` answers 200 with no redirect. Turn on "Always Use HTTPS" in Cloudflare
- [ ] Every file is served `Cache-Control: public, max-age=0, must-revalidate`, hashed JS/CSS, fonts, hero layers and posters included, so a repeat visit re-checks each one. Add `public/_headers`: long-lived and immutable for `/assets/*` and `/fonts/*`, a shorter life for `/posters/*` and `/skills/*`
- [ ] `www.najahluthfi.com` serves a full copy of the site: redirect it to the apex (Cloudflare rule) and add a canonical tag
- [ ] No link-preview or search tags: only a `<title>`. Add meta description, Open Graph and Twitter tags with a preview image, canonical, `theme-color`. Also `sitemap.xml`, a `/favicon.ico` and an apple-touch-icon (both 404 today). `robots.txt` is Cloudflare's managed file, not ours. Overlaps Phase 8's first item
- [ ] No security headers (HSTS, `X-Content-Type-Options`, `Referrer-Policy`): same `_headers` file
- [ ] `npm audit`: 2 high-severity advisories in Vite 8.3.0 (dev server only). `npm audit fix` moves to 8.3.8. Minor updates also out for gsap, lenis, puppeteer-core

**11.4 Content (with Phase 7)**
- [ ] Ten featured stills are masters named "Generated Image": if they are placeholders, they are live under Selected Stills
- [ ] Every still has `alt: ''`, so screen readers hear "STILL 1", "STILL 2"… (120 tiles in the row)
- [ ] Experience `photo`s are stand-ins: Coventry SU and French Oven share one, Creative House and NSS use travel stills. `works` are still first guesses
- [ ] Experience dates: French Oven starts 2026 but its video is dated 2024; Creative House reads "2026 → 2026"
- [ ] Skill and area descriptions are still Opus drafts
- [ ] Only 4 projects are `featured`, so the carousel repeats them (8 tiles); a fifth removes the repeat
- [ ] 13 of 36 videos have no `instagramUrl`, most no `instagramViews` (the rows hide)
- [ ] Najah decides: the phone number is public in Contact and on the End
- [ ] `© 2026` is hardcoded in `index.html`

**11.5 First-time visitor**
- [x] (built on `mobile-version`, 2026-11-17: see Mobile layout) Najah decides: phones get the desktop layout today (nav links cut off, contact tiles clipped, no form sentence, cursor triangle mid-screen), and Instagram and LinkedIn bio links are mostly opened on phones. Hold the bio link until Post-v1: Mobile, or give phones a plain "best on desktop" page with the contact links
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

## Mobile layout [O] (branch `mobile-version`)

Najah, 2026-11-17: a fully working phone and tablet version, so a visitor arriving from Instagram can go through everything. Same story, phone-native (Najah's pick): phones and tablets, desktop untouched. Built in one go on `mobile-version` (tag `fable-review` = the last desktop-only state); not merged to `main`, so the live site is unchanged. Detail in `progress.md` (2026-11-17), rules in `design.md` → Mobile layout, contract in `GEMINI.md` → Layout mode.
- [x] Layout mode, tokens, lite tier, no cursor or rail on phones; nav and Directory fitted (Directory = the phone's navigation)
- [x] Hero, Works carousel (swipe, playing centre tile, caption), detail view (stacked, 4:5 reels, swipe, sound inside the tap), All Works
- [x] Stills row, stills viewer (swipe), All Stills; page held still under open viewers
- [x] Runway + Contact (form in the page's flow after the runway, Email opens the mail app), About (free scroll, stacked parts), the end
- [x] Landscape phones and tablets, notch and home bar, press states instead of sticky hovers
- [ ] Najah: try it on a real iPhone and an Android phone, from the Instagram in-app browser too (link from the pushed branch's preview build, or `npm run dev -- --host` on the same Wi-Fi): the hero fly-through, a video with sound, swiping the carousel and the viewers, typing in the form with the keyboard up, the About wipe. Headless Chrome can't show real touch momentum, iOS Safari's toolbars or the keyboard
- [ ] Najah: decide whether to merge `mobile-version` into `main` (that deploys it)
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
