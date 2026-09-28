# Najah Luthfi — Creative Portfolio: Full Project Overview

> A custom-built, animation-heavy creative portfolio site for a filmmaker/photographer, designed to rival Awwwards-level work. No templates, no frameworks beyond Vite — every interaction, layout, and animation hand-authored.

---

## At a Glance

| Metric | Value |
|---|---|
| **Repo** | [github.com/Najah101/Najah-Luthfi-Creative-Portfolio](https://github.com/Najah101/Najah-Luthfi-Creative-Portfolio) |
| **Tech Stack** | Vanilla JS · HTML · CSS · Vite · GSAP (ScrollTrigger + Flip) · Lenis · Three.js |
| **Total Lines of Code** | **~5,750** (2,375 JS · 1,643 CSS · ~1,730 HTML) |
| **Source Files** | 24 hand-written files across 9 directories |
| **Git Commits** | **58 commits**, single branch (`main`), all conventional commits |
| **Development Period** | 16 Sep 2026 → 21 Sep 2026 (6 days) |
| **Author** | Najah Luthfi (sole contributor) |

---

## Technology Stack & Dependencies

```json
// package.json
{
  "devDependencies": { "vite": "^8.3.0" },
  "dependencies": {
    "gsap": "^3.15.0",     // Animation engine — timeline, ScrollTrigger, Flip
    "lenis": "^1.3.26",    // Smooth scroll with inertia
    "three": "^0.186.0"    // WebGL — interactive background shader
  }
}
```

**No UI framework** (no React, Vue, Svelte). Pure vanilla JavaScript with ES modules, bundled by Vite. Every component, animation, and interaction is written from scratch.

### Key Libraries & What They Do

| Library | Role in This Project |
|---|---|
| **GSAP + ScrollTrigger** | Scroll-driven pinning, parallax, horizontal pin-scroll runway, timeline sequencing |
| **GSAP Flip** | Layout animation for grid filtering, project detail overlays, aspect ratio morphing |
| **Lenis** | Buttery smooth scroll with momentum, synced to GSAP's ticker for frame-perfect coordination |
| **Three.js** | Full-screen WebGL "Liquid Mercury" interactive background shader with scroll-driven theme interpolation |

---

## Architecture & File Structure

The codebase follows a **strict section-isolated architecture** designed for parallel agent development. Each site section is self-contained with its own JS + CSS, and shared utilities live in a separate `/shared/` directory.

```
Najah-Luthfi-Creative-Portfolio/
│
├── index.html                    # Single-page entry — all sections inlined
├── main.js                       # App bootstrap — Lenis, GSAP, section init
├── package.json                  # Vite + GSAP + Lenis + Three.js
├── vite.config.js                # Standard Vite vanilla config
│
├── shared/                       # Cross-section shared code
│   ├── styles/
│   │   ├── tokens.css            # Design system — palette, typography, spacing
│   │   ├── reset.css             # CSS reset
│   │   └── global.css            # Global body/typography rules
│   ├── nav/
│   │   ├── nav.js                # Navigation logic + close button morph
│   │   └── nav.css               # Frosted glass bar, grid layout
│   ├── cursor/
│   │   ├── cursor.js             # Custom tracking cursor with state machine
│   │   └── cursor.css            # Cursor visual states (arrows, text, circle)
│   ├── effects/
│   │   ├── interactive-bg.js     # Three.js Liquid Mercury WebGL shader
│   │   └── HalftoneText.js       # [DEAD CODE] Legacy Canvas halftone — kept for reference
│   └── components/
│       ├── industrial-btn.js     # <industrial-btn> Web Component
│       └── industrial-btn.css    # Frosted glass button with SVG + ripple
│
├── sections/                     # One folder per site section
│   ├── hero/
│   │   ├── hero.js               # Fly-through parallax, mouse tracking, title wipe
│   │   └── hero.css              # Parallax layers, mask transitions
│   ├── videos/
│   │   ├── videos.js             # 3D looping carousel with magnetic arrows
│   │   ├── videos.css            # Carousel layout and perspective
│   │   ├── view-all.js           # Full-screen infinite draggable mosaic grid
│   │   └── view-all.css          # Mosaic tiles, vignette, category filters
│   ├── stills/
│   │   ├── stills.js             # Horizontal scroll preview row + Flip overlay
│   │   ├── stills.css            # Preview row layout
│   │   ├── view-all-stills.js    # Infinite 2D wrapping grid with inertia physics
│   │   └── view-all-stills.css   # Grid items, filter pills
│   └── contact/
│       ├── contact.js            # Horizontal pin-scroll runway + mad libs form
│       └── contact.css           # Typographic layout, accent curve, form grid
│
├── public/                       # Static assets (favicon, icon sprite)
│   ├── favicon.svg
│   ├── icons.svg
│   └── stills/                   # Photography images
│
├── resources/                    # Logos, brand assets
├── projects/                     # Video project media
├── works/                        # Additional work assets
│
├── WAYFINDER.md                  # Live code index — "find anything in 10 seconds"
├── LEARNINGS.md                  # Session-over-session knowledge base (143 lines)
├── PLAN.md                       # Current design plan (living document)
├── CHECKLIST.md                  # Outstanding tasks & polish items
└── GEMINI.md                     # Agent rules & design system spec
```

---

## Design System

Defined in [`tokens.css`](file:///c:/Coding/Najah Luthfi Creative Portfolio/shared/styles/tokens.css) and enforced across all sections:

### Color Palette

| Name | Hex | Usage |
|---|---|---|
| **Cod Gray** | `#141414` | Primary background, deep blacks |
| **Dust Grey** | `#CED0CE` | Secondary text, muted UI |
| **Alabaster Grey** | `#E6E8E6` | Light backgrounds (contact runway), primary text on dark |
| **Tomato Jam** | `#BB342F` | **Main accent** — nav hover, underlines, accent curve, submit wipe |
| **Bright Gold** | `#FBDE23` | Highlight accent (sparingly used) |

### Typography

| Role | Font | Style |
|---|---|---|
| **Display / Headings** | Libre Baskerville | Serif — used at dramatic editorial scale |
| **Body / UI** | Inter | Clean geometric sans for readability |
| **Special** | Abril Fatface, Barlow Condensed, Space Mono | Used in specific interactive elements |

---

## Section-by-Section Breakdown

### 1. Hero — [`hero.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/hero/hero.js) (8,419 bytes)

A full-viewport immersive landing with three layered systems running simultaneously:

- **Deep Parallax Fly-Through**: ScrollTrigger pins the hero and scales/blurs/fades cloud layers based on z-depth, simulating flying through a scene
- **Mouse-Reactive Parallax**: Clouds track inverse to cursor position using `gsap.set()` for `x`/`y` transforms — deliberately decoupled from ScrollTrigger's `scale` to avoid animation conflicts
- **Title Hover Wipe**: A CSS `mask-image` circular reveal transitions between two title states. Disabled during active scrolling via `.is-scrolling` class and `pointer-events: none`
- **`<industrial-btn>` Web Component**: Custom element with frosted glass, animated SVG borders, and mouse-tracking ripple injection

### 2. Videos — [`videos.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/videos/videos.js) + [`view-all.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/videos/view-all.js) (20,108 bytes combined)

Two distinct views:

- **3D Carousel**: 5-item looping carousel with CSS 3D perspective transforms. Center item click dispatches `open-video-detail` CustomEvent. Magnetic cursor arrows integrated into the global cursor system
- **View All Mosaic**: Full-screen **infinite looping drag-to-pan grid** (8×8 oversized mosaic). Uses `gsap.utils.wrap` on coordinates for seamless wrapping. Category filtering with staggered out/in animations. GSAP Flip-powered project detail overlays with native `<video>` integration

### 3. Stills — [`stills.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/stills/stills.js) + [`view-all-stills.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/stills/view-all-stills.js) (27,004 bytes combined)

- **Preview Row**: Native horizontal scrolling strip of 3:4 photography. Click opens GSAP Flip detail overlay
- **View All Grid**: **2D infinite wrapping draggable grid** with custom inertia physics (velocity, friction, elastic bounds). Elements dynamically sorted by screen X/Y position before GSAP stagger calculations. Category + aspect ratio filtering with overlapping transition animations. SVG motion blur filter during drag

### 4. Contact & Typographic Runway — [`contact.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/sections/contact/contact.js) (13,636 bytes)

The most complex single section — a **horizontal pin-scroll runway** that transitions from the dark Stills section onto an expansive Alabaster Grey editorial canvas:

- **Kinetic Typography**: Four editorial "beats" of Libre Baskerville display text at dramatic scale, with alternating top/bottom positioning and 75% overlap (calculated dynamically via `offsetWidth` after `document.fonts.ready`)
- **Mask Reveals**: Each text block wrapped in `.mask-box` with `overflow: hidden` + `translateY(125%)`, animated once on scroll entry. Extra padding for descenders ('j', 'p')
- **Scroll-Interactive Underlines**: Red `scaleX()` trim-lines on specific words ("small,", "BIG", "talk to me") triggered when the word's bounding rect fully enters the viewport
- **Dynamic Accent Curve**: A scroll-scrubbed cubic Bézier SVG path in Tomato Jam that weaves through the empty spaces between text beats with real-time `strokeDashoffset` trim animation, drawing tip pinned at 75% screen width
- **Mad Libs Form**: 50/50 split layout — 2×2 contact link grid (left) + inline typographic form with `ch`-unit-sized `<input>` fields (right). on success the sentence swaps in place to the confirmation, with a Send Another button

### 5. Navigation — [`nav.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/shared/nav/nav.js)

Full-width bar with CSS Grid (`1fr auto 1fr`). Logo morphs into an animated Tomato Jam close button (`.is-close-btn`) when any overlay is open. Frosted glass gradient via `mask-image: linear-gradient`.

### 6. Custom Cursor — [`cursor.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/shared/cursor/cursor.js)

Global custom cursor with a **state machine** — morphs between: default triangle, text labels ("DRAG", "VIEW"), directional arrows (carousel navigation), and hover circle. Frame-rate-independent lerp using `gsap.ticker.deltaRatio()`. OS cursor always remains visible (never hidden).

### 7. Interactive Background — [`interactive-bg.js`](file:///c:/Coding/Najah Luthfi Creative Portfolio/shared/effects/interactive-bg.js)

Full-screen Three.js WebGL canvas running a **Liquid Mercury** shader. A single `uTheme` scalar uniform interpolates color themes as the user scrolls between sections, shifting the GPU-side color mixing without per-frame CPU overhead.

---

## Key Engineering Patterns

### 1. Section Isolation
Each section folder is fully self-contained — JS, CSS, and internal state. Sections communicate only through:
- **CustomEvents** (e.g., `open-video-detail`, `close-overlay`)
- **Shared interfaces** in `/shared/` (cursor state, nav state)

### 2. Scroll Architecture
Lenis handles smooth scrolling and syncs with GSAP's ticker via `gsap.ticker.add()`. ScrollTrigger manages all pinning, horizontal scrubbing, and parallax. The refresh is deferred 100ms after all sections initialize to ensure correct measurements.

### 3. Infinite Grid Physics
Both the Videos and Stills "View All" grids implement custom infinite panning:
- Velocity tracking + friction deceleration + elastic bounds
- `gsap.utils.wrap()` on tile coordinates for seamless looping
- Dynamically cloned DOM elements at wrap boundaries
- Elements sorted by live screen position before stagger calculations

### 4. Web Component
`<industrial-btn>` is a true custom element (`HTMLElement` subclass) encapsulating complex HTML (animated SVG borders, frosted glass, mouse-tracking ripple effect) — avoiding repetitive markup in the main HTML.

### 5. Performance Discipline
- CSS `mask-image` + `background-clip` over Canvas/WebGL wherever visually equivalent
- `will-change: transform` and `backface-visibility: hidden` on parallax layers
- GPU-accelerated `scaleX()` for underline animations instead of SVG dash arrays
- Single `uTheme` uniform for shader theme interpolation (GPU-side color mixing)
- `gsap.ticker.deltaRatio()` for frame-rate-independent animations

---

## Git History & Commit Discipline

All **58 commits** follow [Conventional Commits](https://www.conventionalcommits.org/) with scoped types:

```
type(scope): summary
```

### Commit Type Distribution

| Type | Count | Description |
|---|---|---|
| `feat` | 32 | New features and sections |
| `fix` | 11 | Bug fixes (interaction, visual, pointer-events) |
| `style` | 6 | Visual refinements without logic changes |
| `docs` | 3 | WAYFINDER, LEARNINGS updates |
| `chore` | 3 | Assets, checklist, tooling |
| `refactor` | 1 | Architecture restructure |
| `perf` | 1 | Performance optimization |

### Commit Timeline (chronological, condensed)

```
Day 1 (Sep 16) — Foundation
  80a1770  Initial commit: Add project documentation and initial assets
  e071d86  feat(setup): initialize Vite, GSAP, Lenis, and architecture
  dd111fb  feat(hero,videos): add Three.js parallax, interactive dither shader
  7a4ebb8  refactor(hero): remove dither shader and apply global CSS background

Day 2 (Sep 19) — Hero + Nav + Cursor
  a9298ba  fix(scroll): correct lenis gsap integration and overflow
  7d0eca3  feat(nav): add morphing frosted glass nav bar
  9f06920  feat: setup initial styles, sections, and add favicon
  2eae18f  feat(hero): implement custom tracking cursor
  68ccb82  feat(nav, cursor): refine cursor geometry/offset
  ...through 15 more commits refining hero interactions,
     title hover wipe, frosted glass buttons, nav redesign...

Day 3 (Sep 19) — Videos Section
  32b7463  feat(videos): integrate global custom cursor, motion blur
  25952e6  feat(videos): add GSAP Flip category filtering
  f53e464  feat(videos): add morphing Aspect Ratio filter
  b18e576  feat(videos): add GSAP Flip project detail overlay
  20b783b  feat(videos): open project detail overlay from center carousel

Day 4 (Sep 20) — Stills + WebGL Background
  d8bb19f  feat(bg): interactive works page bg
  cadce8d  feat(stills): selected stills page
  5ad44e4  feat(stills): functional WebGL 3D tunnel (before CSS migration)
  3bb78a3  feat(stills): view all
  86a245f  feat(stills): finalize view all infinite grid with filters
  ...through 5 more fixes for cursor states, filter pills, drag UX...

Day 5 (Sep 21) — Videos Infinite Grid + Contact Runway
  10a6d1b  feat(videos): refactor View All to infinite looping grid
  ef2158b  feat(contact): typographic runway with scroll-interactive underlines
  19b0201  feat(contact): smooth runway accent wave with zero text collisions
  1b33327  feat(contact): split layout, fixed-width inline inputs, form grid
```

### Notable Commit Patterns

- **Iterative refinement**: The hero alone went through ~20 commits — from WebGL dither shader → CSS mask pivot → DOM parallax → title wipe → button component → cursor integration. Each commit captures a meaningful design decision, not a micro-edit.
- **Deliberate scrapping**: Multiple commits document pivots where complex approaches (Three.js 3D card stack, Canvas halftone, WebGL dither) were intentionally replaced with simpler DOM/CSS solutions after evaluating the tradeoff.
- **Clean, scoped commits**: No commit touches multiple unrelated sections. A hero fix and a video feature are always separate commits.

---

## Engineering Documentation

The project maintains three living documents beyond the code:

### [`WAYFINDER.md`](file:///c:/Coding/Najah Luthfi Creative Portfolio/WAYFINDER.md) — Code Index
A pointer map into the codebase: what lives where, what function to look for, and what's dead code. Updated as part of every task's definition of "done."

### [`LEARNINGS.md`](file:///c:/Coding/Najah Luthfi Creative Portfolio/LEARNINGS.md) — Knowledge Base (143 lines)
Session-over-session lessons library. Not a diary — only mistakes that could recur, actual bugs + fixes, and non-obvious time sinks. Examples:
- "Prefer DOM/CSS over WebGL/Canvas when it achieves the same result"
- "DOM-based parallax layers need headroom — oversize beyond viewport"
- "Never use `echo >>` in PowerShell to append to markdown files — UTF-16 null byte corruption"

### [`GEMINI.md`](file:///c:/Coding/Najah Luthfi Creative Portfolio/GEMINI.md) — Agent Rules
Design system enforcement, anti-pattern list (things that look "AI-generated"), code standards, multi-agent coordination protocol, and commit conventions.

---

## What Makes This Project CV-Worthy

1. **No frameworks, no templates** — every pixel of interaction is hand-authored in vanilla JS/CSS
2. **Production-grade animation engineering** — GSAP ScrollTrigger + Flip + Lenis + Three.js working in concert, with frame-rate-independent physics and GPU-aware performance decisions
3. **Deliberate architectural discipline** — section isolation, shared interfaces, CustomEvent communication, Web Components
4. **Clean, conventional git history** — 58 scoped commits documenting real design iteration, including intentional pivots and scrapped approaches
5. **Engineering documentation as a first-class artifact** — WAYFINDER, LEARNINGS, and GEMINI files show systematic thinking, not just coding
6. **Design system rigor** — a 5-color palette, 2-font type system, and explicit anti-pattern rules enforced across every section
7. **Complex custom interactions** — infinite wrapping physics grids, scroll-scrubbed Bézier curves, dynamic mask reveals, WebGL shader theme interpolation — all from scratch
