import gsap from 'gsap';
import './viewer-nav.css';
import { perfTier } from '../perf/perf-tier.js';

// Paging for the full-screen viewers (the stills viewer and the video detail):
// hairline prev/next chevrons, an 01 / 30 counter whose number rolls in the
// direction of travel, and the filmstrip slide between two layers with a
// horizontal motion blur driven by their speed. Each viewer owns its layers,
// its keys and what a page holds; this owns how paging looks and moves, so
// both viewers page the same way.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export const pad = (n) => String(n).padStart(2, '0');

// Blur px per px/frame of slide speed, and its ceiling. At the slide's peak
// (~150px a frame on a 1440px screen) this reaches the cap: a whip, not a smear.
const BLUR_PER_SPEED = 0.12;
const BLUR_MAX = 18;

const ARROW = (d) => `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <path d="${d}" />
  </svg>`;

// The hairline chevrons, for any viewer control that pages the same way
export const ARROW_PREV = ARROW('M15,4 L7,12 L15,20');
export const ARROW_NEXT = ARROW('M9,4 L17,12 L9,20');

// Rolls the number in `mask` to `text` in the direction of travel (dir 1 or
// -1; 0 = set without rolling). The mask holds one element, cloned per roll.
export function rollCount(mask, text, dir = 0) {
  // The newest number; any older one is still rolling out from a quick click
  const old = mask.lastElementChild;
  [...mask.children].forEach(el => { if (el !== old) el.remove(); });
  if (!dir || reduceMotion.matches) {
    gsap.killTweensOf(old);
    old.textContent = text;
    gsap.set(old, { clearProps: 'transform' });
    return;
  }
  const incoming = old.cloneNode();
  incoming.textContent = text;
  mask.appendChild(incoming);
  gsap.killTweensOf(old);
  // One shared duration and ease, no delay: the two numbers stay exactly one
  // line apart the whole roll, so they never overlap in the mask
  const roll = { duration: 0.5, ease: 'power3.inOut' };
  gsap.to(old, { yPercent: -100 * dir, ...roll, onComplete: () => old.remove() });
  gsap.fromTo(incoming, { yPercent: 100 * dir }, { yPercent: 0, ...roll });
}

// Where a viewer closes to after paging: of `els` (every copy of the current
// page's tile), the one on screen nearest the screen centre, or null.
export function nearestVisible(els) {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  let best = null;
  let bestDist = Infinity;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (!r.width || r.right <= 0 || r.left >= window.innerWidth || r.bottom <= 0 || r.top >= window.innerHeight) continue;
    const dist = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
    if (dist < bestDist) { best = el; bestDist = dist; }
  }
  return best;
}

// `noun` names the arrows for screen readers ("Previous still"); `blurId` is
// the slide's SVG filter id, unique per viewer. Controls start transparent:
// each viewer fades them in with its own entrance.
export function createViewerNav(root, { noun, blurId }) {
  root.insertAdjacentHTML('beforeend', `
    <svg class="viewer-nav-defs" aria-hidden="true">
      <filter id="${blurId}" x="-10%" y="0" width="120%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="0 0" />
      </filter>
    </svg>
    <button class="viewer-chevron viewer-arrow is-prev" data-cursor-icon="left" aria-label="Previous ${noun}">${ARROW_PREV}</button>
    <button class="viewer-chevron viewer-arrow is-next" data-cursor-icon="right" aria-label="Next ${noun}">${ARROW_NEXT}</button>
    <p class="viewer-counter" aria-live="polite">
      <span class="viewer-count-mask"><span class="viewer-count">01</span></span>
      <span class="viewer-count-sep">/</span>
      <span class="viewer-total">01</span>
    </p>`);

  const prev = root.querySelector('.viewer-arrow.is-prev');
  const next = root.querySelector('.viewer-arrow.is-next');
  const counter = root.querySelector('.viewer-counter');
  const countMask = counter.querySelector('.viewer-count-mask');
  const totalEl = counter.querySelector('.viewer-total');
  const blurFe = root.querySelector(`#${blurId} feGaussianBlur`);

  let renderedBlur = 0;
  function setBlur(amount) {
    // Each write re-filters both layers, so write only on a visible change
    const rounded = Math.round(amount * 2) / 2;
    if (rounded === renderedBlur) return;
    renderedBlur = rounded;
    blurFe.setAttribute('stdDeviation', `${rounded} 0`);
  }

  // One page only: no arrows, no counter
  function setTotal(total) {
    totalEl.textContent = pad(total);
    [prev, next, counter].forEach(el => { el.hidden = total < 2; });
  }

  // `n` is 1-based. The current number rolls through a mask in the direction
  // of travel; the total holds still. dir 0 = set without rolling.
  function setCount(n, dir = 0) {
    rollCount(countMask, pad(n), dir);
  }

  // Pulls `out` off one side as `inc` comes in from the other. `distance` is
  // how far each travels (default: the viewport width; a viewer that clips
  // the slide to a frame passes the frame's width, so the two stay butted
  // together). `onProgress(p)` runs every frame (0 → 1) for anything that
  // travels with the slide. On completion `inc` is left in place with its
  // slide styles cleared; `out` is the caller's to clear. Returns the tween:
  // progress(1) lands it at once.
  function slide({ out, inc, dir, distance = window.innerWidth, onProgress, onComplete }) {
    const done = () => {
      setBlur(0);
      out.style.filter = inc.style.filter = '';
      gsap.set(inc, { clearProps: 'transform,opacity' });
      onComplete?.();
    };

    if (reduceMotion.matches) {
      gsap.set(inc, { opacity: 0 });
      return gsap.timeline({ onComplete: done })
        .to(out, { opacity: 0, duration: 0.3, ease: 'power1.inOut' }, 0)
        .to(inc, { opacity: 1, duration: 0.3, ease: 'power1.inOut' }, 0)
        .call(() => onProgress?.(1), null, 0.15);
    }

    // Next enters from the right and pushes the current page off left, the
    // way a swipe (and a scroll post's pan) moves
    const W = distance;
    const side = dir;
    const state = { p: 0 };
    let lastP = 0;
    // Lite slides sharp: the blur re-filters both full-screen layers every frame (Najah, PLAN.md 10.11)
    const blur = perfTier() !== 'lite';
    gsap.set(inc, { x: side * W });
    if (blur) out.style.filter = inc.style.filter = `url(#${blurId})`;
    // Slow out of the frame, fast across, soft landing: power4 keeps both ends
    // still enough that the blur only lives in the middle of the pull
    return gsap.to(state, {
      p: 1,
      duration: 0.8,
      ease: 'power4.inOut',
      onUpdate: () => {
        const p = state.p;
        gsap.set(out, { x: -side * W * p });
        gsap.set(inc, { x: side * W * (1 - p) });
        // Per-60fps-frame speed, so the blur reads the same at any refresh rate
        const speed = Math.abs(p - lastP) * W / gsap.ticker.deltaRatio(60);
        lastP = p;
        if (blur) setBlur(Math.min(speed * BLUR_PER_SPEED, BLUR_MAX));
        onProgress?.(p);
      },
      onComplete: done,
    });
  }

  return { prev, next, counter, controls: [prev, next, counter], setTotal, setCount, setBlur, slide };
}
