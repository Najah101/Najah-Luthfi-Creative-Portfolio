import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { perfTier } from '../../shared/perf/perf-tier.js';

gsap.registerPlugin(ScrollTrigger, CustomEase);

// --------------------------------------------------------------------------
// Stepped Scroll: one gesture = one stop, with vertical motion blur
// --------------------------------------------------------------------------
// Between stops[0] and the last stop, wheel/keys never scroll freely: they move to
// the neighbouring stop (about.js measureLayout() measures the stops).
// `blurFe` is the feGaussianBlur of About's own #about-motion-blur filter.
// `onLand(index)` runs whenever the page settles on (or near) a stop inside About.

// Step between shots: a snappy easy-ease. It leaves quickly, then spends the
// back half gliding in, so the move feels decisive without a lurch.
CustomEase.create('aboutStep', '0.6, 0, 0.2, 1');
const STEP = { duration: 1.05, easing: gsap.parseEase('aboutStep') };
// The wipe gets a softer cubic in-out so the rotating front and slate entrance read
const WIPE = { duration: 1.2, easing: gsap.parseEase('power2.inOut') };
// Long jumps (nav link from another section)
const LONG_JUMP = { duration: 1.8, easing: gsap.parseEase('expo.inOut') };

const STOP_EPS = 4;          // px tolerance for "at a stop"
const GESTURE_GAP_MS = 140;  // trackpad momentum keeps firing; a gap means a new gesture
const HELD_DELTA_MIN = 50;   // px; a wheel notch (100 on Windows) or a live swipe, not a momentum tail
const LINE_PX = 16;          // deltaMode 1 (Firefox wheel) counts lines
const MAX_BLUR = 12;         // px stdDeviation at peak velocity
const BLUR_PER_PX = 0.22;    // blur per px/frame of scroll velocity
const ARRIVE_LERP = 0.1;     // = Lenis's own wheel lerp in main.js, so arriving glides like a scroll

// `free` (the mobile layout): About scrolls under the thumb like the rest of
// the page. No wheel or key stepping (a phone sends neither), and no settling
// on the nearest stop, which on touch would yank the page out from under a
// finger mid-read, and would never let a part taller than the screen be read
// to its end. goToStop still serves the About links and REC.
export function initStepper({ section, lenis, getStops, blurFe, reduceMotion, onLand, free = false }) {
  const panels = [...section.querySelectorAll(':scope > .about-part')];
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  let stepping = false;
  let blurring = false;
  // Ids of the overlays open now (works, stills, video, still): a View All and
  // a viewer can be open together, and closing one must not unpause under the other
  const openOverlays = new Set();
  const overlayOpen = () => openOverlays.size > 0;
  let gestureSpent = false;
  let lastWheelAt = 0;
  let lastWheelMag = 0;
  let finishTimer = null;

  const trackOverlay = (e) => {
    if (e.detail.isOpen) openOverlays.add(e.detail.id);
    else openOverlays.delete(e.detail.id);
  };
  window.addEventListener('viewAllStateChange', trackOverlay);
  window.addEventListener('detailStateChange', trackOverlay);

  const lastStop = () => getStops()[getStops().length - 1];

  function inLockZone(y, dir) {
    const stops = getStops();
    if (!stops.length) return false;
    return dir > 0
      ? y >= stops[0] - STOP_EPS && y < lastStop() - STOP_EPS
      : y > stops[0] + STOP_EPS && y <= lastStop() + STOP_EPS;
  }

  function neighbourStop(y, dir) {
    const stops = getStops();
    if (dir > 0) return stops.findIndex(s => s > y + STOP_EPS);
    for (let i = stops.length - 1; i >= 0; i--) {
      if (stops[i] < y - STOP_EPS) return i;
    }
    return -1;
  }

  function nearestStop(y) {
    const stops = getStops();
    let best = 0;
    stops.forEach((s, i) => { if (Math.abs(s - y) < Math.abs(stops[best] - y)) best = i; });
    return best;
  }

  function finishStep() {
    clearTimeout(finishTimer);
    stepping = false;
    blurring = false;
    blurFe.setAttribute('stdDeviation', '0 0');
    panels.forEach(p => p.classList.remove('is-stepping'));
    onLand(nearestStop(scrollY()));
  }

  function goToStop(index) {
    const stops = getStops();
    if (!lenis || index < 0 || index >= stops.length) return;
    const y = scrollY();
    const target = stops[index];
    const from = nearestStop(y);

    stepping = true;

    // Reduced motion cuts to the next stop instead of travelling there: no glide,
    // no blur. The frame and lights follow on the same cut (viewfinder.js ticker).
    if (reduceMotion) {
      // Fallback first: an immediate scrollTo calls onComplete synchronously,
      // and finishStep clears this timer
      clearTimeout(finishTimer);
      finishTimer = setTimeout(finishStep, 250);
      lenis.scrollTo(target, { immediate: true, lock: true, onComplete: finishStep });
      return;
    }

    let move = STEP;
    if (Math.abs(target - y) > window.innerHeight * 1.5) move = LONG_JUMP;
    else if (index === 0 || (from === 0 && index === 1)) move = WIPE;

    // The wipe copy covers the in-flow panels during the wipe, so blur would be wasted
    // there. Lite steps sharp: the blur re-filters a full-screen part every frame (Najah, PLAN.md 10.11)
    blurring = move !== WIPE && perfTier() !== 'lite';
    if (blurring) panels.forEach(p => p.classList.add('is-stepping'));

    lenis.scrollTo(target, {
      duration: move.duration,
      easing: move.easing,
      lock: true,
      onComplete: finishStep
    });
    // Lenis skips onComplete when it's locked or stopped; never leave the stepper stuck
    clearTimeout(finishTimer);
    finishTimer = setTimeout(finishStep, move.duration * 1000 + 250);
  }

  function step(dir) {
    goToStop(neighbourStop(scrollY(), dir));
  }

  // Capture phase on window runs before Lenis's own wheel listener, so stopping
  // propagation here keeps Lenis from also smooth-scrolling the same gesture.
  window.addEventListener('wheel', (e) => {
    if (free || overlayOpen() || e.ctrlKey) return;
    const dir = Math.sign(e.deltaY);
    if (!dir) return;

    const now = performance.now();
    const sinceLast = now - lastWheelAt;
    lastWheelAt = now;
    const mag = Math.abs(e.deltaY) * (e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? window.innerHeight : 1);
    const prevMag = lastWheelMag;
    lastWheelMag = mag;

    if (!stepping && !inLockZone(scrollY(), dir)) {
      // Arriving at the form: the gesture that brings the page down to stops[0] ends
      // there. Lenis glides toward its target after the wheel stops, so a fling's
      // target would otherwise sail on past the form into the wipe. Clamp it, and
      // count the gesture as spent so its momentum can't fire the first step either;
      // the wipe waits for a fresh gesture. Only from above: past the last stop the
      // target is beyond stops[0] too, and clamping there would rewind the page.
      const stops = getStops();
      const arriving = dir > 0 && stops.length && lenis && scrollY() < stops[0]
        && lenis.targetScroll + e.deltaY > stops[0];
      gestureSpent = !!arriving;
      if (!arriving) return;
      e.preventDefault();
      e.stopPropagation();
      lenis.scrollTo(stops[0], { lerp: ARRIVE_LERP });
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (stepping) return;
    // A wheel that never pauses is one endless gesture, so the gap rule alone would
    // step once and then ignore it. Once the step has landed, a gesture still being
    // driven steps again: wheel notches and a live swipe hold their size, while
    // momentum only decays, so a fling's tail still can't fire a second step.
    const held = mag >= HELD_DELTA_MIN && mag >= prevMag;
    if (gestureSpent && sinceLast < GESTURE_GAP_MS && !held) return;
    gestureSpent = true;
    step(dir);
  }, { capture: true, passive: false });

  const KEY_DIR = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
  window.addEventListener('keydown', (e) => {
    let dir = KEY_DIR[e.key];
    if (free || !dir || overlayOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    // Space presses a focused control (row toggle, graph node, link tile); only
    // with nothing focused does it page
    if (e.key === ' ' && e.target instanceof Element
      && e.target.closest('button, a[href], [role="button"], [tabindex]:not([tabindex="-1"])')) return;
    if (e.key === ' ' && e.shiftKey) dir = -1;

    if (!stepping && !inLockZone(scrollY(), dir)) return;
    e.preventDefault();
    if (stepping || e.repeat) return;
    step(dir);
  });

  // Anything that leaves the page parked between stops inside About (scrollbar drag,
  // Lenis overshooting off the runway into the wipe) settles on the nearest stop.
  // Free: the page rests wherever the thumb leaves it; only the EDL's close-on-
  // leave still needs to know where that is.
  ScrollTrigger.addEventListener('scrollEnd', () => {
    const stops = getStops();
    if (stepping || overlayOpen() || !stops.length) return;
    // A slow frame early in a jump (rail, directory, scroll cue) also counts as a
    // scrollEnd; the page isn't parked while Lenis is still carrying it
    if (lenis?.isScrolling === 'smooth') return;
    const y = scrollY();
    if (y <= stops[0] + STOP_EPS || y >= lastStop() - STOP_EPS) return;
    const i = nearestStop(y);
    if (!free && Math.abs(stops[i] - y) > STOP_EPS) goToStop(i);
    onLand(i);
  });

  // Velocity-driven blur, once per tick after Lenis has moved
  let lastY = scrollY();
  gsap.ticker.add(() => {
    const y = scrollY();
    const velocity = Math.abs(y - lastY) / gsap.ticker.deltaRatio();
    lastY = y;
    if (!blurring) return;
    const amount = Math.min(MAX_BLUR, velocity * BLUR_PER_PX);
    blurFe.setAttribute('stdDeviation', `0 ${amount.toFixed(1)}`);
  });

  // Anchor navigation into About lands on the slate's stop
  document.querySelectorAll('a[href="#about"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (lenis) {
        goToStop(1);
      } else {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Idle = free to step: not mid-step and no overlay above About
  // About's own overlays (the privacy sheet) report here directly: they aren't
  // part of the cross-section events
  const setOverlay = (id, isOpen) => trackOverlay({ detail: { id, isOpen } });

  return { goToStop, setOverlay, isIdle: () => !stepping && !overlayOpen() };
}
