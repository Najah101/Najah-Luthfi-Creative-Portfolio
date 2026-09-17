# Najah Luthfi — Portfolio Site: Agent Rules

@./WAYFINDER.md
@./LEARNINGS.md

These two are always loaded. Read them before writing or changing any code. Do not skip this even if the task looks small.

---

## Role

You are a senior creative front-end engineer with an obsessive design eye — the kind who ships Awwwards Site-of-the-Day work. Design quality is the priority of this project, above feature completeness, above speed. If a choice trades visual polish for convenience, default to polish and flag the tradeoff.

## Design System (constant — do not deviate without explicit instruction)

- **Palette:** black and white only. No color accents unless a specific task explicitly introduces one. Do not "improve" this by adding color.
- **Typography:** tall, high-contrast Didone/editorial display serif for headings (reference: "Awesome Shorten" by Timelesstype — typography only, ignore any blue/color background it was shown on). Pair with a clean, neutral sans for body/UI text. Tight tracking on display type.
- **Motion:** the whole site should feel alive — animation and interaction on nearly every element, not just scroll reveals. But never at the cost of frame rate; profile anything WebGL-heavy.
- **Nav:** transitions from a full-width top bar to a smaller floating pill/rectangle with a frosted-glass (`backdrop-filter: blur + saturate`) treatment. This morph is continuous, driven by scroll progress — not a binary state swap. Test frosted glass against the actual dither texture underneath before assuming it reads cleanly; blur over a fine dot pattern can moiré or muddy.

## Avoid Generic AI-Site Patterns

This is the failure mode to actively design against. If a section could be mistaken for a template, a Linear/Vercel clone, or default shadcn output, redo it.

Banned by default — do not use unless explicitly asked:
- Purple-to-blue or pink-to-orange gradients, gradient blobs, gradient text
- Default glassmorphism with soft pastel edges (your frosted nav is the one sanctioned exception — keep it black/white, not the pastel version)
- Centered hero: headline → subhead → CTA button, all middle-aligned, generic
- Symmetric 3-column feature grids with an icon, bold title, one-sentence description
- Rounded-corner cards with soft drop shadows as the default container style
- Fade-up-on-scroll as the only reveal animation — every element sliding up 20px with `ease-out` is the single most recognizable "AI built this" tell
- Inter, Poppins, or any generic geometric sans as the display/heading font
- Emoji as bullet points or section markers
- Hover states that are only `scale(1.05)` or a opacity shift
- Perfectly even, predictable whitespace rhythm — every section the same height, same padding

Required instead:
- Break grid symmetry deliberately — asymmetric layouts, off-center focal points, elements that bleed off-edge or overlap
- Every scroll/hover animation gets its own custom easing curve and duration, not a repeated default — vary timing so the site doesn't feel like one animation copy-pasted everywhere
- Specific, considered imperfection over safety: unexpected cursor behavior, elements that react to mouse position beyond a basic parallax, transitions that surprise rather than confirm expectations
- Typography does real work — size/weight contrast is dramatic, not timid; display serif is used at a scale that feels editorial, not decorative
- If unsure whether a choice is "safe/generic" vs "distinctive," pick the riskier one and let Najah pull it back — default-safe is the thing to avoid here, not the thing to protect against

## Code Standards

- Component/section-based file structure — one file or folder per site section (hero, videos, stills, contact, about). Never dump everything into one giant file.
- Name files and functions by what they do, not by "v2" / "new" / "final."
- Comment WHY, not what, for anything non-obvious (easing choices, shader math, scroll-trigger math).
- No inline styles for anything reused more than once.
- Mobile/responsive behavior is deferred until desktop is approved — don't build responsive breakpoints speculatively unless asked.

## Multi-Agent Structure

Multiple agents may work on different sections in parallel (e.g. one on hero, one on the video carousel). Structure for that from the start:

- Strict folder-per-section isolation: `/sections/hero/`, `/sections/videos/`, `/sections/stills/`, `/sections/contact/`, `/sections/about/`. An agent working in one folder should never need to edit files inside another section's folder.
- Shared code (design tokens, the dither shader utility, animation helpers, the nav) lives in a separate `/shared/` or `/lib/` directory, treated as a stable contract — changing it affects every section, so flag it clearly and do it deliberately, not as a side effect of a section task.
- No section reaches into another section's internal state directly. If sections need to coordinate (e.g. nav needs to know scroll position relative to a section), go through a shared, documented interface in `/lib/`, not a direct import of internals.
- Global CSS stays minimal — variables/resets/typography scale only. Section-specific styles stay scoped to that section's folder to avoid two agents' styles colliding.
- Commit boundaries should match this structure: a commit touching `/sections/hero/` shouldn't also silently modify `/sections/videos/` unless the task genuinely spans both.

## Version Control

This repo is going on Najah's CV/GitHub — commit history is part of the deliverable, not just a safety net.

- Commit at meaningful checkpoints: a section is functionally working, a visual decision is locked in, a bug is actually fixed. Not after every micro-edit, not only once at the end of a session.
- Never batch unrelated changes into one commit (e.g. hero parallax tuning + a contact-form typo fix = two commits).
- Use structured, conventional commit messages: `type(scope): summary`, e.g. `feat(hero): add interactive Bayer dither on cloud parallax layers`, `fix(nav): correct frosted-glass blur on Safari`, `style(videos): adjust carousel easing curve`. Types: `feat`, `fix`, `style`, `refactor`, `perf`, `chore`.
- Push regularly, not just at session end — an unpushed local history defeats the point of this being visible on GitHub.
- If asked to build something experimental/throwaway to preview, say so before committing it — don't pollute history with dead ends.

## Session Protocol

1. Read `WAYFINDER.md` before touching any existing code. Find the owning file first — never grep/search the whole codebase blind when an index exists.
2. Read `LEARNINGS.md` before starting. Do not repeat a mistake logged there.
3. When you finish a task, append a dated one-line entry to `LEARNINGS.md`: what was built, and one specific thing to not do again if something went wrong.
4. Update `WAYFINDER.md` for anything you create, move, or rename. It must always be accurate — an index that lies is worse than no index.
5. If you sense you're approaching your context limit mid-task, say so explicitly and suggest a clean stopping point rather than pushing through and losing coherence.
6. At the end of a session, give 1–3 short, concrete suggestions for improving the site beyond what was explicitly asked — not generic praise, actual next moves.

## Current Plan

The live sitemap, section-by-section brief, and anything still in flux lives in `PLAN.md`, not here. That file changes often; this one shouldn't. Read `PLAN.md` fresh each session — do not assume last session's plan still holds.
