# Design

Values live in `design-tokens.css`. This file only describes how to use them. The non-negotiable rules (banned patterns, required patterns) are in `GEMINI.md`.

## UI source

The source is the **built site itself**. There is no external design file. Supporting references: `/reference images/` (local only, gitignored).

Screens and states it covers:
- **Nav:** full-width bar with a downward-fading frosted gradient. It scrolls away with the hero fly-through, fades out while a View All is open (their headers sit at the top edge), and comes back dark on Alabaster at the end.
- **Scroll rail:** replaces the native scrollbar. At rest it shows only the current section's clip; hovering it expands the full timeline with section labels, About's stops as ticks, and ALL WORKS / ALL STILLS on a second track. It turns light over the end.
- **Directory:** a floating Brown Red bar at the bottom centre (logo | Directory) once the hero is left behind, gone again at the end. It unfolds a tile grid upward that jumps to any section or View All, or out to Instagram and LinkedIn.
- **Scroll cue:** when the visitor stops, a red line draws along the bottom edge with SCROLL at its centre, and the directory lifts to make room. On every section, but not on Contact's runway on the way to the form, nor at the end. Near the line the red soaks into the cursor from its tip, it rounds into a small drop and melts into the line, which swells into a semicircle that carries SCROLL along the line with the mouse, ducking under the directory; a click goes to the next stop.
- **Hero:** pinned deep-parallax fly-through of cloud layers and mouse parallax.
- **Videos:** 5-item looping 3D carousel with magnetic arrows.
- **Videos View All:** full-screen infinite drag-to-pan mosaic with category filters; on phones and tablets, a page that scrolls, each video in its own shape with its name.
- **Detail overlay:** full-screen Flip flight from any video, with its details.
- **Fit band:** two rules and a split band with two statements between Works and Stills; plays once on scroll.
- **Stills viewer:** stills have no details, so they open in their own viewer: the photo uncrops from its tile to the whole frame at its own ratio, with crop marks riding its corners.
- **Stills:** horizontal preview row.
- **Stills View All:** infinite 2D draggable moodboard with inertia and filter pills; on phones and tablets, a scrolling 3:4 grid.
- **Contact runway:** horizontal pin-scroll from dark to Alabaster. Four typographic beats, a scroll-drawn accent wave, and word underlines. Sunlight through a French window falls across the grained paper, travels with the camera and lands its middle four panes on the contact tiles; the words and tiles cast shadows only where the light hits.
- **Contact:** split layout, 40/60 in the form's favour. On the left, a 2×2 grid of links with corner markers; the Email tile copies its address. On the right, the mad-libs sentence form. On success, the sentence slides down out of view and the confirmation drops in from above in its place, with a Send Another button that slides both back up.
- **About ("Final Cut"):** an angled wipe in from contact onto pitch black, lit by a backdrop of drifting lamps, dust and grain that relights per stop. Stepped scroll, one stop per gesture, with a travelling viewfinder (corners and REC only) framing each: the slate (portrait with the liquid logo, headline, specs), three origin scenes, the experience EDL (rows expand to a pull quote and up to two work tiles, with a hover photo), and the skills knowledge graph.
- **End:** the closing scene on Alabaster, with no viewfinder. A large serif thank-you top left, the tagline as a small P.S., the four contact links in one row, and a full-bleed Brown Red band holding the name fitted edge to edge.
- **Custom cursor:** trails the native cursor and shows context labels (VIEW, DRAG, SEND…) and arrow states.
- **Background:** full-screen WebGL "liquid mercury" shader behind everything.

New states are proposed in the existing style and approved before they are built.

## Layout principles

- **Editorial, not app.** Pages read like a magazine spread or a film title sequence. Layouts can be symmetric or asymmetric, chosen per scene; focal points, bleed and overlap are composed on purpose.
- **Vary the section rhythm on purpose.** Sections differ in height, density and how they enter. Pinned, horizontal and full-screen overlay sections break up the vertical scroll.
- **Dark by default, light on purpose.** Cod Gray is the base; About drops to pure black (`--color-black`) so its lamps read as light in a dark room. Alabaster is the one light surface and is used only as a deliberate scene change (the contact runway and the End), never as a random card background.
- **Camera logic.** When the page reads as a physical surface (the runway), everything moves 1:1 with the camera. Parallax is reserved for scenes with real depth (the hero).
- **Sharp corners.** Radii are small or zero. Round shapes are only for the cursor and small controls. Soft rounded cards are banned.

## Mobile layout

Phones and tablets (`data-layout="mobile"`, `shared/layout/layout-mode.js`) get the same story, not a reduced site:
- **Same scenes, touch-native.** The hero still flies, the runway's four lines run down the page with the red line weaving between them, About still wipes in and relights. What only a mouse can do gets a thumb equivalent: swipes page both viewers, the videos run down the page and the one being looked at plays its loop on its own (a red line under it says which), presses (`:active`) replace hovers, which stick after a tap.
- **Thumb zone.** A slim near-black section bar along the bottom edge (Works, Stills, Contact, About) is the phone's navigation: a red block slides under the current section, and the bar leaves as you read down and returns on the first scroll up; viewers put their arrows and counter along the bottom, close X top right. Hit areas are at least `--touch-target`.
- **Small viewport.** Full-screen scenes are sized in `svh`, so nothing sits under the browser's toolbars; fixed controls clear the notch and home bar (`env(safe-area-inset-*)`).
- **Stacked, then side by side.** Portrait stacks what desktop sets side by side (video over its details, photo over words, one skill area over the next); landscape goes back to side by side.
- **Nothing hides behind a hover.** Contact's links show the address beside the name, one to a row; skills are a list with every name showing, a tap opening the description under it, in place of the graph.
- **Type is recomposed, not shrunk.** The runway's lines break over two lines so each is read whole at display size; About's headline is larger than its story.
- **The viewfinder rides its shot.** On a free scroll it moves with the text it frames and crosses to the next in the gap, so REC never rests on words.
- **Forms stay in the page's flow**, never inside a pinned or transformed track: the on-screen keyboard scrolls the page.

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
- **Media offline:** `showMediaOffline(frame)` from `shared/components/media-offline.js`. A file that fails to load (a video's full cut, a still in the row, View All or the viewer) darkens its frame and shows MEDIA OFFLINE (Premiere's words for a missing clip) centred in red mono, scaled to the frame, flickering in like a lost feed. A video keeps its poster dimmed under it (Cod Gray 85%, controls off); a still is solid Cod Gray. A failed still still opens the viewer, which tries the large file. Red on near-black is under AA contrast, accepted by Najah.
- **404:** `/404.html`, served by Cloudflare for any unknown path. The MEDIA OFFLINE state as the whole screen: 404 PAGE NOT FOUND in red at the centre, CREATIVE PORTFOLIO under it linking home (red trim line on hover). No WebGL, smooth scroll or custom cursor.
- **Inline inputs:** fixed `ch`-width text inputs inside a sentence. The sentence layout never reflows while typing; a long project or email entry shrinks to fit its line (to 60%), then fades at the cut edge.

## Interaction and motion

- Nearly every element reacts: to scroll, the pointer, or both. Motion never costs frame rate. Profile anything WebGL-heavy.
- Each animation's easing and duration are chosen for what it does (entering, leaving, camera move, UI feedback…), from a small set of role-based curves: the same role reuses the same curve. Curves come from the tokens (CSS) or are chosen per role (GSAP). Never one default for everything.
- Reveals vary: mask wipes, circular reveals, trim-path draws, Flip flights, staggered grid sweeps. Never uniform fade-ups.
- Staggers follow on-screen position, not DOM order.
- Overlays close with their X or Escape; Escape closes only the top layer. Closing restores the scroll position and the cursor state.
