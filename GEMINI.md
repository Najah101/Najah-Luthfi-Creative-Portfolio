# Najah Luthfi — Creative Portfolio

## Project

Hand-built, animation-heavy single-page portfolio for Najah Luthfi, filmmaker and photographer. It exists to win client work and to sit on Najah's CV/GitHub, so the code and the commit history are part of the deliverable. Design quality outranks feature count and speed: the bar is Awwwards Site-of-the-Day. If a choice trades polish for convenience, choose polish and flag the tradeoff.

- **Core loop:** a visitor scrolls the story, opens videos and stills in full-screen detail, reaches the contact form, and ends on the About section as the closing scene.
- **Built:** nav, scroll rail, directory, hero, videos (carousel, or a film list and reels row on the mobile layout; view-all mosaic, detail overlay), fit band, stills (preview row, view-all moodboard, viewer), contact (typographic runway, mad-libs form wired to Formspree), About (slate, scenes, experience, skills graph, the End), custom cursor, WebGL background, 404 page. Mobile layout for phones and tablets (branch `mobile-version`, Najah 2026-11-17).
- **v1 =** everything built + real content everywhere + deployed.
- **Out of scope for v1:** CMS, accounts, analytics, blog, i18n.

## Platform roadmap

Web only, desktop first. Phones and tablets get the mobile layout (`shared/layout/layout-mode.js`): the same story with touch-native interactions, not a separate site. It is one layout, not a set of breakpoints: within it, only portrait vs landscape changes composition. Do not add further breakpoints speculatively.

## Stack

- **Language:** JavaScript (ES modules), HTML, CSS. Small codebase; no TypeScript.
- **Frontend:** vanilla JS, no UI framework. Plain CSS scoped per section.
- **Animation:** GSAP (ScrollTrigger, Flip); Lenis smooth scroll driven by `gsap.ticker`; WebGL only where DOM/CSS genuinely cannot do it, as raw full-screen fragment shaders through `shared/effects/fullscreen-shader.js` (no Three.js); lottie-web (light SVG player) for animations Najah makes in After Effects (the nav mark).
- **Build:** Vite (`npm run dev`, `npm run build`).
- **Backend / database / auth:** none. Static site; content lives in the repo.
- **Contact form:** Formspree. No server to maintain.
- **Hosting:** Cloudflare Workers (static assets only, `wrangler.jsonc`), deployed from GitHub `main` by Workers Builds. Domain `najahluthfi.com` on Cloudflare DNS.
- **Video and stills media:** Cloudflare R2 behind a custom domain. `*.mp4` and the encoded stills (`media/`) are gitignored and never committed, with two exceptions: the hero intro, `resources/intro/intro-stacked-alpha.mp4` (656 KB), and About's liquid logo for phones and Safari, `resources/logo/*-stacked.mp4` (181 KB the pair; Najah, 2027-01-01), ship with the site because WebGL can only read a same-origin video's pixels (R2 sends no CORS headers; Najah, 2026-11-24). Other images (posters, logos, icons) live in `/public` or `/resources`.

## Agent ownership

- **Gemini (Antigravity):** leads the view layer: sections, components, styling, animation, design-token usage.
- **Claude Code Opus:** leads the Formspree integration, the content data layer, build/deploy (Cloudflare Workers, R2), performance, architecture and hard debugging.
- Either agent may work in any layer when needed. Note it in `progress.md` in one line. Ownership sets who leads, not who is forbidden.

## API / data contract

Single source of truth. Update this section before changing any shape in code.

**Content entities** (in `/shared/content/`; sections import the arrays and render their own markup):
- `Project` (video), in `projects.js`: `{ id: string /*slug; also names its media files*/, title: string, year: number|null, role: string|null /*what Najah did, e.g. 'Director, Editor'*/, tools: string[] /*software, shown in the detail view*/, description: string|null /*1–2 sentences for the detail view*/, instagramUrl: string|null /*post or reel*/, instagramViews: number|null /*raw count, e.g. 124000; shown compact*/, durationSec: number, categories: string[] /*View All filters*/, aspect: '16:9'|'9:16', featured: boolean, videoUrl: string|null /*R2 key of the full cut, e.g. 'videos/su-leaf.mp4'; a 720p rendition of it sits beside it by name, 'videos/su-leaf-720.mp4' (no field), which the detail view plays on Save-Data or a 3G-or-worse connection, or switches to at the same moment when this one stalls mid-play (a stall over 2 s or two within 30 s), falling back to this key if it is missing*/, previewUrl: string|null /*R2 key of the silent hover loop*/, posterUrl: string|null /*site path, e.g. '/posters/su-leaf.webp'; the detail view's poster, and the tile's unless the project has a strip*/ }`. A 9:16 project whose frames were picked in the poster picker (`npm run posters`; picks in `poster-picks.json`, `{ [id]: seconds[] }`, 1 for 16:9, 3 for 9:16 left/middle/right) also has a three-frame strip, `/posters/<id>-strip.webp` beside its poster by name (no field; `stripPosterUrl(project)` in `projects.js`, null = none), which fills its tiles. Its poster is the strip's middle frame: opening the detail view flies only that frame out, leaving the side frames in the tile around an empty middle until it lands back. Without picks, the tile crops the single poster. Array order is the default display order. Up to the first 5 `featured` projects fill the carousel, with the first one centered. Fewer than 5 are repeated whole to fill the loop (4 featured = 8 tiles); any count from 1 to 5 works (an even tile total shifts the track half a slot to keep the first one centred). R2 keys resolve through `mediaUrl()` in `/shared/media/media-url.js` against `VITE_MEDIA_BASE_URL` (unset = the local gitignored `media/` folder, dev only). Files are made by `npm run media:encode` (see `scripts/media.mjs`).
- `reelIds`, in `projects.js`: `string[]`, ids of the 9:16 projects in the Reels row under the featured videos, in display order (mobile layout only; Najah, 2026-12-28). Unknown ids are skipped; `[]` = no row.
- `Still`, in `stills.js`: `{ id: string /*slug of its master's path in the gitignored `stills/` folder, e.g. 'cafe-pixel-stretch-1'; names its files*/, alt: string, categories: string[], featured: boolean, slides: number /*1 = a single photo; >1 = an Instagram scroll post whose master is a folder of slides (`stills/<category>/<Post>/1.jpg, 2.jpg…`, natural order), id = the folder's slug; a master loose in `stills/` itself has categories `[]` and shows only under View All's All*/ }`. Each still is served from R2 as `stills/<id>-sm.webp` (View All tile), `-md.webp` (preview row) and `-lg.webp` (detail overlay); a scroll post's slide n (1-based) as `stills/<id>-<n>-sm|md|lg.webp`. Both resolve through `stillUrl(still, size, slide = 1)` (via `mediaUrl()`); tiles show slide 1 and only the viewer pans the rest. Masters are never served. Files are made by `npm run media:stills` (see `scripts/stills.mjs`) into the gitignored `media/stills/` and uploaded by `npm run media:upload -- --pending`. `featured` stills fill the preview row in array order; View All shows every still, shuffled.
- `Experience`, in `about.js` (export `experience`): `{ id: string, org: string /*where*/, role: string /*what*/, start: number /*year*/, end: number|null /*null = present*/, link: string|null /*e.g. Instagram; null = no LINK cell*/, description: string|null /*1–2 sentences, max ~240 chars; null = row does not expand*/, works: string[] /*ids of Projects or Stills made there (a Project id is looked up first), max 2, shown as tiles in the expanded row: a project tile opens the detail view (paging through the row's project ids), a still tile shows its slide 1 at 3:4 (like the Stills row) and opens the stills viewer through `open-still-detail` (paging through the row's still ids); unknown ids are ignored; [] = no tiles*/, photo: string|null /*URL of a photo from the job (a still's encoded file, `mediaUrl('stills/<file>')`, or a 4:5 crop of a project's poster, `'/experience/<id>.webp'`, made by `npm run media:experience` from the boxes in `scripts/experience-photos.mjs`), shown beside the pointer while the row is hovered; null = no photo*/ }`. Array order is display order (Najah's choice; not strictly by date).
- `Skill`, in `about.js` (export `skills`): `{ id: string, name: string /*full name revealed on hover*/, abbr: string /*'Ae', 'Pr'…; shown when icon is null*/, icon: string|null /*path to Najah's icon in /public/skills/, e.g. '/skills/after-effects.svg'; single colour on transparent, tinted via CSS mask; null = show abbr*/, group: 'core'|'ai'|'craft' /*area of the skills graph*/, description: string|null /*capability line shown in the inspector, max ~140 chars; null = no inspector body*/, links: string[] /*ids of related skills; undirected, declare each pair on one side only; unknown ids are ignored*/ }`. Array order is the order within a group.
- `SkillArea`, in `about.js` (export `skillAreas`): `{ id: 'core'|'ai'|'craft' /*matches Skill.group*/, name: string /*hub label, e.g. 'Software'*/, icon: string|null /*path in /public/skills/, same rules as Skill.icon*/, description: string /*one line shown in the inspector*/ }`. One hub per area in the skills graph; array order is the order the hubs grow in.
- `ContactLink`, in `contact-links.js` (export `contactLinks`): `{ id: string, label: string /*shown at rest, e.g. 'Email'*/, value: string /*shown on hover, e.g. the address*/, href: string /*mailto:, tel: or https:; https opens in a new tab*/, copy: boolean /*click copies `value` instead of following `href`*/ }`. Array order is display order. Rendered by `renderLinkTiles()` in `/shared/components/link-tile.js` in Contact's grid and About's sign-off.
- `null` or `''` means "not supplied yet"; sections fall back to placeholders. Real values arrive in PLAN.md Phase 7.

**Cross-section interface** (window `CustomEvent`s; sections never import each other):
- `open-video-detail` → `detail: { item: HTMLElement, ids?: string[] }`. `ids` are the project ids the detail view's arrows (and ←/→) page through, in order, and include the item's own; missing = the featured projects in array order (the carousel). All Works passes its current filter and sort order. Closing after paging flies to a visible tile of the current project among the opening tile's siblings, or fades out. The element carries `data-project-id`, `data-title`, `data-duration`, `data-categories`, and optionally `data-year`, `data-role`, `data-tools` (comma-separated), `data-description`, `data-instagram-url` and `data-instagram-views` (missing = that detail row is hidden), and `data-aspect` (`'16:9'` or `'9:16'`; `'9:16'` makes the detail view show the video whole inside the same 16:9 frame, pillarboxed, instead of cropping it to fill; missing = 16:9). Video tiles set them all through `projectDetailData()` in `projects.js`. Dispatched by videos only; handled by the detail overlay. Stills open in their own viewer (`sections/stills/still-viewer.js`), which needs no data fields.
- `open-still-detail` → `detail: { item: HTMLElement, ids?: string[] }`. Opens the stills viewer from outside the Stills section. `item` carries `data-still-id` and an `<img>` showing that still (any size, object-fit cover, centred); the photo flies out of that image and back into it on close. `ids` are the still ids the arrows page through, including the item's own; missing = that still alone. Dispatched by About's experience works tiles; handled by stills (`initStills`).
- `viewAllStateChange` → `detail: { isOpen: boolean, id: 'works'|'stills' }`. Dispatched by both view-all overlays; consumed by nav, About's stepper and the scroll rail.
- `detailStateChange` → `detail: { isOpen: boolean, id: 'video'|'still' }`. Dispatched by the detail overlay (`video`) and the stills viewer (`still`); consumed by nav, the scroll rail, About's stepper and the stills row. Closers: `window.closeDetailOverlay` (video), `window.closeStillViewer` (still); the scroll rail picks one by `id`.
- `open-view-all` → `detail: { id: 'works'|'stills' }`. Dispatched by the scroll rail; handled by the matching view-all overlay (ignored if it's already open).
- `scrollMarks` → `detail: { owner: string, marks: [{ id: string, y: number /*document scroll px*/ }] }`. Dispatched after every ScrollTrigger refresh; each owner's latest list replaces its previous one. Consumed by the scroll rail, by the directory (hero `works` for its show point, about `end` for its hide point) by the nav (about `end`, where it comes back) and by the WebGL background (hero `sky-clear`, before which the hero's opaque sky covers it and it stops drawing; contact `stills` for its dark-to-light blend; about `about`, past which About's opaque backdrop covers it and it stops drawing). Owners and ids: videos (mobile layout only) `works-film-2`…`5` and `works-reels`, the scroll cue's stops down the film list; hero `home`, `sky-clear` (the hero starts fading), `works` (fly-through end), `works-hold-end` (the pin's end: Works holds still from `works` to here); contact `stills` (pin start), `stills-hold-end` (the pan starts: the stills row holds still until here), `runway` (where the Alabaster surface reaches the rail), `contact` (stills fully out of frame), `contact-form-hold` (the pan ends, form fully on screen), `contact-form` (pin end, after the hold on the form); about `about-wipe` (the wipe's leading right end has covered the rail's middle: the rail turns dark), `about` (the wipe has landed on the slate), `about-slate`, `about-scene-1`…`3`, `about-experience`, `about-skills`, `end` (halfway through the step onto the end: the rail turns light, the nav returns, the directory leaves), `end-stop` (the end's stop). A section runs from its mark to the next section's mark; About ends on `end-stop`.
- `heroFlight` → `detail: { progress: number /*0–1 through the hero fly-through, as drawn: after the scrub's smoothing*/ }`. Dispatched by hero on every update of its fly-through and after every ScrollTrigger refresh. Consumed by videos, which sits in the hero's pinned stack and plays its own arrival from it (fade, the centre tile growing out of the cloud, side tiles, header); the hero never animates Works itself.
- `data-cursor="LABEL"` on any element sets the custom cursor label.
- Layout mode (`/shared/layout/layout-mode.js`, imported first in `main.js`, before the perf tier): `layoutMode()` → `'desktop'|'mobile'`, `isMobileLayout()`, also set as `data-layout="desktop|mobile"` on `<html>` before any section inits. Mobile = `(max-width: 1024px), (hover: none) and (pointer: coarse)`, decided once at load; crossing the line reloads the page. `?layout=mobile|desktop` forces one (remembered in localStorage; `?layout=auto` clears it). Each section keeps its mobile rules in its own CSS under `:root[data-layout="mobile"]` and reads `isMobileLayout()` in JS; within mobile, only `@media (orientation: landscape)` changes composition. The mobile layout is `lite` by default (perf tier), has no custom cursor or scroll rail (the rail still runs for the section bar), steps About freely (no snapping), and runs the contact runway down the page instead of sideways (`sections/contact/runway-mobile.js`): nothing is pinned, the stills stick while the runway's paper slides up over them, and `#contact` follows in the page's flow in a `.contact-hold` that keeps it still on screen for 0.6 of a screen before About's wipe (let go while a form field is in use, or the keyboard's scrolling would run on into the wipe). The contact scrollMarks there are: `stills-hold-end` = the paper enters at the screen's bottom, `runway` = its edge is at the middle of the screen, `contact` = its edge is at the top, `contact-form-hold` = `contact-form` = the form's top. `/shared/layout/scroll-lock.js` holds the page still on mobile while a `detailStateChange` viewer is open. Touch paging uses `onSwipe(el, handler, { ignore })` from `/shared/components/swipe.js` (handler gets 1 = next, -1 = previous).
- Back button (`/shared/layout/back-button.js`, mobile layout only): every overlay registers with `createBackStep(close)` → `{ open(), close() }` and calls them as it opens and as it closes, however it was closed. Back then closes the top overlay, one layer at a time; with nothing open it leaves the site. The module alone writes to `history` (each step is `history.state.overlayDepth`). A new overlay must register, or Back leaves the site from it. `onSwipeDown(el, handler, { ignore })` from `/shared/components/swipe.js` closes the video detail and the stills viewer.
- Performance tier (`/shared/perf/perf-tier.js`, imported first in `main.js`): `perfTier()` → `'full'|'lite'`, also set as `data-perf="full|lite"` on `<html>` before any section inits, so CSS can read it too. Decided at load from device signals; a runtime watchdog (`initPerfTier(lenis)`) may downgrade `full` → `lite` once per visit, never back, and then dispatches `perfTierChange` → `detail: { tier: 'lite' }` and updates `data-perf`. A module that has a lite variant reads `perfTier()` at init and listens for `perfTierChange` to downgrade live. `?perf=lite|full` forces a tier (remembered in localStorage; `?perf=auto` clears it) and turns the watchdog off.
- The directory (`/shared/directory/`) navigates only through the scroll rail: `initScrollRail()` returns `goToSection(id)` (a `RAIL_MAP` id) and `openViewAll('works'|'stills')`, and `main.js` hands that object to `initDirectory(lenis, rail)`.
- The section bar (`/shared/section-bar/`, mobile layout only) stands in for the directory there: `main.js` calls `initSectionBar(lenis, rail)` instead of `initDirectory(lenis, rail)`, and it navigates through the same `rail.goToSection(id)`. It returns the directory's `{ setRaised, isInUse, box }` (all no-ops) plus `seat()` → px it covers at the bottom of the screen, 0 while it's away. It listens to `scrollMarks`, `viewAllStateChange` and `detailStateChange`. Bottom-anchored content clears it with `--section-bar-height` or `--mobile-dock-clearance`.
- The scroll cue (`/shared/scroll-cue/`) gets its neighbours from `main.js`: `initScrollCue(lenis, { rail, directory, hero })`. It uses `rail.goToMark(id)` (a `scrollMarks` id), `initDirectory()`'s `{ setRaised(isUp), isInUse(), box() }` (lift the bar while the line is out, never while someone is using it) and `initHero()`'s `{ revealed: Promise, goToWorks(event) }`. It listens to `scrollMarks`, `viewAllStateChange` and `detailStateChange`. On the mobile layout `directory` is the section bar, and the cue's line rests on its top edge (`seat()`).
- Every section exports `initX(lenis)` (the hero takes its root id first: `initHero('hero', lenis)`); `main.js` is the only caller.

**Contact form → Formspree:**
- Request: `POST https://formspree.io/f/${import.meta.env.VITE_FORMSPREE_ID}`, header `Accept: application/json`, JSON body `{ name, project, email, _gotcha }` (`_gotcha` is the honeypot, always empty for humans).
- Client validation before sending: all three fields required, email format checked.
- Success: HTTP 200 `{ ok: true }` → the form swaps in place to the confirmation, with a "Send Another" button that brings back an empty form.
- Error: 4xx/5xx `{ errors: [{ field?, message }] }`, or a network failure → an error note in the form ("Signal lost — nothing sent") with an email link as the fallback. The typed input is never lost.
- The form ID is public config, not a secret.

## Architecture invariants

- **Never break the live site.** Verify every change with `npm run build` and a dev run. Structural moves update every import path in the same commit.
- `/sections/<name>/` owns its JS and CSS. A section never edits or imports another section's files.
- `/shared/` is a stable contract (styles and tokens, nav, cursor, components, effects, content, media, detail overlay, directory, section bar, scroll rail, scroll cue). Changing it affects every section: do it deliberately and flag it in the commit and `progress.md`.
- Sections coordinate only through the interface above, never by reaching into another section's DOM or state.
- `main.js` bootstraps only: create Lenis, sync it to `gsap.ticker`, call each init. Not a catch-all.
- Global CSS = reset, tokens, type base. Everything else is scoped to its section.
- DOM/CSS first. Escalate to Canvas/WebGL only when CSS genuinely cannot do the effect.
- No offline mode or sync: static site.

## Behavioural rules and never-do list

Design against generic AI-site patterns. If a section could pass for a template, a Linear/Vercel clone or default shadcn output, redo it.

Banned unless explicitly asked:
- Purple-blue or pink-orange gradients, gradient blobs, gradient text.
- Pastel glassmorphism. Frosted glass is allowed only inside the palette (nav, `<industrial-btn>`).
- Centered hero of headline → subhead → CTA.
- Symmetric 3-column icon/title/blurb grids.
- Rounded cards with soft drop shadows as the default container.
- Fade-up-on-scroll as the only reveal. The same 20px slide with `ease-out` everywhere is the clearest "AI built this" tell.
- Poppins or any geometric sans as the display font. Emoji as bullets or markers.
- Hover states that are only `scale(1.05)` or an opacity change.
- Even, predictable whitespace rhythm across sections.

Required:
- Compose on purpose: symmetric and asymmetric layouts are both fine (Najah, 2026-10-09). Off-center focal points, bleed and overlap are tools to reach for, not requirements.
- Choose each animation's easing and duration for what it does, from a small set of role-based curves. Never one default for everything.
- Considered imperfection: cursor and mouse-reactive behaviour beyond basic parallax, transitions that surprise.
- Dramatic type contrast. The display serif runs at editorial scale.
- When unsure between safe and distinctive, pick distinctive and let Najah pull it back.

Never:
- Hide the system cursor (`cursor: none`). The custom cursor trails the native one.
- Commit `.mp4` or other large media to git (the hero intro and the liquid logo above are the only exceptions).
- Write or append to files with PowerShell `echo >>` or `>` redirection (UTF-16 corrupts UTF-8 files). Use editor tools.

## Design

Rules are in `design.md`. Values are in `design-tokens.css`. Never hardcode a value that has a token. If a token is missing, flag it in `progress.md`. Do not invent it.

## Code standards

- Name files and functions by what they do. Never "v2", "new" or "final".
- Comment why, not what: easing choices, shader math, scroll-trigger math.
- No duplicated logic. Extract it and reuse it. No inline style reused more than once.
- Conventional commits: `type(scope): summary` with `feat|fix|style|refactor|perf|chore|docs`. Scope = section or shared module.
- Commit at meaningful checkpoints. One concern per commit. Push regularly.
- Say so before committing anything experimental or throwaway.

## Organisation rules

- One folder per section or feature, with isolated internals.
- Shared code lives in `/shared/`. No cross-feature reaching into internal state.
- No giant index or catch-all files. No duplicated code.
- `WAYFINDER.md` is the code index: update it in the same task as any file you add, move or rename.

## Session protocol

1. At session start, read `GEMINI.md`, `PLAN.md` and every `LEARNED:` line in `progress.md`. Do not repeat a logged mistake.
2. Before touching existing code, find the owning file in `WAYFINDER.md`. Do not grep blindly.
3. After each meaningful task, append to `progress.md`, tick the `PLAN.md` checklist and update `WAYFINDER.md`.
4. When context is nearly full, say so and suggest a clean stopping point.
5. At session end, give 1–3 concrete next moves.

This file is law, not a log. It changes only when the stack, contract or a rule changes.

## Review policy

Opus reviews only: contract changes, architecture-invariant changes, before any deploy or release, or on request.
