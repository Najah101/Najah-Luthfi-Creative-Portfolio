STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

## Phase 0: Project docs restructure (done)

- [x] Rewrite `GEMINI.md` as the constitution (stack, ownership, contract, invariants, rules)
- [x] Add `design.md`, `design-tokens.css` (not wired yet), `progress.md`
- [x] Migrate the `LEARNINGS.md` lessons to `LEARNED:` lines in `progress.md`; delete `LEARNINGS.md`
- [x] Rewrite `WAYFINDER.md` against the real file tree
- [x] Najah reviews and approves → commit `docs: restructure agent docs around GEMINI.md constitution`

## Phase 1: Token consolidation and recolour [G]

Goal: every design value comes from `design-tokens.css`. The only intended visual change is Tomato Jam #BB342F → Brown Red #A32D29.
- [x] Wire `design-tokens.css` in through `global.css`. Map or remove the legacy names in `shared/styles/tokens.css` (`--color-tomato-jam`, `--color-carbon-black`, `--color-black`, `--color-white`) so nothing references a missing variable
- [~] Replace the hardcoded hex values in `/shared` and `/sections` with tokens. That includes `rgba(187, 52, 47, …)`, which is the old red. Flag any colour outside the palette (`#FFFFFF`, `#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A`) in progress.md and don't guess a replacement
- [x] Apply the Brown Red recolour. Najah checks the red against the dark and Alabaster surfaces before it's committed
- [~] Replace hardcoded `font-family`, font sizes, easings and radii with tokens where an exact token exists
- [~] Remove the soft drop shadows (`0 4px 20px rgba(0,0,0,.06)`, `0 4px 16px …`, `0 12px 32px …`) and the red glow `0 8px 40px rgba(187,52,47,.25)`. The glass edge on nav/industrial-btn (`--glass-edge`) stays
- [x] Remove the off-token radii (`6px`, `3.5px`, `2.5px`) so those corners go square (`--radius-none`)
- [x] Remove Abril Fatface, Barlow Condensed and Montserrat from the Google Fonts `<link>` (checked 2026-09-26: they appear only in that link)

**Phase 1 leftovers (found 2026-09-26 by Opus; `[~]` = partial):**
- [ ] `sections/contact/contact.css` ~L453 still has `box-shadow: 0 4px 20px rgba(0,0,0,.06)` (decided: remove)
- [ ] ~30 hardcoded `#141414` / `#E6E8E6` (and `rgba(20,20,20,…)`) in `contact.css`, `industrial-btn.css`, `cursor.css` → tokens / `color-mix`
- [ ] Radii `2px`, `4px`, `50px` hardcoded in industrial-btn, contact, stills, view-all-stills, view-all → `--radius-*`
- [ ] **Remove the hero title hover reveal completely** (Najah, 2026-09-26). Hovering "NAJAH LUTHFI" currently shows `obsession is going to beat talent every time.png` through a circular mask and turns the cursor into a circle. Remove:
  - `index.html` ~L88–90: the `.hero-mask-container` div and its `.hero-image-hover` img
  - `hero.js`: the `mouseenter`/`mouseleave` block (~L59–80, including the commented-out click handler), the `maskX`/`maskY` vars, the mask-tracking block inside `animate()` (~L102–122), and the `is-hovering`/`is-revealed`/`is-hovering-text` class handling in the ScrollTrigger `onUpdate` (~L143–151)
  - `hero.css`: `@property --mask-radius` / `--mask-edge`, the `.hero-mask-container` and `.hero-image-hover` rules, and the `.is-hovering` / `.is-revealed` states
  - **Keep:** the `.hero-text-hit-area` wrapper and the title `<img>` (the scroll fly-through scales the wrapper at ~L162), the shared `mousemove` listener and `mouseX`/`mouseY` (they drive the cloud parallax), and `is-hovering-text` in `cursor.css`/`cursor.js` (generic cursor state; delete it only if nothing else sets it after this change)
  - Check afterwards: the title still scales on scroll, the clouds still follow the mouse, and the cursor stays normal over the title
- [ ] Off-palette `#ffffff` in `nav.css` and `cursor.css`, plus the others flagged in progress.md: Najah decides per colour

## Phase 2: Structural cleanup [O] (done 2026-09-26)

- [x] Move the detail overlay out of `sections/videos/view-all.js` into `/shared/detail-overlay/` (JS + CSS), keeping the `open-video-detail` contract identical
- [x] Move content into `/shared/content/` (`projects.js`, `stills.js`) using the `Project`/`Still` shapes from GEMINI.md. Sections render from that data instead of hardcoded `index.html` attributes and inline arrays
- [x] Delete `shared/effects/HalftoneText.js`. Check whether `view-all-stills.js` actually needs Three.js; drop it if it's unused (it's used for the `#stills-grid-bg` shader, so it stays)
- [x] Rename the package from `temp-vite` to a real name

## Phase 3: Contact form [O, G for states]

- [ ] Najah creates the Formspree form and gives the ID. Store it as `VITE_FORMSPREE_ID` in `.env.local` and in the Netlify env
- [ ] Propose success, error, sending and validation states in the existing style → Najah approves → build
- [ ] Integrate following the GEMINI.md contract. The radial wipe plays only on success

## Phase 4: Missing states [G]

Propose first, build after approval, in the same style.
- [ ] 404 page
- [ ] Video failed to load / still failed to load
- [ ] A filter with zero results in both view-all overlays

## Phase 5: Media pipeline [O]

- [ ] R2 bucket + custom domain. Upload the videos and generate posters
- [ ] Wire `videoUrl`/`posterUrl` from `/shared/content/`. Pause and unload videos when they're off-screen

## Phase 6: About section [blocked: planned together with Najah]

- [ ] Planning session with Najah. No proposal or build before then

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [ ] Netlify site linked to GitHub `main`; env vars set
- [ ] Opus pre-release review: performance (WebGL, video), console errors, broken links, meta and OG tags
- [ ] Deploy

## UI deviations

Places where the built site conflicts with the rules. Each one needs a decision from Najah.

1. **Nav:** the old rule described a nav that morphs into a floating pill as you scroll. The built nav is a fixed full-width frosted bar (a deliberate pivot on 2026-09-19). GEMINI.md now matches what's built.
2. **Accent red:** the site renders #BB342F, but the chosen palette is #A32D29. Fixed in Phase 1.
3. **Off-palette colours:** `#FFFFFF`, `#000000`, `#FFDE00`, `#F4F5F4`, `#1A1A1A` appear in the CSS. Phase 1 flags each one.
4. **Soft drop shadows:** `0 4px 20px rgba(0,0,0,.06)`, `0 4px 16px …`, `0 12px 32px …` and a red glow `0 8px 40px rgba(187,52,47,.25)`. **Decided 2026-09-26: remove** (Phase 1).
5. **Radii:** `6px`, `3.5px` and `2.5px` don't match any token. **Decided 2026-09-26: remove** (square corners, Phase 1).

## Open questions

- About section: content, structure, interactions (to be planned together).
- Formspree account and form ID.
- R2 custom domain name (e.g. `media.najahluthfi.com`).
- ~~CLAUDE.md import case~~: resolved 2026-09-26, CLAUDE.md now imports `@GEMINI.md`.
