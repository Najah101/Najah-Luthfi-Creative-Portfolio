# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Desktop first. Phones and tablets get the mobile layout: the same story, touch-native (see `GEMINI.md`). Most Instagram and LinkedIn bio taps arrive on a phone.

## Users

Four audiences, all confirmed by Najah (2026-09-28). When their needs conflict, **paying clients win**.

1. **Brands and agencies** (primary): marketing leads and creative agencies hiring a filmmaker/editor for brand films, campaigns and social cutdowns. They are judging whether Najah can carry their project and how to get in touch.
2. **Artists and musicians** (primary): commissioning music videos and artist content.
3. **Recruiters and employers**: arriving from Najah's CV to check the work behind an application for an editor, videographer or creative role.
4. **Fellow creatives and developers**: judging the craft of the site itself (Awwwards, GitHub, peers). The code and commit history are part of what they review.

## Product Purpose

A single-page portfolio for Najah Luthfi, filmmaker and photographer. It exists to win commissions and to back up Najah's CV and GitHub. Success means a client finishes the story, opens the work in full screen, and sends the contact form.

## Positioning

**End-to-end maker.** One person from shoot to edit to grade to motion graphics, who also designed and built this site by hand. The site is itself evidence of the claim: a template portfolio could not make it truthfully.

## Operating Context

- Visitors scroll one continuous story: hero, videos, stills, contact, then About as the closing scene.
- Work opens in a full-screen detail view; each media type also has a view-all browser with category filters.
- Contact is a sentence-style form sent through Formspree (`name`, `project`, `email`).
- Recruiters usually arrive with the CV open alongside; clients often arrive from Instagram or a referral.

## Capabilities and Constraints

- Static site: vanilla JS, GSAP, Lenis, Three.js, Vite; hosted on Cloudflare Workers; video on Cloudflare R2. No CMS, accounts or backend.
- Content lives in `/shared/content/` (`projects.js`, `stills.js`, `about.js`); shapes are fixed in `GEMINI.md`.
- Out of scope for v1: CMS, analytics, blog, i18n.
- Open: R2 custom domain not chosen.

## Brand Commitments

- Name: Najah Luthfi. Logo: `resources/Najah Luthfi Logo.svg`; title lockup `resources/Najah Luthfi.png` (master; served as WebP from `resources/hero-title/`).
- Tagline (binding): "obsession is going to beat talent every time".
- Instagram: `https://www.instagram.com/najaahluthfi/`.
- Design rules and banned patterns live in `GEMINI.md` and `design.md`; values in `design-tokens.css`. Those files outrank any generic guidance.

## Evidence on Hand

- **Will have:** finished films and real photographs (Phase 7). Until then, projects and stills are placeholders.
- **Do not have, do not fabricate:** named clients, testimonials, press, awards, screenings, view counts. The experience rows in `shared/content/about.js` are Najah's real roles, but each row's `works` mapping is a guess and its hover `photo` is a stand-in until Najah confirms them.

## Product Principles

1. **The work leads.** Every section serves getting a client to watch the work and reach out; spectacle that delays that loses to the client.
2. **The site is the proof.** Hand-built craft backs the end-to-end claim, so it must never feel templated.
3. **Truth only.** No invented clients, numbers or quotes. A placeholder stays visibly a placeholder.
4. **Finish over breadth.** Polish what exists before adding features.

## Accessibility & Inclusion

Target: **WCAG 2.2 AA** (Najah, 2026-09-28). This applies to the motion-heavy build too:
- Honour `prefers-reduced-motion` for the fly-through, stepped scroll, carousel and wipes.
- Moving or looping content that runs longer than 5 seconds (carousel, WebGL background, autoplaying video) needs a way to pause (2.2.2).
- Full keyboard access to overlays, filters, the carousel and the form, with visible focus and Escape to close.
- Text contrast against the WebGL background and frosted glass meets AA.
- The custom cursor stays a supplement to the native cursor, never a replacement.
