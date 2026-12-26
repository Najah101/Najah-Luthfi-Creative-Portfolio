import gsap from 'gsap';
import { setCursorMerged } from '../../shared/cursor/cursor.js';

// The cursor melting into the scroll cue's red line: near the line, a disc swells
// out of it under the pointer and slides along it, joined by a curved shoulder on
// each side. It only travels sideways; the pointer's distance sets how far it is out.

const REACH = 68;      // px above the bottom edge where it starts to swell: just under the hero's buttons
const FULL_AT = 36;    // px above the bottom edge where it is fully out
const RADIUS = 24;
const OUT = 30;        // disc centre above the line when fully out
const SUNK = -RADIUS;  // disc centre when it is wholly inside the line
const SHOULDER = 28;   // radius of the curve joining disc and line, at rest
const TAIL = 0.035;    // px of extra trailing shoulder per px/s of travel
const TAIL_MAX = 44;
const FOLLOW = 0.2;    // share of the gap to the pointer closed per 60fps frame
// Rise and sink: underdamped, so it wobbles once like a drop. Reduced motion gets
// the critical damping (2 * sqrt(STIFFNESS)), which never overshoots.
const STIFFNESS = 240;
const DAMPING = 17;
const MAX_STEP = 1 / 60; // s: a longer spring step can overshoot itself on a slow frame

// Outline around x = 0, with the line's top edge at y = 0 and up negative. A shoulder
// is a circle resting on the line and touching the disc, so its centre is one radius
// up and (RADIUS + shoulder) from the disc's centre; Pythagoras gives where it stands.
function outline(out, left, right) {
  const side = (r) => {
    const reach = RADIUS + r;
    const foot = Math.sqrt(Math.max(0, reach ** 2 - (out - r) ** 2));
    return { r, foot, touchX: foot * RADIUS / reach, touchY: out + (r - out) * RADIUS / reach };
  };
  const l = side(left);
  const r = side(right);
  // Past half out, the arc over the top is the longer way round the disc
  const longWay = l.touchY + r.touchY < 2 * out ? 1 : 0;
  const n = (v) => v.toFixed(2);
  // The 1px skirt overlaps the line, so no seam shows between them
  return `M${n(-l.foot)} 1V0A${n(l.r)} ${n(l.r)} 0 0 0 ${n(-l.touchX)} ${n(-l.touchY)}`
    + `A${RADIUS} ${RADIUS} 0 ${longWay} 1 ${n(r.touchX)} ${n(-r.touchY)}`
    + `A${n(r.r)} ${n(r.r)} 0 0 0 ${n(r.foot)} 0V1Z`;
}

// Returns { setLineOut(isOut) }: the blob needs the line on screen to grow from.
export function initCueBlob(cue) {
  const svg = cue.querySelector('.scroll-cue-blob');
  const path = svg.querySelector('path');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let pointer = null; // { x, y } of a mouse inside the window
  let lineOut = false;
  let running = false;
  let x = 0;
  let out = SUNK;
  let speed = 0; // of `out`, px/s
  let tail = 0;  // smoothed extra shoulder: + trails left (moving right)

  // The disc stays whole at either end of the line
  const goalX = () => gsap.utils.clamp(RADIUS, window.innerWidth - RADIUS, pointer.x);

  // 0 beyond REACH, 1 from FULL_AT down
  const nearness = () => {
    if (!lineOut || !pointer) return 0;
    return gsap.utils.clamp(0, 1, (REACH - (window.innerHeight - pointer.y)) / (REACH - FULL_AT));
  };

  function draw() {
    const frames = gsap.ticker.deltaRatio(); // 60fps frames since the last draw
    const seconds = frames / 60;
    const reduced = motion.matches;
    const near = nearness();
    const target = SUNK + (OUT - SUNK) * near;

    // Sunk, it has no place yet: it comes up wherever the pointer is
    if (near) {
      const goal = goalX();
      const from = x;
      x = out <= SUNK || reduced ? goal : x + (goal - x) * (1 - Math.pow(1 - FOLLOW, frames));
      const pull = out <= SUNK || reduced ? 0 : gsap.utils.clamp(-TAIL_MAX, TAIL_MAX, (x - from) / seconds * TAIL);
      tail += (pull - tail) * (1 - Math.pow(0.8, frames));
    } else {
      tail *= Math.pow(0.8, frames);
    }

    const damping = reduced ? 2 * Math.sqrt(STIFFNESS) : DAMPING;
    const steps = Math.min(6, Math.ceil(seconds / MAX_STEP));
    for (let i = 0; i < steps; i++) {
      const step = Math.min(MAX_STEP, seconds / steps);
      speed += ((target - out) * STIFFNESS - speed * damping) * step;
      out += speed * step;
    }
    if (out < SUNK) { out = SUNK; speed = 0; }

    const settled = Math.abs(target - out) < 0.05 && Math.abs(speed) < 0.5 && Math.abs(tail) < 0.05
      && (!near || Math.abs(goalX() - x) < 0.1);
    if (settled) { out = target; speed = 0; tail = 0; }

    path.setAttribute('d', out > SUNK ? outline(out, SHOULDER + Math.max(0, tail), SHOULDER + Math.max(0, -tail)) : '');
    svg.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    if (settled) {
      running = false;
      gsap.ticker.remove(draw);
    }
  }

  // The loop runs only while something has to move
  function wake() {
    const near = nearness();
    setCursorMerged(near > 0);
    if (running || (!near && out <= SUNK)) return;
    running = true;
    gsap.ticker.add(draw);
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    pointer = null;
    wake();
  });

  return {
    setLineOut(isOut) {
      lineOut = isOut;
      wake();
    }
  };
}
