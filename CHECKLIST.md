# Project Polish Checklist

- [ ] Implement "Year" Sort (Newest / Oldest) in View All controls.
- [ ] Implement "Clear All / Reset" micro-interaction for active filters.
- [ ] Audit and fix button consistency across the site (ensure hover states, fonts, padding, and magnetic interactions match the design system).
- [ ] Compress all PNG assets and audit their resolution for performance.
- [ ] Change position up to wipe up reveal
- [ ] **Performance Optimization on View-All Grid**: Implement an IntersectionObserver to pause/unload videos when they scroll out of the viewport. This will keep the site buttery smooth (60fps) as your portfolio grows.
- [ ] **Full-Screen About/Contact Overlays**: Instead of traditional scrolling sections for About and Contact, consider building them out as full-screen modal overlays, similar to the video details. This will maintain the immersive SPA feel and keep transitions sharp.
- [ ] Mouse scroll / touch pad scroll for all stills page. 
- [ ] **Keyboard Accessibility for Overlays**: Add `Escape` key handling to cleanly dismiss both the Videos catalog and the Stills 2D moodboard overlays and reset custom cursor hover states.
- [ ] **Stills View All Inertia Damping**: Tune deceleration decay for the 2D infinite moodboard on high-DPI displays to provide a smoother stop when releasing high-velocity drags.
- [ ] Sound Design / Micro-audio: Introduce subtle, muted mechanical clicks when clicking into or typing in the inline Mad Libs spans and a low-frequency hum during the Tomato Jam radial wipe.
- [ ] Contact slide have texts like if rushed im not the right choice.
- [ ] Decide on a privacy page. The contact form collects names and emails, so a short privacy page linked next to the copyright is worth adding.
- [ ] **Site-wide pause control** (WCAG 2.2.2): one PLAY / HOLD switch that freezes everything that moves on its own (WebGL background, hero chevron, stills auto-scroll, autoplaying video) and drives About's REC too. Starts paused under reduced motion, remembers the choice. Decide: where it lives (scroll rail suggested, or nav, or a corner chip) and its wording. Full notes in PLAN.md.


