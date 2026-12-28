import gsap from 'gsap';
import { grainTileURL } from '../../shared/effects/grain-tile.js';
import { perfTier } from '../../shared/perf/perf-tier.js';

// Window light over the contact runway and form: sun through a French window
// falls across the paper, travels with the camera (lagging it a little), and
// lands its middle four lites on the contact grid's four tiles when the camera
// reaches the form. Words and tiles cast shadows away from it, only where the
// light actually hits. Tuned in /prototypes/contact-light/ (Najah, 2026-10-09).

// ---- Tuned values -------------------------------------------------------------
const LIGHT_STRENGTH = 0.16; // how far the shade greys the paper (multiply alpha)
const WARMTH = 0.08; // gold tint inside the lit panes
const EDGE_BLUR = 6; // px; low = window close to the wall in hard sun, crisp frame
// Sun falling down-right: the lites' bottoms land further right. The slant eases
// from START, as the runway arrives, to END as the camera lands on the tiles: the
// sun climbing while you read.
const SKEW_START = 28;
const SKEW_END = 10;
// The light shares the camera's rig but lags it, the way the sun creeps across a
// room: it drifts by this fraction of the pan. Off for reduced motion.
const DRIFT = 0.06;
const GRAIN = 0.08; // paper grain; About's 0.035 vanishes on Alabaster
// Shadow length in px at the light's centre line; softness and strength are in
// contact.css (--word-shadow-*, --tile-shadow-*).
const SHADOW_LENGTH = { word: 9, tile: 3 };

// The light layer overshoots the frame on both sides so it can drift without
// showing an edge: 30vw a side, plus what the slant swings its corners by.
const OVERSHOOT = 0.3;
const rad = (deg) => deg * Math.PI / 180;

export function createWindowLight({ stack, track, runway, contact, words, tiles }) {
  const drift = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DRIFT;

  // Clipped to the runway and the form, so the light never falls on the stills
  // panel and its per-frame transform can't stretch the track's scroll width.
  const clip = document.createElement('div');
  clip.className = 'window-light';
  clip.setAttribute('aria-hidden', 'true');
  clip.innerHTML = '<svg class="window-light-svg"></svg>';
  track.appendChild(clip);
  const svg = clip.firstElementChild;

  layPaper(stack);

  const casters = [
    ...[...words].map((el) => ({ el, length: SHADOW_LENGTH.word })),
    ...[...tiles].map((el) => ({ el, length: SHADOW_LENGTH.tile })),
  ];
  let lightSource = { x: 0, y: 0 }; // x before the slant's share (see update)
  let lastTrackX = null;
  // Lite (perf-tier.js): the shadows are aimed once (aimFixed) and hold there
  // through the pan; only the light moves. Turning them every frame repainted
  // each word's blurred shadow (~3 ms a frame at 6× CPU), and on a struggling
  // laptop a smooth pan matters more.
  let fixedShadows = perfTier() === 'lite';
  window.addEventListener('perfTierChange', () => {
    fixedShadows = true;
    aimFixed();
  });

  // Where the runway's left edge sits in the frame, from the track's pan.
  const runwayX = (trackX) => trackX + runway.offsetLeft;
  // ...and where it sits once the pin has finished (form fully on screen): the pan
  // ends with the form's right edge on the frame's. Measured from the
  // panels, not track.scrollWidth, which transformed children can stretch.
  const runwayEndX = () => runway.offsetLeft - (contact.offsetLeft + contact.offsetWidth - window.innerWidth);

  // The grid the window's middle four lites land on at the end of the pin, in
  // frame coordinates: the four contact tiles.
  function landingGrid() {
    // The contact grid's lines, read from the four tiles relative to their panel.
    const panel = contact.getBoundingClientRect();
    const cells = [...tiles].map((el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - panel.left, r: r.right - panel.left, t: r.top - panel.top, b: r.bottom - panel.top };
    });
    const contactEndX = runwayEndX() + (contact.offsetLeft - runway.offsetLeft);
    return {
      left: contactEndX + Math.min(...cells.map((c) => c.l)),
      right: contactEndX + Math.max(...cells.map((c) => c.r)),
      top: Math.min(...cells.map((c) => c.t)),
      bottom: Math.max(...cells.map((c) => c.b)),
      centre: contactEndX + cells[0].r, // the first tile (Email) ends on the centre line
      middle: cells[0].b, // ...and on the middle line
    };
  }

  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    clip.style.left = `${runway.offsetLeft}px`;
    clip.style.width = `${runway.offsetWidth + contact.offsetWidth}px`;
    const g = landingGrid();

    // Built back by the drift it will have gathered by the end of the pin.
    const endDrift = runwayEndX() * drift;
    drawWindow(svg, g, W, H, endDrift);

    // The sun sits far up and to the left along the skew, so shadows fall down-right.
    // update() moves it left by the current slant's share.
    lightSource = { x: g.centre - endDrift, y: -H * 1.6 };
    lastTrackX = null;
    if (fixedShadows) aimFixed();
    update();
  }

  // The light's slant with the runway's edge at x: SKEW_START as the runway
  // enters the frame, easing to SKEW_END as the camera lands on the tiles.
  function skewAt(x) {
    const W = window.innerWidth;
    const landed = gsap.utils.clamp(0, 1, (W - x) / (W - runwayEndX()));
    return SKEW_START + (SKEW_END - SKEW_START) * landed;
  }

  // Per frame of the pan: hold the light still against the camera (it lives in
  // the track, so undo the pan, then add the drift), and turn the on-screen
  // casters' shadows with it (full tier only).
  function update() {
    const trackX = gsap.getProperty(track, 'x');
    if (trackX === lastTrackX) return;
    lastTrackX = trackX;

    const W = window.innerWidth;
    const x = runwayX(trackX);
    if (x > W) return; // the runway hasn't arrived yet
    // Skewing the composited layer, not the SVG, so the blur is never redrawn.
    const skew = skewAt(x);
    gsap.set(svg, { x: -x + x * drift, skewX: skew, skewType: 'simple' });
    if (fixedShadows) return;
    // Every read before any write: a write between reads would force the browser
    // to recompute style for each caster's measurement, every frame of the pan.
    const boxes = casters.map(({ el }) => el.getBoundingClientRect());
    casters.forEach((caster, i) => {
      const r = boxes[i];
      if (r.right < 0 || r.left > W) return;
      aimShadow(caster, r.left + r.width / 2, r.top + r.height / 2, x, skew);
    });
  }

  // Lite: each caster's shadow as it falls when the camera has it centred, or,
  // for the tiles, which the pan never centres, when it lands on the form. Aiming
  // the words at the pin's end instead gave them angles never seen in full: by
  // then they have slid off the left edge. Read from where each sits now plus
  // the pan to that point, and from its height in the stack, which the pin holds
  // at the top of the frame (at load it is still far down the page).
  function aimFixed() {
    const W = window.innerWidth;
    const now = runwayX(gsap.getProperty(track, 'x'));
    const stackTop = stack.getBoundingClientRect().top;
    const boxes = casters.map(({ el }) => el.getBoundingClientRect());
    casters.forEach((caster, i) => {
      const r = boxes[i];
      const cx = r.left + r.width / 2;
      const x = Math.max(runwayEndX(), now + W / 2 - cx);
      aimShadow(caster, cx + x - now, r.top - stackTop + r.height / 2, x, skewAt(x));
    });
  }

  function aimShadow(caster, cx, cy, x, skew) {
    const H = window.innerHeight;
    castShadow(caster, cx, cy, lightSource.x - H * Math.tan(rad(skew)) * 1.6 + x * drift, lightSource.y);
  }

  return { layout, update };
}

// The same window for the runway that runs down the page (runway-mobile.js): the
// light is held to the screen (its sheet sticks, runway-mobile.css) while the paper
// scrolls up through it, and the sun climbs on the way. No tiles to land on, so the
// window takes the middle of the frame. The shadows are aimed once, as each word
// falls when it's centred: the mobile layout is always lite.
export function createStillWindowLight({ papers, runway, words }) {
  const clip = document.createElement('div');
  clip.className = 'window-light';
  clip.setAttribute('aria-hidden', 'true');
  clip.innerHTML = '<div class="window-light-sheet"><svg class="window-light-svg"></svg></div>';
  runway.append(clip);
  const svg = clip.querySelector('svg');
  papers.forEach(layPaper);
  const casters = [...words].map((el) => ({ el, length: SHADOW_LENGTH.word }));

  function layout() {
    const W = window.innerWidth, H = clip.firstElementChild.offsetHeight;
    // The lites one gutter in from each side, the bars a fifth of the height above
    // and below the centre line
    const g = { left: W * 0.1, right: W * 0.9, top: H * 0.3, bottom: H * 0.7, centre: W / 2, middle: H / 2 };
    drawWindow(svg, g, W, H, 0);
    const paper = runway.getBoundingClientRect();
    const boxes = casters.map(({ el }) => el.getBoundingClientRect());
    casters.forEach((caster, i) => {
      const r = boxes[i];
      const passed = (r.top + r.height / 2 - paper.top + H / 2) / paper.height; // of update()'s progress
      castShadow(caster, r.left + r.width / 2, H / 2, g.centre - H * Math.tan(rad(slantAt(passed))) * 1.6, -H * 1.6);
    });
  }

  // `progress`: 0 as the paper enters the screen, 1 as its foot does
  function update(progress) {
    gsap.set(svg, { skewX: slantAt(progress), skewType: 'simple' });
  }

  return { layout, update };
}

// The light's slant, from SKEW_START as the runway arrives to SKEW_END at its end
const slantAt = (progress) => SKEW_START + (SKEW_END - SKEW_START) * gsap.utils.clamp(0, 1, progress);

// The grained paper, and the shade's colour that shadows on it are painted in
function layPaper(el) {
  el.style.setProperty('--grain-tile', `url(${grainTileURL(GRAIN)})`);
  el.style.setProperty('--shade-rgb', shadeColour().join(' '));
}

// Draws the window into its layer: a frame W by H with the middle four lites on the
// grid `g`, shifted back by `shift` px.
function drawWindow(svg, g, W, H, shift) {
  // A French window: two casements split by a thick centre mullion, glazing bars
  // into four lites each. The middle four lites are built from the grid, so on
  // landing the bars sit on its top, middle and bottom lines (skewX leaves
  // horizontals horizontal, so these match exactly), the mullion crosses its
  // centre point, and each lite is one tile wide and tall, slanted. The top and
  // bottom lites run off screen, so the window has no visible edge.
  const mullion = W * 0.03, bar = W * 0.012;
  // The slant is a CSS skew of the whole layer about the grid's centre point
  // (update), so its corners swing out by up to this much: the layer is sized
  // to cover it at the steepest angle.
  const slant = Math.max(g.middle, H - g.middle) * Math.tan(rad(Math.max(SKEW_START, SKEW_END)));
  const margin = W * OVERSHOOT + slant;
  const SW = W + margin * 2, pad = W;
  svg.style.left = `${-margin}px`;
  svg.style.width = `${SW}px`;
  svg.setAttribute('viewBox', `0 0 ${SW} ${H}`);
  const ox = margin - shift;
  const rows = [
    [-H * 0.2, g.top - bar / 2],
    [g.top + bar / 2, g.middle - bar / 2],
    [g.middle + bar / 2, g.bottom - bar / 2],
    [g.bottom + bar / 2, H * 1.2],
  ];
  const cols = [
    [g.left, g.centre - mullion / 2],
    [g.centre + mullion / 2, g.right],
  ];
  const lites = rows.flatMap(([t, b]) => cols.map(([l, r]) => `M ${ox + l},${t} H ${ox + r} V ${b} H ${ox + l} Z`)).join(' ');
  // Skew about the grid's centre point, so it stays put and lands on the grid.
  // The viewBox is 1:1 with the layer's pixels, so the origin is in px.
  gsap.set(svg, { transformOrigin: `${ox + g.centre}px ${g.middle}px` });

  // The shade is one shape: a sheet far bigger than the frame with the lites cut
  // out (even-odd), blurred as a whole. The blur region is set in user space and
  // overshoots the sheet, or Chrome clips the blur to the shape's bounding box.
  svg.innerHTML = `
    <defs>
      <filter id="window-light-soft" filterUnits="userSpaceOnUse" x="${-pad}" y="${-pad}" width="${SW + pad * 2}" height="${H + pad * 2}">
        <feGaussianBlur stdDeviation="${EDGE_BLUR}" />
      </filter>
    </defs>
    <g filter="url(#window-light-soft)">
      <path class="window-light-shade" fill-rule="evenodd" opacity="${LIGHT_STRENGTH}"
        d="M ${-pad},${-pad} H ${SW + pad} V ${H + pad} H ${-pad} Z ${lites}" />
      <path class="window-light-warm" opacity="${WARMTH}" d="${lites}" />
    </g>`;
}

// Points a caster's shadow from the sun at (sunX, sunY) through its centre (cx, cy),
// all in the frame. Far from the sun a shadow lengthens a little (up to +40%), so
// words sliding away stretch.
function castShadow(caster, cx, cy, sunX, sunY) {
  const dx = cx - sunX, dy = cy - sunY;
  const d = Math.hypot(dx, dy);
  const len = caster.length * (1 + 0.4 * Math.min(1, Math.abs(dx) / (window.innerWidth * 2)));
  // Each write repaints the caster's blurred shadow. The offset turns slowly
  // (the sun is ~1.6 screens away), so in 0.5 px steps, which can't be seen
  // under a 10 px blur, most frames of the pan leave it unchanged and skip it.
  const sx = Math.round(dx / d * len * 2) / 2, sy = Math.round(dy / d * len * 2) / 2;
  if (sx === caster.sx && sy === caster.sy) return;
  caster.sx = sx;
  caster.sy = sy;
  caster.el.style.setProperty('--shadow-x', `${sx}px`);
  caster.el.style.setProperty('--shadow-y', `${sy}px`);
}

// The shade's colour: Alabaster under the multiply layer at LIGHT_STRENGTH,
// channel by channel. Shadows are painted in it (see contact.css on darken).
function shadeColour() {
  const css = getComputedStyle(document.documentElement);
  const rgb = (name) => css.getPropertyValue(name).trim().match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
  const paper = rgb('--color-alabaster-grey'), ink = rgb('--color-cod-gray');
  return paper.map((c, i) => Math.round(c * (1 - LIGHT_STRENGTH + LIGHT_STRENGTH * ink[i] / 255)));
}
