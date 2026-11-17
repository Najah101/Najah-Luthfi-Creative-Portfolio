// A horizontal swipe on `el`: onSwipe(1) for a swipe to the left (next, the way
// a page is pulled on), onSwipe(-1) for one to the right (previous). Used by the
// mobile carousel and both viewers, so a thumb pages everything the same way.
//
// Touch events, passive: a vertical swipe is left to the browser (the page
// scrolls as usual) and nothing here ever blocks scrolling. A swipe counts when
// the finger travels SWIPE_MIN px, mostly sideways, and either goes far or goes
// fast, so a slow nudge while reading isn't taken for a page turn.
// `ignore(e)` → true for a touch that belongs to something else (a video's
// own controls, a scroll post's pan).

const SWIPE_MIN = 40;        // px of sideways travel
const SIDEWAYS = 1.4;        // horizontal travel must beat vertical by this much
const FAST_PX_PER_MS = 0.3;  // a flick: short but quick
const FAR = 90;              // px: far enough at any speed

export function onSwipe(el, handler, { ignore } = {}) {
  let start = null;

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || ignore?.(e)) { start = null; return; }
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY, at: performance.now() };
  }, { passive: true });

  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const speed = Math.abs(dx) / Math.max(1, performance.now() - start.at);
    start = null;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * SIDEWAYS) return;
    if (Math.abs(dx) < FAR && speed < FAST_PX_PER_MS) return;
    handler(dx < 0 ? 1 : -1);
  }, { passive: true });

  el.addEventListener('touchcancel', () => { start = null; }, { passive: true });
}
