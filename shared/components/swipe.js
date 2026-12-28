// Swipes on `el`, used by the mobile carousel and both viewers, so a thumb pages
// and closes everything the same way.
//   onSwipe      handler(1) for a swipe to the left (next, the way a page is
//                pulled on), handler(-1) for one to the right (previous)
//   onSwipeDown  handler() for a swipe down (both viewers: close)
//
// Touch events, passive: scrolling is left to the browser and nothing here ever
// blocks it. A swipe counts when the finger travels SWIPE_MIN px, mostly along
// one axis, and either goes far or goes fast, so a slow nudge while reading
// isn't taken for a page turn.
// `ignore(e)` → true for a touch that belongs to something else (a video's
// own controls, a scroll post's pan, details scrolled partway).

const SWIPE_MIN = 40;        // px of travel
const STRAIGHT = 1.4;        // travel along the axis must beat the other by this much
const FAST_PX_PER_MS = 0.3;  // a flick: short but quick
const FAR = 90;              // px: far enough at any speed

// `along` and `across` pick the axis out of the finger's { dx, dy }
function trackSwipe(el, { along, across, ignore }, handler) {
  let start = null;

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || ignore?.(e)) { start = null; return; }
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY, at: performance.now() };
  }, { passive: true });

  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const t = e.changedTouches[0];
    const moved = { dx: t.clientX - start.x, dy: t.clientY - start.y };
    const travel = along(moved);
    const speed = Math.abs(travel) / Math.max(1, performance.now() - start.at);
    start = null;
    if (Math.abs(travel) < SWIPE_MIN || Math.abs(travel) < Math.abs(across(moved)) * STRAIGHT) return;
    if (Math.abs(travel) < FAR && speed < FAST_PX_PER_MS) return;
    handler(travel);
  }, { passive: true });

  el.addEventListener('touchcancel', () => { start = null; }, { passive: true });
}

const dx = (moved) => moved.dx;
const dy = (moved) => moved.dy;

export function onSwipe(el, handler, { ignore } = {}) {
  trackSwipe(el, { along: dx, across: dy, ignore }, (travel) => handler(travel < 0 ? 1 : -1));
}

export function onSwipeDown(el, handler, { ignore } = {}) {
  // Zoomed in with a pinch, a finger moving down is looking around the picture;
  // over a full-screen video it belongs to the browser's player
  const isElsewhere = (e) => window.visualViewport?.scale > 1.01
    || !!document.fullscreenElement || !!ignore?.(e);
  trackSwipe(el, { along: dy, across: dx, ignore: isElsewhere }, (travel) => { if (travel > 0) handler(); });
}
