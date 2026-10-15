---
target: contact page
total_score: 23
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 3
target_identity: "file:C:\\Coding\\Najah Luthfi Creative Portfolio\\sections\\contact"
timestamp: 2026-10-09T09-26-28Z
slug: sections-contact
---
# Critique: contact section (sections/contact + index.html 195-352)

Method: dual-agent (A: ad04bf9d583ee687b, B: a8c28532712b614c7). Browser overlay skipped (GEMINI.md rule).

## Heuristics: 23/36 (Acceptable). H10 n/a.
1 Status 3 | 2 Real world 3 | 3 Control 3 | 4 Consistency 2 | 5 Error prevention 2 | 6 Recognition 2 | 7 Flexibility 2 | 8 Aesthetic 3 | 9 Error recovery 3 | 10 n/a

## Specificity
The craft is specific to this site: window-light panes register on the 2x2 grid, the REC timecode, the gate-slip judder, Retry Take. The copy is generic: the "small / BIG" line is a stock freelancer cliché. Detector: 1 partial true positive (hardcoded 0.15em tracking at contact.css:664); the other findings are false positives (side-tab splice line, masks, full-bleed panels, the deliberate tiny "small").

## Priority issues
- P1: 6-7ch fixed inputs hide the email and brief, so typos go unseen (contact.css:468-478).
- P1: Keyboard and screen-reader path. Tab can reach masked inputs, and focus can scroll the pinned stack. On success, focus is lost and nothing is announced. No heading or form name.
- P1: autocomplete="off" and the email is type=text (fails WCAG 1.3.5). The tel link is malformed: +4407352681445.
- P2: Contrast on Alabaster: placeholder and underline about 2.2:1, meta about 2.9:1.
- P2: The light lands on the links, not the form. Even 50/50 flex split.
- P2: No reduced-motion handling in contact.js/css apart from the light drift.
- P3: Copy: "Transmission received", "I'll be in touch soon", Linkedin, "...". form.reset() runs before the confirmation, so it can't use the visitor's name.

## Minor
DESIGN.md says the form states are not covered (stale). Hardcoded clamp and tracking where tokens exist (contact.css:100-113). Mailto address hardcoded twice. Absolute error note can clip. scrollWidth is still used for pan length (contact.js:261,378), which the LEARNED rule warns against.
