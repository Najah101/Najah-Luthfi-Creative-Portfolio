# Design

Values live in `design-tokens.css`. This file only describes how to use them. The non-negotiable rules (banned patterns, required patterns) are in `GEMINI.md`.

## UI source

The source is the **built site itself**. There is no external design file. Supporting references: `/wireframes/`, and `/reference images/` (local only, gitignored).

Screens and states it covers:
- **Nav:** full-width bar with a downward-fading frosted gradient. Its logo turns into a red close button whenever an overlay is open.
- **Hero:** pinned deep-parallax fly-through of cloud layers and mouse parallax.
- **Videos:** 5-item looping 3D carousel with magnetic arrows.
- **Videos View All:** full-screen infinite drag-to-pan mosaic with category filters.
- **Detail overlay:** full-screen Flip flight from any video, with its details.
- **Stills viewer:** stills have no details, so they open in their own viewer: the photo uncrops from its tile to the whole frame at its own ratio, with crop marks riding its corners.
- **Stills:** horizontal preview row.
- **Stills View All:** infinite 2D draggable moodboard with inertia and filter pills.
- **Contact runway:** horizontal pin-scroll from dark to Alabaster. Four typographic beats, a scroll-drawn accent wave, and word underlines. Sunlight through a French window falls across the grained paper, travels with the camera and lands its middle four panes on the contact tiles; the words and tiles cast shadows only where the light hits.
- **Contact:** split layout, 40/60 in the form's favour. On the left, a 2×2 grid of links with corner markers. On the right, the mad-libs sentence form. On success, the sentence slides down out of view and the confirmation drops in from above in its place, with a Send Another button that slides both back up.
- **Custom cursor:** trails the native cursor and shows context labels (VIEW, DRAG, SEND…) and arrow states.
- **Background:** full-screen WebGL "liquid mercury" shader behind everything.

Not covered yet (see PLAN.md): the About section (to be planned with Najah), form success/error states, and 404. New states are proposed in the existing style and approved before they are built.

## Layout principles

- **Editorial, not app.** Pages read like a magazine spread or a film title sequence. Layouts are asymmetric, focal points sit off-center, and elements bleed off the edges or overlap.
- **Vary the section rhythm on purpose.** Sections differ in height, density and how they enter. Pinned, horizontal and full-screen overlay sections break up the vertical scroll.
- **Dark by default, light on purpose.** Cod Gray is the base. Alabaster is the one light surface and is used as a deliberate scene change (the contact runway), never as a random card background.
- **Camera logic.** When the page reads as a physical surface (the runway), everything moves 1:1 with the camera. Parallax is reserved for scenes with real depth (the hero).
- **Sharp corners.** Radii are small or zero. Round shapes are only for the cursor and small controls. Soft rounded cards are banned.

## Typography

- The **display serif** does the heavy lifting at editorial scale. Size contrast between display and body is dramatic. Scale single words within a line (for example a tiny "small", an oversized "BIG") to carry meaning.
- **Body sans** is for reading text and UI copy only.
- **Mono** is for metadata, labels, filter pills, bracketed section markers and cursor labels. Usually uppercase, with open tracking.
- Libre Baskerville has deep descenders. Masked reveals need extra bottom padding so they don't clip.

## Colour usage

- The red accent is for intent and emphasis: underlines, the accent wave, hover states and the close button. It is never used for large fills.
- Gold is rare: a highlight, not a second accent.
- Frosted glass stays within the palette and is always tested against the real content behind it.

## Components

- **`<industrial-btn>`** is the only button. It's a web component with frosted glass, an animated SVG and a cursor-tracking ripple. Don't build ad-hoc buttons.
- **Custom cursor:** set labels with `data-cursor`. Any overlay that closes must reset the cursor state.
- **Detail overlay:** the full-screen viewer for videos. Open it with the `open-video-detail` event. Pages through videos with the same arrows, counter and filmstrip slide as the stills viewer (`shared/components/viewer-nav.js`), the slide clipped to the video frame because the info column sits beside it.
- **Stills viewer:** `openStill(tile)` from `sections/stills/still-viewer.js`. Photos only ever scale uniformly and fit inside the viewport, at any ratio.
- **Empty filter note:** `createEmptyNote(root, { text, action, onAction })` from `shared/components/empty-note.js`. When a filter leaves no tiles, the grid stays empty and one mono line rises in at the centre (NO TAKES MATCH / NO FRAMES MATCH) with its way back under it (Works: a copy of the header's CLEAR ALL (n); Stills: SHOW ALL). Never fall back to showing everything.
- **Video failure:** a full cut that fails to load keeps its poster and gets a SIGNAL LOST slate tag in the frame's lower-left corner (red edge, Cod Gray 80%), controls off.
- **Inline inputs:** fixed `ch`-width text inputs inside a sentence. The sentence layout never reflows while typing.

## Interaction and motion

- Nearly every element reacts: to scroll, the pointer, or both. Motion never costs frame rate. Profile anything WebGL-heavy.
- Each animation has its own curve and duration. Curves come from the tokens (CSS) or are chosen per animation (GSAP).
- Reveals vary: mask wipes, circular reveals, trim-path draws, Flip flights, staggered grid sweeps. Never uniform fade-ups.
- Staggers follow on-screen position, not DOM order.
- Overlays close with their X or Escape; Escape closes only the top layer. Closing restores the scroll position and the cursor state.
