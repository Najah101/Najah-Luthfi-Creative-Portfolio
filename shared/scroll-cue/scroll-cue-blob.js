import gsap from 'gsap';
import {
  cursorCentre, cursorHasLabel, cursorRoundness, DROP_RADIUS, pullCursor, setCursorMelt
} from '../cursor/cursor.js';

// The cursor melting into the scroll cue's red line. Near the line its arrow turns
// into a red drop and is pulled down while a semicircle swells up to meet it; a neck
// joins the two until the drop is inside. The semicircle then slides along the line
// with the mouse, carrying SCROLL, and a click on it goes on. Moving away
// plays it backwards: the drop pulls out, the neck snaps, the arrow returns.
// One clock, `melt`, drives the arrow's colour and shape and the semicircle's rise,
// so they always meet in step.

const CATCH_AT = 56;   // px above the bottom edge where the line catches the cursor
const RELEASE_AT = 68; // and where it lets go: just under the hero's buttons
const DUCK_GAP = 4;    // px kept between the semicircle and the directory bar it slides under
const DUCK_MAX = 12;   // px it may sink to do so, or SCROLL would no longer fit
const RADIUS = 42;     // the semicircle; SCROLL fits inside with air either side
const OUT = 0;         // circle centre relative to the line's top edge: on it = a semicircle
const SUNK = -RADIUS;  // wholly inside the line
const SHOULDER = 8;    // radius of the curve joining semicircle and line, at rest
const TAIL = 0.025;    // px of extra trailing shoulder per px/s of travel
const TAIL_MAX = 28;
const FOLLOW = 0.2;    // share of the gap to the pointer closed per 60fps frame
const MELT = 0.36;     // s from arrow to drop
const UNMELT = 0.26;   // s back, once the neck has snapped
const ARROW_RADIUS = 7; // the arrow's size, for the neck while it is still rounding
const NECK_REACH = 34; // px between the two edges at which the neck thins to nothing
const GULP = 90;       // px/s the semicircle swells by as it swallows the drop
const CLING = 0.28;    // s the semicircle stays up as the drop leaves, so the neck stretches
// Rise and sink: underdamped, so it wobbles once like a drop. Reduced motion gets
// the critical damping (2 * sqrt(STIFFNESS)), which never overshoots.
const STIFFNESS = 240;
const DAMPING = 17;
const MAX_STEP = 1 / 60; // s: a longer spring step can overshoot itself on a slow frame

const n = (v) => v.toFixed(2);

// Outline around x = 0, with the line's top edge at y = 0 and up negative. A shoulder
// is a circle resting on the line and touching the big one, so its centre is one
// radius up and (RADIUS + shoulder) away; Pythagoras gives where it stands.
function outline(out, left, right) {
  const side = (r) => {
    const reach = RADIUS + r;
    const foot = Math.sqrt(Math.max(0, reach ** 2 - (out - r) ** 2));
    return { r, foot, touchX: foot * RADIUS / reach, touchY: out + (r - out) * RADIUS / reach };
  };
  const l = side(left);
  const r = side(right);
  // Joined below its centre, the arc over the top is the longer way round
  const longWay = l.touchY + r.touchY < 2 * out ? 1 : 0;
  // The 1px skirt overlaps the line, so no seam shows between them
  return `M${n(-l.foot)} 1V0A${n(l.r)} ${n(l.r)} 0 0 0 ${n(-l.touchX)} ${n(-l.touchY)}`
    + `A${RADIUS} ${RADIUS} 0 ${longWay} 1 ${n(r.touchX)} ${n(-r.touchY)}`
    + `A${n(r.r)} ${n(r.r)} 0 0 0 ${n(r.foot)} 0V1Z`;
}

// The neck between two discs (the usual metaball connector): it leaves each one
// halfway between where they cross and where a straight band would touch, along that
// disc's tangent, so it pinches as they part. It thins with distance too, so it comes
// and goes as a thread. `strength` 0 to 1 scales it. Empty when one is inside the other.
function neck(a, ra, b, rb, strength) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const spread = 0.5 * strength * gsap.utils.clamp(0, 1, 1 - (d - ra - rb) / NECK_REACH);
  if (d <= Math.abs(ra - rb) || spread <= 0) return '';
  const PULL = 2.4; // handle length, relative to the radii
  const overlap = d < ra + rb;
  const crossA = overlap ? Math.acos((ra * ra + d * d - rb * rb) / (2 * ra * d)) : 0;
  const crossB = overlap ? Math.acos((rb * rb + d * d - ra * ra) / (2 * rb * d)) : 0;
  const axis = Math.atan2(b.y - a.y, b.x - a.x);
  const band = Math.acos((ra - rb) / d);
  const offA = crossA + (band - crossA) * spread;
  const offB = Math.PI - crossB - (Math.PI - crossB - band) * spread;
  const at = (c, r, angle) => ({ x: c.x + r * Math.cos(angle), y: c.y + r * Math.sin(angle) });
  const a1 = at(a, ra, axis + offA);
  const a2 = at(a, ra, axis - offA);
  const b1 = at(b, rb, axis + offB);
  const b2 = at(b, rb, axis - offB);
  const handle = Math.min(spread * PULL, Math.hypot(a1.x - b1.x, a1.y - b1.y) / (ra + rb)) * Math.min(1, 2 * d / (ra + rb));
  const p = (v) => `${n(v.x)} ${n(v.y)}`;
  const quarter = Math.PI / 2;
  return `M${p(a1)}C${p(at(a1, ra * handle, axis + offA - quarter))} ${p(at(b1, rb * handle, axis + offB + quarter))} ${p(b1)}`
    + `L${p(b2)}C${p(at(b2, rb * handle, axis - offB - quarter))} ${p(at(a2, ra * handle, axis - offA + quarter))} ${p(a2)}Z`;
}

const smooth = (from, to, v) => {
  const t = gsap.utils.clamp(0, 1, (v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

// `obstacle()` = the rect of the bar standing over the line, or null.
// Returns { setLineOut(isOut) }: the blob needs the line on screen to grow from.
export function initCueBlob(cue, { onSelect, obstacle }) {
  const svg = cue.querySelector('.scroll-cue-blob');
  const body = svg.querySelector('.scroll-cue-blob-body');
  const neckPath = svg.querySelector('.scroll-cue-blob-neck');
  const lineHeight = cue.querySelector('.scroll-cue-line').offsetHeight;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let pointer = null; // { x, y } of a mouse inside the window
  let lineOut = false;
  let running = false;
  let held = false;     // the line has the cursor
  let molten = false;   // the cursor belongs to the line, on its way in or out
  let absorbed = false; // the drop is inside the semicircle, and hidden
  let melt = 0;         // 0 arrow to 1 drop
  let cling = 0;        // s left of CLING
  let x = 0;
  let out = SUNK;
  let speed = 0; // of `out`, px/s
  let tail = 0;  // smoothed extra shoulder: + trails left (moving right)

  // It stays whole at either end of the line
  const goalX = () => gsap.utils.clamp(RADIUS, window.innerWidth - RADIUS, pointer.x);

  // Highest the semicircle may stand here: it ducks to pass under the bar
  function peak(lineY) {
    const bar = obstacle();
    if (!bar) return OUT;
    const under = gsap.utils.clamp(OUT - DUCK_MAX, OUT, lineY - bar.bottom - DUCK_GAP - RADIUS);
    return under + (OUT - under) * smooth(15, 50, Math.max(bar.left - x, x - bar.right));
  }

  // Px above the bottom edge within which the line has the cursor. Under the bar that
  // stops short of it, so the bar's own buttons keep theirs.
  function reach() {
    const open = held ? RELEASE_AT : CATCH_AT;
    const bar = window.innerHeight - pointer.y < RELEASE_AT && obstacle();
    if (!bar || pointer.x < bar.left - 8 || pointer.x > bar.right + 8) return open;
    return Math.min(open, window.innerHeight - bar.bottom - (held ? 2 : 6));
  }

  function draw() {
    const frames = gsap.ticker.deltaRatio(); // 60fps frames since the last draw
    const seconds = frames / 60;
    const reduced = motion.matches;
    const lineY = window.innerHeight - lineHeight;
    cling = molten && lineOut ? Math.max(0, cling - seconds) : 0;
    melt = gsap.utils.clamp(0, 1, melt + (molten ? seconds / MELT : -seconds / UNMELT));
    if (!molten && cursorHasLabel()) melt = 0; // CSS takes the drop on to the label's disc
    // It waits for the red to reach the arrow, then swells as the arrow falls
    const top = peak(lineY);
    const goal = SUNK + (top - SUNK) * smooth(0.15, 0.9, melt);
    const target = held || cling > 0 ? goal : SUNK;

    let pull = 0;
    if (held) {
      const from = x;
      // Sunk, it has no place yet: it comes up wherever the pointer is
      const jump = out <= SUNK || reduced;
      x = jump ? goalX() : x + (goalX() - x) * (1 - Math.pow(1 - FOLLOW, frames));
      if (!jump) pull = gsap.utils.clamp(-TAIL_MAX, TAIL_MAX, (x - from) / seconds * TAIL);
      pullCursor({ x, y: lineY });
    }
    tail += (pull - tail) * (1 - Math.pow(0.8, frames));

    const damping = reduced ? 2 * Math.sqrt(STIFFNESS) : DAMPING;
    const steps = Math.min(6, Math.ceil(seconds / MAX_STEP));
    for (let i = 0; i < steps; i++) {
      const step = Math.min(MAX_STEP, seconds / steps);
      speed += ((target - out) * STIFFNESS - speed * damping) * step;
      out += speed * step;
    }
    if (out < SUNK) { out = SUNK; speed = 0; }

    // The drop, in the svg's coordinates
    const centre = cursorCentre();
    const drop = { x: centre.x - x, y: centre.y - lineY };
    const apart = Math.hypot(drop.x, drop.y + out);
    const dropRadius = gsap.utils.interpolate(ARROW_RADIUS, DROP_RADIUS, cursorRoundness(melt));
    // Same red on the same red, so hiding it once it's wholly inside can't be seen
    if (held && !absorbed && melt === 1 && apart < RADIUS - DROP_RADIUS && out > top - 2) {
      absorbed = true;
      if (!reduced) speed += GULP;
    }
    if (!held && molten && (apart > RADIUS + dropRadius + NECK_REACH || out < SUNK + 0.5)) molten = false;
    setCursorMelt(melt, absorbed);
    // The word comes up once there is a semicircle to hold it
    cue.classList.toggle('is-carrying', held && out > SUNK * 0.4);

    const settled = Math.abs(target - out) < 0.05 && Math.abs(speed) < 0.5 && Math.abs(tail) < 0.05
      && (held ? absorbed && Math.abs(goalX() - x) < 0.1 : melt === 0 && target === SUNK);
    if (settled) { out = target; speed = 0; tail = 0; }

    const isUp = out > SUNK;
    body.setAttribute('d', isUp ? outline(out, SHOULDER + Math.max(0, tail), SHOULDER + Math.max(0, -tail)) : '');
    neckPath.setAttribute('d', isUp && molten && !absorbed
      ? neck({ x: 0, y: -out }, RADIUS, drop, dropRadius, smooth(0.35, 0.6, melt)) : '');
    svg.style.transform = `translate3d(${n(x)}px, 0, 0)`;
    if (settled) {
      running = false;
      gsap.ticker.remove(draw);
    }
  }

  // The loop runs only while something has to move
  function update() {
    const isNear = lineOut && !!pointer && window.innerHeight - pointer.y < reach();
    if (isNear !== held) {
      held = isNear;
      absorbed = false;
      molten = true; // on the way out too, until the neck snaps
      if (!held) {
        pullCursor(null);
        cling = CLING * melt; // a graze has barely raised it
      }
      cue.classList.toggle('is-melted', held);
    }
    if (running || (!held && !molten && melt === 0 && out <= SUNK)) return;
    running = true;
    gsap.ticker.add(draw);
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = { x: e.clientX, y: e.clientY };
    update();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    pointer = null;
    update();
  });
  body.addEventListener('click', onSelect);

  return {
    setLineOut(isOut) {
      lineOut = isOut;
      update();
    }
  };
}
