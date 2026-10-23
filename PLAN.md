STATUS: APPROVED FOR BUILD

# Plan

Most of the site is already built, so this plan covers restructuring and finishing it, not a greenfield build. Every phase must leave the site working: `npm run build` passes, the dev run is checked, and each phase is committed on its own.

Legend: **[G]** Gemini leads · **[O]** Opus leads

Finished work is one line here; the detail is in `progress.md` and git history. Phases 0 (docs restructure), 1 (tokens and recolour), 2 (structural cleanup), 3 (contact form), 4 (missing states), 6 (About "Final Cut") and 6b (scroll rail) are done and removed, as are finished tasks no longer needed for context. About's full spec and the revision notes code comments cite are in `PLAN.md` at commit `9418376`. Phase numbers are kept because code comments and `progress.md` refer to them.

## Phase 5: Media pipeline [O]

- [x] R2 bucket `najah-luthfi-media` in the works Cloudflare account (najahluthfiworks@gmail.com), served at `media.najahluthfi.com`; all 74 files (72 project videos + About's liquid logo) uploaded and checked serving (2026-10-22)
- [x] Najah: delete the old `najah-luthfi-media` bucket in the najahluthfi101 account (unused since the move)
- [ ] Encode and upload the remaining videos as they arrive (with Phase 7), through the `add-video` skill: paste a path + details per video; say "publish" to upload pending files and push

## Phase 7: Real content [G + Najah]

- [ ] Replace placeholder projects, the "Generated Image" stills and placeholder copy with final work

## Phase 8: Launch [O]

- [x] Hosting moved from Netlify to Cloudflare Workers (`wrangler.jsonc`), built from GitHub `main` by Workers Builds; `VITE_FORMSPREE_ID` and `VITE_MEDIA_BASE_URL` set as build variables; live at `najahluthfi.com` and `www`, 404 page checked (2026-10-22)
- [x] Site email is najahluthfiworks@gmail.com (`contact-links.js`) (2026-10-22)
- [x] Najah: delete the old Netlify site, if one was created (2026-10-23)
- [x] Najah: in Formspree, make najahluthfiworks@gmail.com the form's target email; then send a test message from the live form (2026-10-23)
- [x] Najah: check the longer email fits its link tile on hover (Contact grid, About sign-off) (2026-10-23)
- [ ] Opus pre-release review: performance (WebGL, video, About's step motion blur on a mid-range laptop), console errors, broken links, meta description and OG/link-preview tags, sitemap and robots.txt
- [ ] Najah: add `najahluthfi.com` to Google Search Console (Domain property, verified by a DNS record in Cloudflare), request indexing; put the address in Instagram and LinkedIn bios

## Phase 9: Impeccable [G, O]

Najah runs `/impeccable critique <target>` and `/impeccable audit <target>` on each section, then the issues they raise are fixed. Rules:
- `GEMINI.md` and `design.md` outrank Impeccable. Drop any finding that conflicts with them, and ignore mobile/responsive findings (post-v1).
- Fixes follow the usual gate: `npm run build` passes, Najah checks the dev run, one commit per section.

**Hero** (`sections/hero`)
- [ ] Tab order (FLAG in progress.md): the first Tab shows the ring on the chevron, not the nav or glass buttons. Najah runs a focusin console log
- [ ] Logo intro replaces the plain fade from black (waits on Najah's logo animation). Do the loading fix with it: preload the sky and main cloud, lift once the layers that fill the frame have decoded (audit P2)
- [ ] Najah: keep or rethink the centred title layout (critique item; current lean is keep)
- [ ] **Later:** site-wide pause control for self-running motion (WCAG 2.2.2). Covers the WebGL background, the hero chevron, About's light drift and flicker, the stills row's auto-scroll, and future autoplaying videos. Starts paused under reduced motion and remembers the choice. Needs a `motionPauseChange` event in the GEMINI.md contract, `data-motion="paused"` on `<html>` and a small shared module. Open: where the control lives (scroll rail, nav or a corner chip) and its wording (PLAY / HOLD or MOTION ON / OFF). About already has its own (the viewfinder's REC, 2026-10-16); a site-wide control should drive that one rather than add a second

**Videos** (`sections/videos`)
- [ ] Carousel slide still not fully smooth (2026-10-23): on landing, `land()` moves a tile from one end of the track to the other and snaps the track back, which rebuilds the moved tile's video layer and repaints the track. Rewrite the loop so tiles never leave the DOM (e.g. place each tile by transform from a slot index, wrapping the end one across), keeping `track.children[center]` users (zones, focus, arrival, open) on slot order. Same look

**Contact** (`sections/contact`)
- [ ] Contrast in the window light's shade (deferred by Najah)
