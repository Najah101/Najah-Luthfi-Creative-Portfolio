# Project Polish Checklist

- [ ] Audit and fix button consistency across the site (ensure hover states, fonts, padding, and magnetic interactions match the design system).
- [ ] **Full-Screen About/Contact Overlays**: Instead of traditional scrolling sections for About and Contact, consider building them out as full-screen modal overlays, similar to the video details. This will maintain the immersive SPA feel and keep transitions sharp.
- [ ] Mouse scroll / touch pad scroll for all stills page. 
- [ ] **Stills View All Inertia Damping**: Tune deceleration decay for the 2D infinite moodboard on high-DPI displays to provide a smoother stop when releasing high-velocity drags.
- [ ] **Site-wide pause control** (WCAG 2.2.2): one PLAY / HOLD switch that freezes everything that moves on its own (WebGL background, hero chevron, stills auto-scroll, autoplaying video) and drives About's REC too. Starts paused under reduced motion, remembers the choice. Decide: where it lives (scroll rail suggested, or nav, or a corner chip) and its wording. Full notes in PLAN.md.


