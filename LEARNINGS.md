# Learnings & Suggestions Log

Read this before starting any task. Append to it before ending any session. The goal: every session starts smarter than the last one, not from zero.

## How to use this file

**Before starting work:** read the Mistakes-to-avoid log below. If today's task touches something already logged, don't repeat it.

**While working:** if you notice your context is filling up mid-task — long file reads, a lot of back-and-forth, a big diff — say so explicitly to Najah and suggest a clean stopping point (e.g. "this is a good point to commit and start fresh — the dither shader work is done and isolated"). Don't silently push through until responses degrade.

**Before ending a session:** add one dated entry below. Keep each entry to 2–4 lines: what got built, anything that took longer than it should have or broke in a non-obvious way, and one specific thing to do differently next time (not a vague "be more careful").

**Also before ending a session:** give Najah 1–3 concrete suggestions for improving the site beyond the literal task — a specific interaction idea, a performance concern worth addressing, a detail that would sharpen the aesthetic. Not generic praise. Skip this if you genuinely have nothing specific.

---

## Mistakes to avoid (append here as they happen)

*(empty — nothing logged yet)*

---

## Session Log

`2026-09-16 — [Project Init] — Initialized Vite, GSAP, Lenis, and architectural directory structure. — Initializing a Vite template directly into a non-empty directory requires generating it in a temp folder and copying it over to avoid deleting existing assets.`

---

## Standing Suggestions (ideas raised but not yet actioned)

- **Hero Dither Interactive Lighting:** Instead of a static Bayer dither overlay, we could pass the cursor's coordinates to the WebGL shader so the halftone dots grow or shrink depending on their distance to the mouse, simulating a "flashlight" revealing the clouds.
- **Scroll Velocity Skew:** Hook GSAP into Lenis' velocity output to slightly skew or stretch the selected works videos as they scroll past, giving them a physical, fluid momentum.
