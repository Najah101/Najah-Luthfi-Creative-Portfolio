---
target: full about section
total_score: 23
max_score: 36
na_heuristics: 7
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Coding\\Najah Luthfi Creative Portfolio\\sections\\about"
timestamp: 2026-10-15T22-12-09Z
slug: sections-about
---
Method: dual-agent (A: design review · B: detector). Browser visualization skipped (GEMINI.md bans browser checks unless asked).

## Design health score: 23/36 (64%, Acceptable). n/a: 7.
1 Visibility 3 · 2 Real world 3 (EDL / SUITE & SYSTEM / INSPECT jargon) · 3 Control 2 (stepper one stop per gesture, no pause) · 4 Consistency 2 (red vs gold focus, role=button with nested link, red band vs design.md) · 5 Error prevention 3 (raw innerHTML) · 6 Recognition 2 (17/20 graph nodes unlabelled; row expandability hover-only) · 7 n/a · 8 Aesthetic 3 (effects stacked per stop) · 9 Recovery 3 · 10 Help 2 (mouse-only graph hint, no EDL hint)

## Design specificity
Authored, film-grammar throughout (slate, SC/TK, EDL, viewfinder, practical lights, splice wipe). Passes the banned list. Against: metaphor density on the slate; full-bleed red .closing-signature (about.css:1690) breaks "no large red fills".
Detector: sections/about/ clean; index.html 16 in-scope findings, 15 false positives (hairline cramped-padding, display-serif leading), 1 borderline (.skills-insp-head 8px, about.css:1446).

## Priority issues
- [P1] Stepper ignores reduced motion (about.js:1316-1340), viewfinder drift ungated, no pause for logo loop/dust/light drift/graph drift (WCAG 2.2.2). Fix: immediate steps + no blur under reduce; REC● → PAUSED toggle. harden, animate.
- [P1] Keyboard: Space preventDefaulted on controls (about.js:1369-1379); Enter dead on expanded header (handler on child, about.js:276 vs focusable parent :223; role=button nesting link); focus under open panel (needs inert); red 1px focus ring ~2.96:1. harden.
- [P2] Skills graph legibility: only hubs labelled, "Hover a node" mouse-only, aria-live chatter, no aria-pressed. clarify.
- [P2] Contrast: Dust Grey 50% ~3.7:1 on 12px mono; red scene headers ~3:1 (about.css:651); ↗ at 40% ~2.7:1 (about.css:894); 6px legal line (about.css:1727). colorize, typeset.
- [P2] Performance: about frame ticker runs site-wide (about.js:998); dust getBoundingClientRect x3 per frame after writes (about.js:1729); dust redraws under reduced motion. optimize.

## Persona red flags
Jordan: unexplained stepping, no at-rest expand cue, unlabelled nodes. Sam: Space trap, dead Enter, focus under panel, faint ring, inspector chatter. Riley: works:[] leaves empty column (cu-societies, about.css:1047); panel height tied to list; innerHTML quote break; undebounced fitClosingName. Brand lead: capability answer buried in graph; ends on thank-you not tagline/ask; tiles' values hover-only.

## Minor
Invisible hovers (.edl-row 2.5%, closing link-tile 3%); slate headline capped at display-md; scene/EDL reveals ungated for reduced motion; 0.8% flicker is invisible cost; .skills-insp-head 8px.

## Questions
1. Tagline at display scale as the last line? 2. Replace graph with a typographic sentence? 3. Should the end card make the ask?
