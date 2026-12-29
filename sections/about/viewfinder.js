import gsap from 'gsap';
import { LIGHT_NAMES, lightVars } from './film-light.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';

// --------------------------------------------------------------------------
// Travelling Viewfinder Frame and the backdrop's relighting
// --------------------------------------------------------------------------
// The frame hugs each shot's content and the backdrop relights per shot, both on one
// paused timeline each, scrubbed by a smoothed copy of the scroll position between
// the first and last stop. about.js measures the stops and hands them to build().

// Numbers only: GSAP interpolates digits inside strings, so never tween text here.
// A phone's gutter is 16px, so the frame stands just inside it there rather
// than 28px out, past the screen's edge (with REC clipped)
const FRAME_PAD = isMobileLayout() ? 10 : 28;

// Mobile scrolls freely, so the page rests anywhere, not only on a stop: there the
// frame rides the page with its shot, and crosses to the next one within this share
// of a screen, as the gap between the two passes the middle; a shorter gap (the
// scenes') gets a quicker crossing, down to the least share that still reads as a move. Moving evenly from stop
// to stop, as the desktop's does, left it (and REC) lying across the text mid-way.
const FREE = isMobileLayout();
const FREE_CROSSING = 0.3;
const FREE_CROSSING_MIN = 0.12;

// Width and height are layout, so only write when the frame has really moved:
// on a settled stop the lerps converge and the ticker stops touching the DOM.
const FRAME_EPS = 0.05; // px, under anything visible

// Frame rect around a content rect as it will sit in the viewport at stopY.
function frameAround(rect, stopY) {
  return {
    x: rect.left - FRAME_PAD,
    y: rect.top + window.scrollY - stopY - FRAME_PAD,
    w: rect.width + FRAME_PAD * 2,
    h: rect.height + FRAME_PAD * 2
  };
}

export function createViewfinder({ app, section, backdrop, reduceMotion, getScrollY, getWipeProgress, onPause, onRecFocus }) {
  const existingVf = document.getElementById('about-viewfinder');
  if (existingVf) existingVf.remove();

  const vf = document.createElement('div');
  vf.id = 'about-viewfinder';
  vf.className = 'about-viewfinder';

  // REC is About's pause control (WCAG 2.2.2): it stops everything that moves on
  // its own. Under reduced motion none of that runs, so it stays a plain label.
  const recInner = `
    <span class="viewfinder-rec-dot" aria-hidden="true"></span>
    <span class="viewfinder-rec-text" aria-hidden="true">REC</span>
  `;
  vf.innerHTML = `
    <div class="viewfinder-header">
      ${reduceMotion
        ? `<div class="viewfinder-status" aria-hidden="true">${recInner}</div>`
        : `<button class="viewfinder-status" type="button" aria-pressed="false"
             aria-label="Pause motion" data-cursor="PAUSE">${recInner}</button>`}
    </div>

    <div class="viewfinder-corner top-left">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner top-right">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner bottom-left">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner bottom-right">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
  `;

  // Just before #about in the DOM, so REC is the first tab stop into About.
  // Same parent as before, so its z-index stacks exactly as it did.
  if (section.parentElement === app) app.insertBefore(vf, section);
  else app.appendChild(vf);

  const recBtn = vf.querySelector('button.viewfinder-status');
  if (recBtn) {
    const recText = recBtn.querySelector('.viewfinder-rec-text');
    recBtn.addEventListener('click', () => {
      const paused = recBtn.getAttribute('aria-pressed') !== 'true';
      recBtn.setAttribute('aria-pressed', String(paused));
      recBtn.setAttribute('aria-label', paused ? 'Resume motion' : 'Pause motion');
      recText.textContent = paused ? 'PAUSED' : 'REC';
      onPause(paused);

      // The cursor reads its label on hover, so swap the one under the pointer too
      const label = paused ? 'PLAY' : 'PAUSE';
      recBtn.dataset.cursor = label;
      const cursor = document.getElementById('custom-cursor');
      if (cursor?.hoverTarget === recBtn) {
        const text = cursor.querySelector('.cursor-text');
        if (text) text.textContent = label;
      }
    });

    // REC stays in the tab order while the frame is hidden (about.css), since Tab
    // from the contact form arrives before the wipe has shown it. Focusing it there
    // steps into the shot (onRecFocus), so the frame and its focus ring come up
    // around it. Fixed, so the browser itself never scrolls to it.
    recBtn.addEventListener('focus', onRecFocus);
  }

  // Handheld camera operator drift toward mouse pointer
  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let driftX = 0;
  let driftY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  const frameState = { x: 0, y: 0, w: 320, h: 240 };
  let frameTl = null;
  let lightTl = null;
  let frameProgress = 0;
  let appliedProgress = NaN; // last progress the two timelines were moved to
  let stops = [];
  let frameActiveY = Infinity;
  let frameEndY = Infinity;

  // Backdrop pointer lean (percent of each light's own size), set once per tick
  let leanX = 0;
  let leanY = 0;
  let appliedLeanX = NaN;
  let appliedLeanY = NaN;
  const LEAN_EPS = 1e-4; // of the screen: a hundredth of a percent of a light's size
  const setKeyLeanX = gsap.quickSetter(backdrop.lights.key, 'xPercent');
  const setKeyLeanY = gsap.quickSetter(backdrop.lights.key, 'yPercent');
  const setEmberLeanX = gsap.quickSetter(backdrop.lights.ember, 'xPercent');
  const setEmberLeanY = gsap.quickSetter(backdrop.lights.ember, 'yPercent');

  const shownFrame = { x: NaN, y: NaN, w: NaN, h: NaN };
  function applyFrame() {
    const next = { x: frameState.x + driftX, y: frameState.y + driftY - (FREE ? getScrollY() : 0), w: frameState.w, h: frameState.h };
    if (Object.keys(next).every(k => Math.abs(next[k] - shownFrame[k]) < FRAME_EPS)) return;
    Object.assign(shownFrame, next);
    gsap.set(vf, { x: next.x, y: next.y, width: next.w, height: next.h });
  }

  // Rebuilt on every ScrollTrigger refresh (about.js measureLayout()).
  // `rects` are the shots' content rects (null = frameless), one per stop after
  // stops[0]; the frame shows from activeY and hides again at endY.
  function build({ stops: nextStops, rects, shots, activeY, endY }) {
    stops = nextStops;
    frameActiveY = activeY;
    frameEndY = endY;
    const W = window.innerWidth;
    const H = window.innerHeight;

    // A frameless shot holds the previous shot's frame
    const targets = [];
    rects.forEach((rect, i) => targets.push(rect ? frameAround(rect, FREE ? 0 : stops[i + 1]) : targets[i - 1]));

    // Durations are the scroll distances between stops, so timeline progress maps
    // linearly onto scroll and each move completes exactly as its stop lands.
    if (frameTl) frameTl.kill();
    Object.assign(frameState, targets[0]);
    frameTl = gsap.timeline({ paused: true });
    frameTl.to(frameState, { duration: stops[1] - stops[0] }); // hold on the slate while the wipe plays
    if (FREE) {
      // Page-space rects on the same scroll clock (1 timeline second = 1px)
      const total = stops[stops.length - 1] - stops[0];
      let from = 0;
      for (let i = 1; i < shots.length; i++) {
        if (targets[i] === targets[i - 1]) continue; // frameless: stays with the last one
        const gapTop = targets[i - 1].y + targets[i - 1].h;
        const crossing = gsap.utils.clamp(H * FREE_CROSSING_MIN, H * FREE_CROSSING, targets[i].y - gapTop);
        const gapMiddle = (gapTop + targets[i].y) / 2;
        const at = Math.max(from, gapMiddle - H * 0.5 - crossing / 2 - stops[0]);
        frameTl.to(frameState, { ...targets[i], duration: crossing, ease: 'sine.inOut' }, at);
        from = at + crossing;
      }
      frameTl.to({}, { duration: Math.max(1, total - frameTl.duration()) });
    } else {
      for (let i = 1; i < shots.length; i++) {
        frameTl.to(frameState, { ...targets[i], duration: Math.max(1, stops[i + 1] - stops[i]), ease: shots[i].ease });
      }
    }
    frameTl.progress(frameProgress);

    // The backdrop relights on the same clock: same hold, same durations, so each
    // setup lands as its stop lands. fromTo (not to) so a rebuild never records a
    // half-moved light as a start value. Setups are px, recomputed on every resize.
    const setups = shots.map(shot => lightVars(shot.light, W, H));
    if (lightTl) lightTl.kill();
    lightTl = gsap.timeline({ paused: true });
    for (const name of LIGHT_NAMES) lightTl.set(backdrop.lights[name], setups[0][name], 0);
    lightTl.to({}, { duration: stops[1] - stops[0] });
    for (let i = 1; i < shots.length; i++) {
      const at = lightTl.duration();
      const duration = Math.max(1, stops[i + 1] - stops[i]);
      const ease = shots[i].lightEase || 'sine.inOut';
      for (const name of LIGHT_NAMES) {
        lightTl.fromTo(backdrop.lights[name], setups[i - 1][name],
          { ...setups[i][name], duration, ease, immediateRender: false }, at);
      }
    }
    lightTl.progress(frameProgress);
    appliedProgress = frameProgress;
  }

  let dustLastY = getScrollY();

  // Normalise lerps with deltaRatio so frame rate differences don't affect feel
  gsap.ticker.add(() => {
    if (!stops.length) return;
    const dt = gsap.ticker.deltaRatio();
    const y = getScrollY();
    const targetProgress = gsap.utils.clamp(0, 1, (y - stops[0]) / (stops[stops.length - 1] - stops[0]));

    // Before the wipe the backdrop and frame are hidden, so once the frame has
    // settled there is nothing to move: the rest of the site doesn't pay for About
    if (getWipeProgress() <= 0 && Math.abs(targetProgress - frameProgress) < 1e-4) {
      if (frameProgress !== targetProgress) {
        frameProgress = targetProgress;
        frameTl.progress(frameProgress);
        lightTl.progress(frameProgress);
        appliedProgress = frameProgress;
      }
      dustLastY = y;
      return;
    }

    // Scroll moves the camera past the dust, so it parallaxes by depth
    backdrop.dust.nudge(y - dustLastY);
    dustLastY = y;

    vf.classList.toggle('is-active', y >= frameActiveY && y < frameEndY);

    // The frame trails the scroll slightly, like an operator catching the shot;
    // under reduced motion it locks to the scroll, so a cut lands it in one frame
    frameProgress = reduceMotion
      ? targetProgress
      : frameProgress + (targetProgress - frameProgress) * (1 - Math.pow(1 - 0.14, dt));
    // Snap the tail so a settled shot stops scrubbing both timelines every frame
    if (Math.abs(targetProgress - frameProgress) < 1e-5) frameProgress = targetProgress;
    if (frameProgress !== appliedProgress) {
      appliedProgress = frameProgress;
      frameTl.progress(frameProgress);
      lightTl.progress(frameProgress);
    }

    // The key leans toward the pointer and the ember away from it, like two lamps
    // at different depths. Slower than the frame's drift: lights are heavier than
    // a handheld camera. xPercent composes with the setup's x, so they never fight.
    if (!reduceMotion) {
      const lean = 1 - Math.pow(1 - 0.025, dt);
      const targetLeanX = mouseX / window.innerWidth - 0.5;
      const targetLeanY = mouseY / window.innerHeight - 0.5;
      leanX += (targetLeanX - leanX) * lean;
      leanY += (targetLeanY - leanY) * lean;
      if (Math.abs(targetLeanX - leanX) < LEAN_EPS) leanX = targetLeanX;
      if (Math.abs(targetLeanY - leanY) < LEAN_EPS) leanY = targetLeanY;
      if (leanX !== appliedLeanX) {
        appliedLeanX = leanX;
        setKeyLeanX(leanX * 6);
        setEmberLeanX(leanX * -3);
      }
      if (leanY !== appliedLeanY) {
        appliedLeanY = leanY;
        setKeyLeanY(leanY * 5);
        setEmberLeanY(leanY * -2.5);
      }
    }

    if (!vf.classList.contains('is-active')) return;
    if (reduceMotion) {
      applyFrame();
      return;
    }

    const targetDriftX = (mouseX / window.innerWidth - 0.5) * 5;
    const targetDriftY = (mouseY / window.innerHeight - 0.5) * 4;
    const driftFactor = 1 - Math.pow(1 - 0.06, dt);
    driftX += (targetDriftX - driftX) * driftFactor;
    driftY += (targetDriftY - driftY) * driftFactor;

    applyFrame();
  });

  return { build };
}
