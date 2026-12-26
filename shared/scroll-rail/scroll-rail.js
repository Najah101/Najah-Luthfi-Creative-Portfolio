import gsap from 'gsap';

// ============================================================================
// Scroll rail: "The Timeline"
// A vertical NLE timeline on the right edge. Track V1 holds the five main
// sections as clips; track V2 holds the View All overlays as clips layered over
// their parent. A red playhead rides the scroll. Clips and stops are evenly spaced.
// At rest only the active section's clip is drawn, in its real place, so it reads
// as a scrollbar thumb; hovering that line grows the whole timeline out of it.
//
// Talks to the page only through the GEMINI.md cross-section interface:
//   in:  scrollMarks        { owner, marks: [{ id, y }] }  (after each ST refresh)
//        viewAllStateChange { isOpen, id: 'works'|'stills' }, detailStateChange
//   out: open-view-all      { id }
//   close: window.closeViewAll / closeViewAllStills / closeDetailOverlay (as nav.js)
// Tuning tool: /prototypes/scroll-rail/ (settings panel on S).
// ============================================================================

// Structure and labels only; y positions arrive through `scrollMarks`.
// A section starts at the mark with its own id and ends where the next one starts
// (the last one at its `end` mark). `lightAt` = the mark from which the page under
// the rail is Alabaster, until the section ends or its `darkAt` mark, if it has one. `jump` = the mark clicking the
// section lands on, when that isn't its start. `hold` = two marks between which the
// section sits still on screen; the playhead parks there too.
export const RAIL_MAP = [
  { id: 'home', label: 'Home' },
  { id: 'works', label: 'Works', hold: ['works', 'works-hold-end'], overlay: { id: 'works', label: 'All Works' } },
  { id: 'stills', label: 'Stills', lightAt: 'runway', hold: ['stills', 'stills-hold-end'], overlay: { id: 'stills', label: 'All Stills' } },
  // Runs through About's wipe; clicking it lands on the form fully on screen
  // About's wipe front covers the rail well before the wipe lands, hence darkAt
  { id: 'contact', label: 'Contact', lightAt: 'contact', darkAt: 'about-wipe', jump: 'contact-form', hold: ['contact-form-hold', 'contact-form'] },
  {
    // The end sits on About's clip as its last tick; the rail turns light
    // halfway through the step onto it (about's `end` mark)
    id: 'about', label: 'About', end: 'end-stop', lightAt: 'end',
    subs: [
      { label: 'Scenes', marks: ['about-scene-1'] },
      { label: 'Experience', marks: ['about-experience'] },
      { label: 'Skills', marks: ['about-skills'] },
      // A tick on About's clip, but labelled like a section
      { label: 'End', marks: ['end-stop'], main: true }
    ]
  }
];

// Tuned in the prototype panel (S), then ported here by hand.
export const RAIL_DEFAULTS = {
  openDelay: 90,        // ms of hover on the line before it expands, so a passing cursor doesn't pop it
  hitPad: 12,           // px of hover slack above and below the collapsed line
  magnet: 14,          // px: scrub preview and drag release snap to marks this close
  gap: 6,               // px between clips on V1
  laneGap: 10,          // px from V1 to V2
  idleAlpha: 0.4,       // track opacity when nothing has moved for idleDelay
  idleDelay: 1400       // ms
};

const OVERLAY_CLOSERS = { works: 'closeViewAll', stills: 'closeViewAllStills' };
// detailStateChange names its viewer; no id = the video detail overlay
const DETAIL_CLOSERS = { video: 'closeDetailOverlay', still: 'closeStillViewer' };

export function initScrollRail(lenis, { map = RAIL_MAP, settings = {} } = {}) {
  const s = { ...RAIL_DEFAULTS, ...settings };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const expoInOut = gsap.parseEase('expo.inOut');

  // --------------------------------------------------------------------------
  // 1. Markup
  // --------------------------------------------------------------------------
  const root = document.createElement('nav');
  root.className = 'scroll-rail';
  root.setAttribute('aria-label', 'Page timeline');
  root.dataset.surface = 'dark';
  root.innerHTML = `
    <div class="rail-scrim" aria-hidden="true"></div>
    <div class="rail-body">
      <div class="rail-tracks" aria-hidden="true">
        <div class="rail-track rail-track-v1"></div>
        <div class="rail-track rail-track-v2"></div>
      </div>
      <div class="rail-labels"></div>
      <div class="rail-ghost" aria-hidden="true"></div>
      <div class="rail-left-tick" aria-hidden="true"></div>
      <div class="rail-playhead" aria-hidden="true"><span class="rail-playhead-tick"></span></div>
      <div class="rail-hit" data-cursor="SCRUB"></div>
    </div>
  `;
  document.body.appendChild(root);

  const $ = (sel) => root.querySelector(sel);
  const body = $('.rail-body');
  const v1 = $('.rail-track-v1');
  const v2 = $('.rail-track-v2');
  const labelsEl = $('.rail-labels');
  const playhead = $('.rail-playhead');
  const ghost = $('.rail-ghost');
  const leftTick = $('.rail-left-tick');
  const hit = $('.rail-hit');
  const scrim = $('.rail-scrim');

  // One element set per section, built once; positions are set in layout()
  const segs = map.map((sec, i) => {
    const clip = document.createElement('div');
    clip.className = 'rail-clip';
    clip.innerHTML = '<span class="rail-clip-fill"></span>';
    v1.appendChild(clip);

    const label = makeLabel('main', sec.label);
    label.addEventListener('click', () => jumpToSection(i));

    const subs = (sec.subs || []).map((sub, j) => {
      const el = makeLabel(sub.main ? 'main' : 'sub', sub.label);
      el.addEventListener('click', () => jumpToMark(sub.marks[0]));
      const ticks = sub.marks.map((_, k) => {
        const t = document.createElement('span');
        t.className = 'rail-tick';
        v1.appendChild(t);
        return t;
      });
      return { ...sub, el, ticks };
    });

    let overlay = null;
    if (sec.overlay) {
      const oClip = document.createElement('div');
      oClip.className = 'rail-clip rail-clip-v2';
      v2.appendChild(oClip);
      const el = makeLabel('sub', sec.overlay.label);
      el.addEventListener('click', () => openOverlay(i));
      overlay = { ...sec.overlay, clip: oClip, el };
    }

    return { ...sec, clip, fill: clip.firstElementChild, label, subs, overlay, y0: 0, y1: 0, p0: 0, p1: 0 };
  });

  function makeLabel(kind, text) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rail-label is-${kind}`;
    btn.dataset.cursor = 'JUMP';
    btn.innerHTML = `<span class="rail-label-mask"><span class="rail-label-text">${text}</span></span>`;
    labelsEl.appendChild(btn);
    return btn;
  }
  const allLabels = () => [...labelsEl.children];
  const labelText = (btn) => btn.querySelector('.rail-label-text');
  gsap.set(allLabels().map(labelText), { yPercent: 110 });
  // GSAP owns these transforms (y per layout), so the centring on their point lives here too.
  // Labels are a plain list in CSS and never follow the rail's geometry.
  gsap.set([...v1.querySelectorAll('.rail-tick'), playhead, ghost, leftTick], { yPercent: -50 });

  // --------------------------------------------------------------------------
  // 2. Marks → piecewise map between scroll y and rail px
  // --------------------------------------------------------------------------
  // Y[] and P[] are paired knots. Each clip contributes its start, its sub stops
  // and its end; a gap between clips is two knots with the same y, so the
  // playhead jumps the gap at a section boundary instead of crawling through it.
  const marks = new Map();
  const markOwners = new Map();
  let Y = [], P = [], snaps = [], H = 0, ready = false;

  window.addEventListener('scrollMarks', (e) => {
    const { owner, marks: list } = e.detail;
    (markOwners.get(owner) || []).forEach(id => marks.delete(id));
    markOwners.set(owner, list.map(m => m.id));
    list.forEach(m => marks.set(m.id, m.y));
    scheduleLayout();
  });

  let layoutQueued = false;
  function scheduleLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => { layoutQueued = false; layout(); });
  }

  function layout() {
    H = body.clientHeight;
    ready = segs.every(seg => marks.has(seg.id));
    root.classList.toggle('is-ready', ready);
    if (!ready) return;

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    segs.forEach((seg, i) => {
      seg.y0 = marks.get(seg.id);
      const next = segs[i + 1];
      seg.y1 = next ? marks.get(next.id) : (seg.end && marks.has(seg.end) ? marks.get(seg.end) : maxScroll);
      seg.y1 = Math.max(seg.y1, seg.y0 + 1);
    });

    // Every clip gets the same length, and stops inside a clip are spaced evenly
    const len = (H - s.gap * (segs.length - 1)) / segs.length;
    let cursor = 0;
    Y = []; P = []; snaps = [];

    segs.forEach((seg) => {
      seg.p0 = cursor;
      seg.p1 = cursor + len;
      cursor = seg.p1 + s.gap;

      // Sub stops sit at equal steps inside the clip, clear of its start. When the
      // last sub is the section's end (About's tagline) it sits on the clip's end,
      // so the clip stops at that tick instead of running on past it.
      const subYs = seg.subs.map(sub => marks.get(sub.marks[0])).filter(y => y !== undefined);
      const endsOnSub = subYs.length && subYs[subYs.length - 1] >= seg.y1;
      const steps = subYs.length + (endsOnSub ? 0 : 1);
      let knots = subYs.map((y, k) => ({ y, p: seg.p0 + (k + 1) / steps * len }));
      if (!knots.length || knots[0].y > seg.y0) knots.unshift({ y: seg.y0, p: seg.p0 });
      if (knots[knots.length - 1].y < seg.y1) knots.push({ y: seg.y1, p: seg.p1 });

      // A hold is flat: the playhead stops where the hold starts and stays until it ends
      if (seg.hold && seg.hold.every(id => marks.has(id))) {
        const [a, b] = seg.hold.map(id => marks.get(id));
        const pa = knotP(knots, a);
        knots = [...knots.filter(k => k.y < a || k.y > b), { y: a, p: pa }, { y: b, p: pa }]
          .sort((m, n) => m.y - n.y);
      }
      knots.forEach(({ y, p }) => { Y.push(y); P.push(p); });

      snaps.push({ p: seg.p0, y: seg.y0 });
    });

    // Place everything
    segs.forEach((seg) => {
      gsap.set(seg.clip, { y: seg.p0, height: seg.p1 - seg.p0 });

      seg.subs.forEach((sub) => {
        sub.marks.forEach((id, k) => {
          const y = marks.get(id);
          const tick = sub.ticks[k];
          tick.hidden = y === undefined;
          if (y === undefined) return;
          const p = yToP(y);
          gsap.set(tick, { y: p });
          if (k === 0) snaps.push({ p, y });
        });
      });

      if (seg.overlay) {
        // The V2 clip covers the middle of its parent, like a layer cut over it
        const len = seg.p1 - seg.p0;
        seg.overlay.p0 = seg.p0 + len * 0.22;
        seg.overlay.p1 = seg.p0 + len * 0.78;
        gsap.set(seg.overlay.clip, { y: seg.overlay.p0, height: seg.overlay.p1 - seg.overlay.p0 });
      }
    });

    root.style.setProperty('--lane-gap', `${s.laneGap}px`);
    root.style.setProperty('--idle-alpha', s.idleAlpha);
    lastRendered.p = -1;
    activeSeg = segIndexAt(lenis.scroll);
    applyCollapse('set');
    if (isOpen) measureLabels();
  }

  // --------------------------------------------------------------------------
  // 2b. Collapse: only the active clip is drawn until the rail is opened
  // --------------------------------------------------------------------------
  // Clips scale toward the active one (origin on the edge nearest it), so opening
  // grows the timeline outward from the line under the pointer and closing pulls it
  // back in. `reason` picks the motion: 'expand' | 'collapse' | 'handover' | 'set'.
  let activeSeg = 0;

  function applyCollapse(reason, from = null) {
    const a = activeSeg;
    const instant = reason === 'set' || reduceMotion;

    segs.forEach((seg, k) => {
      const show = isOpen || k === a;
      let origin = k < a ? '50% 100%' : '50% 0%';
      // The incoming clip on a handover draws from the boundary it was entered by
      if (k === a && from !== null) origin = from < a ? '50% 0%' : '50% 100%';

      let tween;
      if (instant) tween = { duration: 0 };
      else if (reason === 'expand') tween = { duration: 0.55, ease: 'expo.out', delay: Math.max(0, Math.abs(k - a) - 1) * 0.04 };
      // Closing is a cut, the same as the labels
      else if (reason === 'collapse') tween = { duration: 0.22, ease: 'power3.in' };
      // Handover: the old clip retracts first, the new one draws in just behind it
      else tween = show ? { duration: 0.45, ease: 'expo.out', delay: 0.1 } : { duration: 0.25, ease: 'power2.in' };

      gsap.to(seg.clip, { scaleY: show ? 1 : 0, transformOrigin: origin, overwrite: 'auto', ...tween });

      // Ticks blink rather than scale: they're 1px, a scale would read as nothing
      const ticks = seg.subs.flatMap(sub => sub.ticks);
      if (ticks.length) {
        gsap.to(ticks, {
          autoAlpha: show ? 1 : 0, overwrite: 'auto',
          duration: instant ? 0 : show ? 0.3 : 0.12,
          delay: instant || !show ? 0 : reason === 'expand' ? 0.18 : 0.3,
          ease: show ? 'power1.out' : 'power2.in'
        });
      }

      // V2 stays hidden at rest, except the overlay the playhead is on (or returning from)
      if (seg.overlay) {
        const showV2 = isOpen || seg.overlay === hopOverlay;
        gsap.to(seg.overlay.clip, {
          autoAlpha: showV2 ? 1 : 0, overwrite: 'auto',
          duration: instant ? 0 : showV2 ? 0.35 : 0.15,
          ease: showV2 ? 'power2.out' : 'power2.in'
        });
      }
    });

    // Hover target: the whole body while open; at rest only the drawn line, so the
    // empty edge of the screen never wakes the rail
    const seg = segs[a];
    const top = isOpen ? -8 : seg.p0 - s.hitPad;
    const height = isOpen ? H + 16 : seg.p1 - seg.p0 + s.hitPad * 2;
    hit.style.top = `${top}px`;
    hit.style.height = `${height}px`;
  }

  // p at y along one clip's knots (sorted by y), clamped to its ends
  function knotP(knots, y) {
    if (y <= knots[0].y) return knots[0].p;
    for (let k = 1; k < knots.length; k++) {
      const a = knots[k - 1], b = knots[k];
      if (y <= b.y) return b.y === a.y ? b.p : a.p + (y - a.y) / (b.y - a.y) * (b.p - a.p);
    }
    return knots[knots.length - 1].p;
  }

  function yToP(y) {
    if (!Y.length) return 0;
    if (y <= Y[0]) return P[0];
    // Last knot at or below y: at a boundary that is the next clip's start
    let k = Y.length - 1;
    while (k > 0 && Y[k] > y) k--;
    if (k === Y.length - 1) return P[k];
    return P[k] + (y - Y[k]) / (Y[k + 1] - Y[k]) * (P[k + 1] - P[k]);
  }

  function pToY(p) {
    if (!P.length) return 0;
    if (p <= P[0]) return Y[0];
    let k = P.length - 1;
    while (k > 0 && P[k] > p) k--;
    if (k === P.length - 1) return Y[k];
    if (Y[k + 1] === Y[k]) return Y[k]; // inside a gap
    return Y[k] + (p - P[k]) / (P[k + 1] - P[k]) * (Y[k + 1] - Y[k]);
  }

  const segIndexAt = (y) => {
    let i = 0;
    segs.forEach((seg, k) => { if (y >= seg.y0 - 1) i = k; });
    return i;
  };

  function nearestSnap(p) {
    let best = null;
    snaps.forEach(sn => { if (Math.abs(sn.p - p) <= s.magnet && (!best || Math.abs(sn.p - p) < Math.abs(best.p - p))) best = sn; });
    return best;
  }


  // --------------------------------------------------------------------------
  // 3. Navigation
  // --------------------------------------------------------------------------
  let overlayId = null;

  let detailId = null;
  window.addEventListener('detailStateChange', (e) => {
    detailId = e.detail.isOpen ? (e.detail.id || 'video') : null;
  });

  function closeOverlays() {
    if (detailId && window[DETAIL_CLOSERS[detailId]]) window[DETAIL_CLOSERS[detailId]]();
    if (overlayId && window[OVERLAY_CLOSERS[overlayId]]) window[OVERLAY_CLOSERS[overlayId]]();
  }

  function scrollToY(y, then) {
    closeOverlays();
    const dist = Math.abs(y - lenis.scroll);
    if (dist < 2) { then?.(); return; }
    // Short hops stay quick; crossing the whole site takes longer but caps at 2.2s
    const duration = reduceMotion ? 0 : gsap.utils.clamp(1.1, 2.2, 1.1 + dist / (window.innerHeight * 6));
    lenis.scrollTo(y, { duration, easing: expoInOut, immediate: reduceMotion, force: true, onComplete: () => then?.() });
  }

  function jumpToSection(i) {
    if (!ready) return;
    const seg = segs[i];
    scrollToY(seg.jump && marks.has(seg.jump) ? marks.get(seg.jump) : seg.y0);
  }
  const jumpToMark = (id) => ready && marks.has(id) && scrollToY(marks.get(id));

  function openOverlay(i) {
    const seg = segs[i];
    if (!ready || overlayId === seg.overlay.id) return;
    const open = () => window.dispatchEvent(new CustomEvent('open-view-all', { detail: { id: seg.overlay.id } }));
    // Land on the parent first so closing the overlay returns to the right place
    const here = lenis.scroll >= seg.y0 - 2 && lenis.scroll < seg.y1;
    if (here && !overlayId) open();
    else scrollToY(seg.y0, open);
  }

  // Overlay open → the playhead slides along V1 to the height of the V2 clip's
  // centre, then steps across onto it; closed → steps back off, then slides home.
  // hop.y blends V1 → V2 height, hop.x the sideways step. `hopOverlay` outlives
  // overlayId until the return trip lands, so the playhead knows where it's coming from.
  const hop = { y: 0, x: 0 };
  let hopTl = null;
  let hopOverlay = null;
  window.addEventListener('viewAllStateChange', (e) => {
    const { isOpen: open, id } = e.detail;
    overlayId = open ? (id ?? overlayId) : null;
    root.classList.toggle('is-on-v2', !!overlayId);
    segs.forEach(seg => {
      if (!seg.overlay) return;
      seg.overlay.clip.classList.toggle('is-live', seg.overlay.id === overlayId);
      seg.overlay.el.classList.toggle('is-active', seg.overlay.id === overlayId);
    });

    hopTl?.kill();
    const d = (t) => reduceMotion ? 0 : t;
    if (overlayId) {
      hopOverlay = segs.find(sg => sg.overlay?.id === overlayId)?.overlay ?? null;
      applyCollapse('handover');
      // Longer slides take a little longer, but a hop never drags
      const dist = hopOverlay ? Math.abs((hopOverlay.p0 + hopOverlay.p1) / 2 - yToP(lenis.scroll)) : 0;
      hopTl = gsap.timeline()
        .to(hop, { y: 1, duration: d(gsap.utils.clamp(0.35, 0.6, 0.35 + dist / 400)), ease: 'power3.inOut' })
        // The step lands with a small overshoot, like a clip snapping onto a track
        .to(hop, { x: 1, duration: d(0.28), ease: 'back.out(1.8)' });
    } else {
      hopTl = gsap.timeline({ onComplete: () => { hopOverlay = null; applyCollapse('handover'); } })
        .to(hop, { x: 0, duration: d(0.18), ease: 'power2.in' })
        .to(hop, { y: 0, duration: d(0.45), ease: 'expo.out' });
    }
  });

  // --------------------------------------------------------------------------
  // 4. Pointer: hover-to-open, scrub preview, click and drag
  // --------------------------------------------------------------------------
  let pointer = { x: -1, y: -1, inside: false };
  let wake = 0, wakeTarget = 0;        // 0..1, eased toward isOpen: brightens the tracks
  let isOpen = false;
  let openTimer = null;                // hover intent before expanding
  let labelsBox = null;                // union of the label rects, measured on reveal
  let ghostP = 0, ghostTarget = null;  // rail px, null = hidden
  let drag = null;

  window.addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY, inside: true };
    updateProximity();
    if (drag) onDrag(e);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    pointer.inside = false;
    updateProximity();
  });

  function updateProximity() {
    const b = body.getBoundingClientRect();
    const h = hit.getBoundingClientRect();
    const overHit = pointer.inside && pointer.x >= h.left && pointer.y >= h.top && pointer.y <= h.bottom;

    // Opening needs the pointer on the line (the hit strip, sized to it at rest);
    // staying open needs it on the opened strip or on the labels themselves (not the
    // empty column around them), so leaving drops them at once
    const keep = isOpen && labelsBox && pointer.inside
      && pointer.x >= labelsBox.left && pointer.y >= labelsBox.top && pointer.y <= labelsBox.bottom;
    if (drag || keyboardFocus() || (isOpen && (overHit || keep))) { cancelOpen(); setOpen(true); }
    else if (overHit) scheduleOpen();
    else { cancelOpen(); setOpen(false); }

    const overTrack = isOpen && overHit && pointer.y >= b.top && pointer.y <= b.bottom;
    if (overTrack || drag) {
      const p = gsap.utils.clamp(0, H, pointer.y - b.top);
      const snap = nearestSnap(p);
      ghostTarget = snap ? snap.p : p;
      if (!ghost.classList.contains('is-on')) ghostP = ghostTarget;
      ghost.classList.add('is-on');
    } else {
      ghostTarget = null;
      ghost.classList.remove('is-on');
    }
  }

  function setOpen(open) {
    if (open && !isOpen) reveal();
    else if (!open && isOpen) conceal();
  }

  function scheduleOpen() {
    if (isOpen || openTimer) return;
    if (s.openDelay <= 0) { setOpen(true); return; }
    openTimer = setTimeout(() => { openTimer = null; setOpen(true); updateProximity(); }, s.openDelay);
  }
  function cancelOpen() {
    clearTimeout(openTimer);
    openTimer = null;
  }

  // The labels sit in masks, so the buttons' boxes don't move while they rise.
  // Padded so the gap between the list and the bar's hit strip still counts.
  function measureLabels() {
    const rects = allLabels().map(btn => btn.getBoundingClientRect());
    const PAD = 12;
    labelsBox = {
      left: Math.min(...rects.map(r => r.left)) - PAD,
      top: Math.min(...rects.map(r => r.top)) - PAD,
      bottom: Math.max(...rects.map(r => r.bottom)) + PAD
    };
  }

  function reveal() {
    isOpen = true;
    wakeTarget = 1;
    root.classList.add('is-open');
    applyCollapse('expand');
    measureLabels();
    // Labels rise out of their masks outward from the pointer, not in DOM order
    const byDistance = allLabels()
      .map(btn => { const r = btn.getBoundingClientRect(); return { btn, d: Math.abs(r.top + r.height / 2 - pointer.y) }; })
      .sort((a, b) => a.d - b.d)
      .map(o => labelText(o.btn));
    gsap.to(byDistance, { yPercent: 0, duration: reduceMotion ? 0 : 0.42, ease: 'power4.out', stagger: reduceMotion ? 0 : 0.028, overwrite: true });
    gsap.to(scrim, { opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
  }

  function conceal() {
    isOpen = false;
    wakeTarget = 0;
    root.classList.remove('is-open');
    applyCollapse('collapse');
    // Everything drops together and fast: closing is a cut, opening is the reveal
    gsap.to(allLabels().map(labelText), { yPercent: 110, duration: reduceMotion ? 0 : 0.16, ease: 'power2.in', overwrite: true });
    gsap.to(scrim, { opacity: 0, duration: 0.2, ease: 'power2.in', overwrite: true });
  }

  // Only keyboard focus holds the rail open. A mouse click also focuses the label,
  // but :focus-visible stays off for it, so the pointer alone decides.
  const keyboardFocus = () => !!root.querySelector(':focus-visible');
  root.addEventListener('focusin', () => { if (keyboardFocus()) setOpen(true); });
  root.addEventListener('focusout', () => requestAnimationFrame(updateProximity));

  hit.addEventListener('pointerdown', (e) => {
    if (!ready || e.button !== 0) return;
    e.preventDefault();
    hit.setPointerCapture(e.pointerId);
    drag = { startY: e.clientY, moved: false };
    root.classList.add('is-dragging');
  });

  function onDrag(e) {
    if (!drag.moved && Math.abs(e.clientY - drag.startY) < 4) return;
    if (!drag.moved) { drag.moved = true; closeOverlays(); }
    const p = gsap.utils.clamp(0, H, e.clientY - body.getBoundingClientRect().top);
    lenis.scrollTo(pToY(p), { immediate: true, force: true });
  }

  hit.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const p = gsap.utils.clamp(0, H, e.clientY - body.getBoundingClientRect().top);
    const snap = nearestSnap(p);
    if (!drag.moved) scrollToY(snap ? snap.y : pToY(p));
    else if (snap) lenis.scrollTo(snap.y, { duration: 0.5, easing: gsap.parseEase('power3.out'), force: true });
    drag = null;
    root.classList.remove('is-dragging');
    updateProximity();
  });
  hit.addEventListener('pointercancel', () => { drag = null; root.classList.remove('is-dragging'); });

  // --------------------------------------------------------------------------
  // 5. Frame loop
  // --------------------------------------------------------------------------
  const lastRendered = { p: -1, seg: -1, sub: null, surface: '' };
  // Last values written, so a still page costs no style writes: --wake on the
  // root restyles the whole rail, and each gsap.set is a transform write
  const lastWritten = { wake: '', idle: null, ph: null, phX: null, tickY: null, tickOn: null, ghost: null };
  let lastMoveAt = performance.now();
  let lastScroll = lenis.scroll;

  gsap.ticker.add(() => {
    if (!ready) return;
    const now = performance.now();
    // Frame-rate independent lerps (LEARNED: normalise with deltaRatio)
    const dr = gsap.ticker.deltaRatio();
    const ease = (k) => 1 - Math.pow(1 - k, dr);

    // Snap the last thousandth, or the lerp would creep (and write) forever
    wake += (wakeTarget - wake) * ease(0.16);
    if (Math.abs(wakeTarget - wake) < 0.001) wake = wakeTarget;
    const wakeStr = wake.toFixed(3);
    if (wakeStr !== lastWritten.wake) {
      lastWritten.wake = wakeStr;
      root.style.setProperty('--wake', wakeStr);
    }

    const y = lenis.scroll;
    if (Math.abs(y - lastScroll) > 0.5) lastMoveAt = now;
    lastScroll = y;
    const idle = !isOpen && !drag && !overlayId && now - lastMoveAt > s.idleDelay;
    if (idle !== lastWritten.idle) {
      lastWritten.idle = idle;
      root.classList.toggle('is-idle', idle);
    }

    const pV1 = yToP(y);
    const segI = segIndexAt(y);
    const seg = segs[segI];

    // At rest the drawn line hands over to the next section's clip
    if (segI !== activeSeg) {
      const from = activeSeg;
      activeSeg = segI;
      applyCollapse('handover', from);
    }

    // Playhead: slides on V1 toward the V2 clip's centre (hop.y), then steps across (hop.x)
    const pV2 = hopOverlay ? (hopOverlay.p0 + hopOverlay.p1) / 2 : pV1;
    const ph = pV1 + (pV2 - pV1) * hop.y;
    const phX = -s.laneGap * hop.x;
    if (ph !== lastWritten.ph || phX !== lastWritten.phX) {
      lastWritten.ph = ph;
      lastWritten.phX = phX;
      gsap.set(playhead, { y: ph, x: phX });
    }
    const tickOn = hop.y > 0.05;
    if (pV1 !== lastWritten.tickY || tickOn !== lastWritten.tickOn) {
      lastWritten.tickY = pV1;
      lastWritten.tickOn = tickOn;
      gsap.set(leftTick, { y: pV1, autoAlpha: tickOn ? 1 : 0 });
    }

    if (Math.abs(pV1 - lastRendered.p) > 0.2) {
      lastRendered.p = pV1;
      // Played portion of each clip fills in, like a render bar
      segs.forEach(sg => {
        const f = gsap.utils.clamp(0, 1, (pV1 - sg.p0) / (sg.p1 - sg.p0));
        sg.fill.style.transform = `scaleY(${f})`;
      });
    }

    // Active section and sub
    let subI = null;
    seg.subs.forEach((sub, k) => { if (marks.has(sub.marks[0]) && y >= marks.get(sub.marks[0]) - 2) subI = k; });
    if (segI !== lastRendered.seg || subI !== lastRendered.sub) {
      lastRendered.seg = segI;
      lastRendered.sub = subI;
      segs.forEach((sg, k) => {
        sg.label.classList.toggle('is-active', k === segI);
        sg.label.toggleAttribute('aria-current', false);
        sg.clip.classList.toggle('is-active', k === segI);
        sg.subs.forEach((sub, j) => {
          const on = k === segI && j === subI;
          sub.el.classList.toggle('is-active', on);
          sub.ticks.forEach(t => t.classList.toggle('is-active', on));
          sub.el.toggleAttribute('aria-current', false);
        });
      });
      const current = subI !== null ? seg.subs[subI].el : seg.label;
      current.setAttribute('aria-current', 'location');
    }

    // Surface under the rail: overlays are dark; otherwise the section decides
    const past = (id) => id && marks.has(id) && y >= marks.get(id) - 1;
    const surface = !overlayId && past(seg.lightAt) && !past(seg.darkAt) ? 'light' : 'dark';
    if (surface !== lastRendered.surface) {
      lastRendered.surface = surface;
      root.dataset.surface = surface;
    }

    if (ghostTarget !== null) {
      ghostP += (ghostTarget - ghostP) * ease(0.3);
      if (Math.abs(ghostTarget - ghostP) < 0.1) ghostP = ghostTarget;
      if (ghostP !== lastWritten.ghost) {
        lastWritten.ghost = ghostP;
        gsap.set(ghost, { y: ghostP });
      }
    }
  });

  // --------------------------------------------------------------------------
  // 6. Lifecycle
  // --------------------------------------------------------------------------
  window.addEventListener('resize', scheduleLayout);

  // Other navigators (the directory) go through the rail, so a section jump or a
  // View All open behaves the same wherever it's clicked. Ids are RAIL_MAP ids.
  const segIndex = (id) => segs.findIndex(seg => seg.id === id);

  return {
    goToMark: jumpToMark, // a scrollMarks id, for stops finer than a section
    goToSection(id) { const i = segIndex(id); if (i >= 0) jumpToSection(i); },
    openViewAll(id) { const i = segs.findIndex(seg => seg.overlay?.id === id); if (i >= 0) openOverlay(i); },
    settings: s,
    setSettings(next) {
      Object.assign(s, next);
      layout();
    },
    layout
  };
}
