STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 5 (media pipeline), 6 (About "Final Cut"), 6b (scroll rail), 7 (real content), 9 (Impeccable; its deferred items moved to Later), 10 (performance; numbers in `progress.md`, full step text in `PLAN.md` at commit `90cc3b1`) and 11 (final check findings, from the 2026-11-14 audit at commit `c947500`; its untested gaps moved to Phase 8) are done and removed, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `c253c97`. Phase numbers are kept because code comments and `progress.md` refer to them.

**Next session (start here)** (2026-12-27): Phase 13 (a phone UI of its own) is planned on `mobile-version`; 13.0 is settled and 13.1 (back button, swipe down) and 13.2 (the bottom section bar) are done; 13.4 (Works, option A) is built and kept; 13.3 (hero) is built and kept; 13.5 (All Works and All Stills, option A) is built and kept; 13.6 (watching a video) is left as it is (Najah); 13.7 (stills row) is left as it is (Najah); 13.8 (the runway, option A) is built and waits for Najah's look on a phone; after that 13.9 (contact): explain the options, Najah picks.

Earlier (2026-12-20): Phase 12 (user friendliness) is finished; Phase 8 is next once Najah says go. Najah has finished the semester and wants the site done so Najah can start job hunting. Phase 8 and the mobile merge wait until Najah says so (Najah, 2026-12-12: "don't do any tasks in plan.md for now, or the mobile version yet").

## Phase 12: User friendliness [G, O]

Najah (2026-12-12): "I feel like the website is not that user friendly." Opus walked the live desktop site (1440×810 and 1920×1080, headless Chrome, `?perf=full`) as a first-time visitor: wheel-scrolled the whole story, used the top nav, opened a video, All Works (+ a filter), All Stills (+ a still), the Directory, the rail, and pressed Send on an empty form (requests to Formspree blocked). Nothing was changed in code.

**What already works (don't redo):** no console errors; every nav link lands on its section in 1.6–3.0 s; the detail view plays with sound and native controls, and shows title, year, role, software and description; Escape closes each layer; empty Send gives a clear red note ("Needs a name · Needs a project · Needs an email", and "Email needs an @ and a domain").

**The pattern:** the site rarely tells a visitor what they're looking at or what they can do next. Fix by adding information, not by removing the motion.

**How to work this phase:** one item at a time. Explain each to Najah in plain words (what the visitor sees now, the options, the tradeoff, "leave it" always an option), let Najah pick, build only that, show it, commit, then the next. Recheck an item in a browser by repeating the walk above for that spot. Items in priority order:

- [x] **12.1 Videos have no names before you open them.** The carousel (`sections/videos/videos.js`, `createCarouselItem()`) shows only "Selected Works", View All and pictures; All Works tiles (`sections/videos/view-all.js`) are an unlabelled wall of posters. A client can't tell a cafe promo from a car edit without clicking. Options put to Najah: **A (Opus's pick)** a caption under the centre tile, e.g. `SU Leaf / Writer, Director, Editor / 1:00`, changing with the slide (there's empty space under the video for it), and the name on hover in All Works; **B** name on hover only, in both; **C** leave it. **Done 2026-12-20: Najah picked A** (caption under the centre tile; name on hover in All Works). Same pass, Najah's asks from a reference site: a shade + progressive blur behind the All Works header, and the filter pills grouped in one long pill with counts. Data is already on each tile (`projectDetailData()` in `shared/content/projects.js`).
- [x] **12.2 The carousel doesn't look like it moves.** Its arrows only appear when the pointer is over the outer side tiles (`.nav-zone`), so a visitor may watch the centre video and never find the other four. Ideas: a quiet always-visible counter or arrows (`01 / 05 ‹ ›`), or a small nudge of the side tiles on arrival. No drag or wheel on the carousel either (only clicks and keys). **Done 2026-12-20: Najah picked the counter and a small nudge.** `01 / 05 ← →` ends the caption line (number rolls with each slide; the arrows slide and light the tile they'd bring in), and once per visit the row leans ~6% of a slot toward the next video a beat after landing. Drag/wheel not added.
- [x] **12.3 The cursor circle covers what it labels.** On a Contact link tile the red cursor disc sits on the middle of the revealed value (the email address shows as "najahlu…l.com" around it), and after clicking Email no "Copied" was visible under the disc. Shared: `shared/cursor/cursor.js`/`cursor.css`, `shared/components/link-tile.js` (`showCopied()`). Ideas: offset or shrink the disc over link tiles, or show the copy confirmation in the cursor label itself (COPY → COPIED). Same check for the About end's link row, which uses the same tiles. (Headless clipboard may have been refused; confirm in a real browser first.) **Left as is 2026-12-26:** Najah doesn't see it as an issue; no code changed.
- [x] **12.4 The work is a long scroll away.** Wheel notches (100 px each) from the top: first video section 33, stills 48, contact form 86–92, About 99, end 144. The hero fly-through alone is ~33 notches before any work shows. The nav and the hero's "Explore Works" jump there, so the question is only for people who scroll. Ideas: shorten the hero's pin (`buildFlyThrough()` in `sections/hero/hero.js`) or the runway; or leave it (it's the site's signature). Najah decides; check the scroll rail and directory marks still line up after any change. **Done 2026-12-26: Najah picked a shorter hero.** `FLIGHT_SCREENS` 4 → 2.5: first video at ~20 notches (1440×810), ~27 (1920×1080). Runway unchanged.
- [x] **12.5 Some text is too small to read comfortably.** Measured at 1440 and 1920 (same at both): cursor label 8.4 px (`shared/cursor/cursor.css:66`, hard-coded), © / All rights reserved / Privacy 9 px (`.closing-legal`, `sections/about/about.css` ~L1844), Directory bar and tile names 10.9 px (`directory.css`, `--text-small` × `--directory-scale` 0.8), rail sub-labels 10.4 px (`scroll-rail.css:237`, `0.65rem`). Suggest a floor of ~12 px for anything a visitor needs to read. Use tokens; flag any missing token in progress.md. **Done 2026-12-26:** all of these at `--text-label` (12 px), plus REC in About; the cursor label at 11 px (Najah: 12 crowded the disc).
- [x] **12.6 "Filmmaker · Photographer · Editor" is hard to read.** The one line that says what Najah does is pale serif italic over pale clouds in the hero (`.hero-subtitle`, `sections/hero/hero.css` ~L134). Ideas: a soft dark shadow or scrim behind it, more weight, or Alabaster ink. Check it against the real clouds at both screen sizes. **Done 2026-12-26: Najah picked the shadow** (tight, under half an em, plus a stronger haze behind this line only; "Creative Portfolio" unchanged).
- [x] **12.7 The Project blank is one line.** Typing a full sentence in the contact form's Project input scrolls its start out of view (`.inline-input.input-project`, `sections/contact/contact.css` ~L463; `<input type="text">` in `index.html`). The sentence must not reflow (design.md, inline inputs). Ideas: leave it (people can still type it all), or swap to an auto-growing field capped at two lines if the layout allows. Low priority. **Done 2026-12-26: Najah picked shrink-to-fit** for Project and Email (down to 60%, ~43 characters at 1440, then the fade); Name unchanged.
- [x] **12.8 Smaller notes, not raised with Najah yet:** the video section headers say "Selected Works" / "Selected Stills" but the nav says Works / Stills (fine); the All Works "drag / scroll to move" hint sits over busy posters and is hard to read; the Stills row has no names (stills don't need them). Mention them in a batch at the end. **Skipped 2026-12-26 (Najah):** raised, no changes.

## Phase 13: A phone UI of its own [O] (branch `mobile-version`)

Najah (2026-12-27): "I need you to think and make a plan about changing the UI just for mobile users. The desktop layout stays the same... even now I think it's not that user friendly." **Status: plan only, no code changed. Najah has settled 13.0; coding waits for Najah's go.**

**The pattern:** the mobile layout so far is the desktop site refitted. It fits and works, but it still asks a thumb to do mouse things: page a small carousel, drag an endless wall, scroll down to move sideways, guess at icons. This phase keeps the story, content, type and colours, and gives phones their own way of using them.

**The visitor to design for:** someone who taps the link in Najah's Instagram bio, holds the phone in one hand, gives it about 30 seconds, and wants to see videos, then maybe send a message.

**What the walk found** (2026-12-27, headless Chrome as an iPhone, 390×844; distances are screens of scrolling from the top):

| What | Now |
| --- | --- |
| Whole page | 17 screens: Works at 2.5, Stills 4.6, Contact form 9.8, About 11.4 |
| Stills to the form | 4.7 screens, most of it the sideways runway |
| Videos | 26 of 43 are vertical reels, but none of the 5 featured ones is. In All Works a reel is a small landscape tile cut in three |
| Featured video | 184 px tall, about a fifth of the screen, with empty space above and below |
| All Works / All Stills | an endless wall that drags in every direction, with cropped tiles. Video names only appear on hover, so phones never show them |
| Phone's back button | nothing in the code handles it: with a video or View All open, back leaves the site |
| Navigation | four links at the top of the hero and the end; everywhere else the Directory bar, which needs two taps and covers the text being read |
| Skills | 17 icons, 36 px each (under the 44 px touch minimum), with no names until tapped |

**Rules for this phase**
- Desktop doesn't change. Every item ends with desktop screenshots at 1440×900 compared with `main`: same page height, same look.
- One item at a time, as in Phase 12: explain it plainly, Najah picks ("leave it" is always an option), build only that, Najah looks on a real phone, commit, next.
- Phone behaviour that differs from desktop goes in its own file in the section's folder (such as `sections/videos/videos-mobile.js`), not in more `if (mobile)` branches. Same content files, same events between sections.
- `GEMINI.md` and `design.md` say phones get "the same story with touch-native interactions" in "one layout". Reword both, with Najah's OK, when 13.0 is settled.
- No new library. Anything that needs a new content field is marked **[content]** and needs Najah's yes.

### 13.0 Najah decides first
- [x] **How far to go.** Same site and link, with its own phone UI per section (Najah, 2026-12-27: "we don't have to create a whole new site").
- [x] **Laptops with a touch screen** keep the desktop site (Najah, 2026-12-27: "phones and tablets only").
- [x] **Tablets** get the touch UI too, arranged for their width (Najah, 2026-12-27). Held sideways, things sit side by side: video beside its details, 3 to 4 columns in All Works and All Stills. Held upright: the phone layout with 2 to 3 columns and wider margins. Why not the desktop site: it relies on a mouse (hover names, the cursor, dragging). Every item below covers phones and both tablet positions.

### First: see the work fast
- [x] **13.1 Back button and gestures.** (built 2026-12-28; Najah: "all good") Back closes whatever is open (video, still, View All, Directory, privacy sheet) instead of leaving the site; if a video was opened from All Works, back returns there first. Swiping down also closes a video or still. SHARED: one small module in `shared/layout/` that the overlays register with (GEMINI.md contract). Done when: every overlay closes with back, and back with nothing open still leaves.
- [x] **13.2 Navigation.** (Najah picked A; built 2026-12-28; Najah: "the bottom bar is good", with Contact before About, as on the page) **A (Opus's pick)** a slim bottom bar with Works · Stills · About · Contact: one tap each, the current one marked, sliding away while reading down and returning on the first scroll up. It replaces both the Directory and the top links on phones; All Works and All Stills stay on their section buttons. **B** keep the Directory, but let it slide away the same way. **C** leave it. Files: `shared/directory/`, `shared/nav/`, `shared/scroll-cue/`.
- [x] **13.3 Hero.** (Najah picked, built and kept 2026-12-28: a 1.5-screen flight; both buttons left as they are; SCROLL stays where it is and a tap on it now goes to the next stop) Shorten the cloud flight from 2.5 screens to about 1, so work appears after one good swipe. Make Explore Works the main button and Get in touch the quieter one; today they weigh the same. Give SCROLL room, since it's squeezed under the buttons in red on cloud. Alternative: keep the full flight. Files: `sections/hero/`.
- [x] **13.4 Works: the main change.** (Najah picked A; built and kept 2026-12-28 ("looking good"), then tuned: both titles at the top of the screen, 15% more room between videos, Works fades in from the top down. Reels for now: Nokte Nokte, Girls Relay, the vertical Bentley, Food Transition (45K), MESHSS Art Fest, It's The Company; change them in `reelIds`) **A (Opus's pick)** drop the carousel on phones. The featured videos run down the page edge to edge, each with its name and role underneath, and the one in the middle of the screen plays silently. Below them, a "Reels" row of tall 9:16 covers you swipe sideways, then a full-width "All 43 works" button. **[content]** Najah picks 5 to 8 reels for the row, stored as a new list in `projects.js`. **B** keep the carousel but make it taller, with a reel in the mix. **C** leave it. Watch: only one video plays at a time, and nothing loads until it's near. Files: `sections/videos/`.
- [x] **13.5 All Works and All Stills.** (Najah picked A, stills cropped to 3:4 as on the wall; built and kept 2026-12-28 ("its all good"); Sort's Shape choice is now Orientation: All, Horizontal, Vertical. On tablets films and reels share rows of one height) Replace the draggable wall with a normal page that scrolls up and down: two columns on a phone (tablets as in 13.0), each video in its real shape (reels tall, films full width), name under each. Filters become one swipeable row that stays at the top, with sorting behind a single Sort button. Stills get two columns at 3:4 or their own shape. The desktop wall stays. Alternative: keep the wall and add names. Files: `sections/videos/view-all.js`, `sections/stills/view-all-stills.js`, or a phone file beside each.
- [x] **13.6 Watching a video.** (Najah, 2026-12-28: "leave it"; only fix: the details now slide the same way as the video when paging) A reel fills the screen as it does on Instagram, with name and role over the bottom edge and a Details button that slides up the rest. Swipe up for the next one, down to close. Landscape films keep the video on top and details below, and go full screen when the phone is turned. End each with a small "Want one like this?" link to the form. Alternative: keep today's stacked view with a taller reel. Files: `shared/detail-overlay/`.

### Then: shorter and easier to read
- [x] **13.7 Stills row.** (Najah, 2026-12-28: "the stills looks fine"; left as it is, no zoom added; View All had already moved below the row) One photo nearly fills the width with the next one peeking in, moved by the phone's own swipe and snapping to each photo, with no drifting by itself. View All goes below the row, where the thumb is. In the viewer, pinch to zoom. Files: `sections/stills/`.
- [ ] **13.8 The runway.** (Najah picked A; built 2026-12-28; after Najah's look, 2026-12-29: text 15% smaller, a straight line down from "talk to me", the links before the form, full-width dividers with one padding between the parts. Then two fixes from Najah's phone: the window light was missing in Safari, and typing in the form scrolled on into About. Waiting for Najah's yes. Stills to the form is 2.8 screens, was 4.7) On a phone the big lines slide sideways while the thumb moves down, and they're cut by the edge most of the way. **A (Opus's pick)** the same four lines come one after another down the page, each whole, with the red line drawing downwards between them: about 2 screens instead of nearly 5. **B** keep it sideways but shorter. **C** leave it. Same words and window light, no new pictures (several were already rejected). Files: `sections/contact/contact.js`, `contact.css`, `window-light.js`; check the `scrollMarks` after.
- [ ] **13.9 Contact.** (Already done with 13.8, Najah 2026-12-29: the email, phone, Instagram and LinkedIn rows sit above the form) Put Email, Call and Instagram as three large buttons above the form, for people who won't fill in a form on a phone; the sentence form stays below. The keyboard's Next key moves through the blanks and Send stays visible above the keyboard. Alternative: buttons below the form, as the rows are now. Files: `sections/contact/`.
- [ ] **13.10 About.** Now 5.6 screens. Close the empty gaps between the three story scenes. Swap the skills graph for a tappable list in its three groups (Software, AI, Craft): icon and name always visible, a tap opens the description in place. Experience stays as it is, with slightly larger dates. Alternative for skills: keep the graph with bigger, labelled icons. Files: `sections/about/`.

### Last: feel, speed, real phones
- [ ] **13.11 Touch feel.** Everything tappable is at least 44 px, reacts the moment it's touched, and nothing depends on hover. No "drag" or "click" wording on phones. Text never sits behind a fixed bar. Reduced motion still works.
- [ ] **13.12 Speed on mobile data.** Measure first: time to the hero, time to the first playing video, and data used by one full scroll, on a slowed connection. Then make the silent preview loops smaller (the 960 px idea under Mobile layout) and fix what the numbers show.
- [ ] **13.13 Real phones.** Opus: 360×640, 390×844, 844×390, 820×1180 and 1180×820, no errors, no sideways overflow, desktop compared with `main`. Najah: an iPhone and an Android, from the Instagram app too. Ask 2 or 3 friends to open it cold and "find a video you like, then message me", and watch where they get stuck.

**Target:** first video within 1.5 screens (now 2.5), the form within about 8 even though Works gets longer (now 9.8), and any section one tap away.

**Order:** 13.1 to 13.6 matter most and can ship without the rest. Merging to `main` waits until Najah is happy on a real phone.

## Phase 8: Launch [O]

- [ ] Opus pre-release review: performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links (meta description, Open Graph tags and sitemap were added in 11.3; robots.txt is Cloudflare's managed file)
- [ ] Safari and Firefox: walk the live site in both (never tested; the 2026-11-14 audit covered Chrome only)
- [ ] Not yet read by any check: each section's CSS line by line, the media scripts (`scripts/`) and the prototypes. Low priority; the review decides whether it's worth it
- [ ] Najah: watch the logo intro on the live site (it plays on every reload): the hold, the band opening onto the hero, and the step from the intro's black into the page
- [ ] Najah: read the privacy page (`/privacy`, linked from the © line at the very end) and confirm its facts
- [ ] Najah: put `najahluthfi.com` in Instagram and LinkedIn bios (Search Console is set up)

## Later [G, O]

Decided for after v1 (or parked until Najah picks them up). Not blocking launch.

- [ ] **Two spare lines to place** (Najah, 2026-12-26; not on the contact runway: tried there and rejected). Opus's idea: a second row in the fit band
  - [ ANY SIZE ] One reel or a full campaign, it gets the same care.
  - [ ANY STAGE ] Come with a full brief or half an idea. We'll work out the rest together.
- [ ] **Hero tab order** (FLAG in progress.md): the first Tab showed the ring on the chevron (removed 2026-12-26, so recheck), not the nav or glass buttons. Parked by Najah 2026-11-21: the audience is unlikely to navigate by keyboard. Start with a focusin console log
- [ ] **Site-wide pause control** for self-running motion (WCAG 2.2.2). Covers the WebGL background, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second
- [ ] **Contact contrast** in the window light's shade (deferred by Najah)
- [ ] **Sound design** [G]: subtle, muted mechanical clicks when clicking into or typing in the Mad Libs spans, and a low-frequency hum during the radial wipe. Needs a mute control and must stay silent until the visitor interacts (browsers block autoplaying audio); could share the pause control's switch
- [ ] **About in one canvas** (was 10.8d; skipped for v1 by Najah 2026-11-24: the 10.13 trace shows About unchanged in the full look, and lite already fixes it): draw the lights, dust and grain in one canvas through the 10.3 helper instead of ~8 stacked layers. Large rewrite

## Mobile layout [O] (branch `mobile-version`)

Najah, 2026-11-17: a fully working phone and tablet version, so a visitor arriving from Instagram can go through everything. Same story, phone-native (Najah's pick): phones and tablets, desktop untouched. Built in one go on `mobile-version` (tag `fable-review` = the last desktop-only state); not merged to `main`, so the live site is unchanged. Detail in `progress.md` (2026-11-17), rules in `design.md` → Mobile layout, contract in `GEMINI.md` → Layout mode.
- [x] Layout mode, tokens, lite tier, no cursor or rail on phones; nav and Directory fitted (Directory = the phone's navigation)
- [x] Hero, Works carousel (swipe, playing centre tile, caption), detail view (stacked, 4:5 reels, swipe, sound inside the tap), All Works
- [x] Stills row, stills viewer (swipe), All Stills; page held still under open viewers
- [x] Runway + Contact (form in the page's flow after the runway, Email opens the mail app), About (free scroll, stacked parts), the end
- [x] Landscape phones and tablets, notch and home bar, press states instead of sticky hovers
- [x] `main` merged in up to `f80e9ff` (2026-12-26: intro, captions and counter, strip posters, scroll cue, privacy sheet, runway changes) and each fitted to phones
- [x] Contact and About redone after Najah's look (2026-12-26): field underlines back, links as rows with their addresses, the form holds before the wipe; slate without the gaps, bigger headline, two-line Experience rows, skill details clear of the Directory bar
- [ ] Najah: try it on a real iPhone and an Android phone, from the Instagram in-app browser too (link from the pushed branch's preview build, or `npm run dev -- --host` on the same Wi-Fi): the hero fly-through, a video with sound, swiping the carousel and the viewers, typing in the form with the keyboard up, the About wipe. Headless Chrome can't show real touch momentum, iOS Safari's toolbars or the keyboard
- [ ] Najah: decide whether to merge `mobile-version` into `main` (that deploys it). Now after Phase 13
- [ ] Smaller hover previews (from 10.12): the silent loops are 1280 px on the long side (avg 1.4 MB, largest 2.7 MB, 50 MB for 36). Try 960 (~0.5 MB less each): on desktop the saving per hover isn't noticeable (Najah, 2026-11-03), on phones (smaller tiles, mobile data) it would be. Compare the look on a sharp screen first; re-encode and re-upload all previews
