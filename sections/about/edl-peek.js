import gsap from 'gsap';
import { experience } from '../../shared/content/about.js';
import { prefersReducedMotion } from './reduced-motion.js';

// Hovering an experience row holds a photo from that job up beside the pointer.
// It trails the pointer like a print in a hand: eased follow, and a lean into the
// direction it's being dragged that settles as it catches up. It sits right of
// the pointer and swaps to the left near the table's right edge. Moving to another
// row crossfades to the new print (a wipe per row was too busy, Najah). Mouse
// only; reduced motion keeps the photo but drops the trail, lean and wipe.
const PEEK_OFFSET = 36;    // px between the pointer and the print's near edge
const PEEK_FOLLOW = 0.16;  // per-frame catch-up at 60fps: heavier than the cursor
const PEEK_LEAN = 0.045;   // deg of lean per px the print is behind the pointer
const PEEK_LEAN_MAX = 7;   // deg

export function initEdlPeek(wrap, list, isBlocked) {
  if (!wrap || !list) return null;
  const reduce = prefersReducedMotion();
  const photoOf = new Map(experience.map(item => [item.id, item.photo]));

  const peek = document.createElement('div');
  peek.className = 'edl-peek';
  peek.setAttribute('aria-hidden', 'true');
  // Two stacked prints so a row change can crossfade: the new one fades up over
  // the old, which then drops out of sight underneath
  const prints = [0, 1].map(() => {
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    peek.appendChild(img);
    return img;
  });
  let front = 0;
  wrap.appendChild(peek);

  const target = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  let rotation = 0;
  let shown = false;
  let currentRow = null;
  let preloaded = false;

  function aim(e) {
    const r = wrap.getBoundingClientRect();
    const w = peek.offsetWidth;
    const h = peek.offsetHeight;
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    target.x = px + PEEK_OFFSET + w > r.width ? px - PEEK_OFFSET - w : px + PEEK_OFFSET;
    target.y = gsap.utils.clamp(0, Math.max(0, r.height - h), py - h / 2);
  }

  function tick() {
    const k = reduce ? 1 : 1 - Math.pow(1 - PEEK_FOLLOW, gsap.ticker.deltaRatio());
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    rotation = reduce ? 0 : gsap.utils.clamp(-PEEK_LEAN_MAX, PEEK_LEAN_MAX, (target.x - pos.x) * PEEK_LEAN);
    gsap.set(peek, { x: pos.x, y: pos.y, rotation });
  }

  function show(row) {
    const src = photoOf.get(row.dataset.id);
    if (!src) return hide();
    if (row === currentRow && shown) return;
    currentRow = row;

    if (shown) {
      // Already up: crossfade, quick enough to keep pace with a pointer
      // running down the list
      const next = 1 - front;
      const incoming = prints[next];
      const outgoing = prints[front];
      front = next;
      incoming.src = src;
      gsap.killTweensOf(prints);
      gsap.set(incoming, { zIndex: 1 });
      gsap.set(outgoing, { zIndex: 0 });
      gsap.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration: reduce ? 0 : 0.22, ease: 'power1.out',
        onComplete: () => gsap.set(outgoing, { opacity: 0 }) });
      return;
    }

    shown = true;
    gsap.killTweensOf(prints);
    prints[front].src = src;
    gsap.set(prints[front], { opacity: 1, zIndex: 1 });
    gsap.set(prints[1 - front], { opacity: 0, zIndex: 0 });
    // Arrives where the pointer is, not trailing in from where it last left
    pos.x = target.x;
    pos.y = target.y;
    gsap.ticker.add(tick);
    gsap.killTweensOf(peek, 'clipPath');
    gsap.set(peek, { visibility: 'visible' });
    if (reduce) {
      gsap.set(peek, { clipPath: 'inset(0% 0% 0% 0%)' });
      return;
    }
    // Only the first appearance wipes, top to bottom (Najah), and leaves the
    // same way. expo.out: the print is there almost at once and the last
    // sliver eases in
    gsap.fromTo(peek, { clipPath: 'inset(0% 0% 100% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'expo.out' });
  }

  function hide() {
    currentRow = null;
    if (!shown) return;
    shown = false;
    gsap.killTweensOf(peek, 'clipPath');
    const done = () => {
      gsap.ticker.remove(tick);
      gsap.set(peek, { visibility: 'hidden' });
    };
    if (reduce) {
      gsap.set(peek, { clipPath: 'inset(100% 0% 0% 0%)' });
      done();
      return;
    }
    // Quicker than it came, and pulled down out of sight like the cells' masks
    gsap.to(peek, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.3, ease: 'power2.in', onComplete: done });
  }

  list.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || isBlocked()) return;
    const row = e.target.closest('.edl-row');
    if (!row || row === currentRow) return;
    if (!preloaded) {
      preloaded = true;
      photoOf.forEach(src => { if (src) new Image().src = src; });
    }
    aim(e);
    show(row);
  });
  list.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && shown) aim(e);
  });
  list.addEventListener('pointerleave', hide);

  return { hide };
}
