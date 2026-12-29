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
const WARMTH = 0.09; // gold tint inside the lit panes
const EDGE_BLUR = 6; // px (sigma); low = window close to the wall in hard sun, crisp frame
// Sun falling down-right: the lites' bottoms land further right. The slant eases
// from START, as the runway arrives, to END as the camera lands on the tiles: the
// sun climbing while you read.
const SKEW_START = 28;
const SKEW_END = 10;
const SKEW_STILL = 18; // the mobile layout's one slant: its light doesn't move (Najah, 2026-12-29)
// The mobile layout's windows: each pane's width and the wall between two windows as
// shares of the paper's width, a lite's height as a share of the screen's
const STILL_WINDOW = { pane: 0.385, wall: 0.4, lite: 0.25 };
// The light shares the camera's rig but lags it, the way the sun creeps across a
// room: it drifts by this fraction of the pan. Off for reduced motion.
const DRIFT = 0.06;
const PANES_SCALE = 0.5; // canvas pixels per CSS px: the edges are too soft for more to show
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
  clip.innerHTML = '<canvas class="window-light-panes"></canvas>';
  track.appendChild(clip);
  const panes = clip.firstElementChild;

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
    drawWindow(panes, g, W, H, endDrift);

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
    // Skewing the composited layer, so the panes are never redrawn.
    const skew = skewAt(x);
    gsap.set(panes, { x: -x + x * drift, skewX: skew, skewType: 'simple' });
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

// The light for the runway that runs down the page (runway-mobile.js). It lies on the
// paper and scrolls with it, so against the words it never moves: held to the screen
// instead, it slid down over them (Najah, 2026-12-29). One window can't reach down a
// paper several screens long, so the wall has a row of tall ones side by side, and the
// slant brings the next into view as the last leaves.
export function createStillWindowLight({ papers, runway, words, screenHeight }) {
  const clip = document.createElement('div');
  clip.className = 'window-light';
  clip.setAttribute('aria-hidden', 'true');
  clip.innerHTML = '<canvas class="window-light-panes"></canvas>';
  runway.append(clip);
  const panes = clip.firstElementChild;
  papers.forEach(layPaper);
  const casters = [...words].map((el) => ({ el, length: SHADOW_LENGTH.word }));

  function layout() {
    const W = runway.offsetWidth, H = runway.offsetHeight, screen = screenHeight();
    const slant = Math.tan(rad(SKEW_STILL));
    const pane = W * STILL_WINDOW.pane, lite = screen * STILL_WINDOW.lite;
    const mullion = W * 0.03, bar = W * 0.012;
    const pitch = pane * 2 + mullion + W * STILL_WINDOW.wall;

    const rows = [];
    for (let y = -lite / 2; y < H; y += lite) rows.push([y + bar / 2, y + lite - bar / 2]);
    // Enough windows to the left for the slant to bring in by the paper's foot
    const cols = [];
    const first = (W - pane * 2 - mullion) / 2 - screen / 2 * slant; // centred half a screen down
    for (let x = first - Math.ceil((H * slant + first) / pitch) * pitch; x < W; x += pitch) {
      cols.push([x, x + pane], [x + pane + mullion, x + pane * 2 + mullion]);
    }
    paintPanes(panes, { width: W, height: H, cols, rows, slant });

    // Aimed as if each word were in the middle of the screen
    const sunX = W / 2 - screen * slant * 1.6;
    const boxes = casters.map(({ el }) => el.getBoundingClientRect());
    casters.forEach((caster, i) => {
      const r = boxes[i];
      castShadow(caster, r.left + r.width / 2, screen / 2, sunX, -screen * 1.6);
    });
  }

  return { layout };
}

// The grained paper, and the shade's colour that shadows on it are painted in
function layPaper(el) {
  el.style.setProperty('--grain-tile', `url(${grainTileURL(GRAIN)})`);
  el.style.setProperty('--shade-rgb', shadeColour().join(' '));
}

// Draws the window into its layer: a frame W by H with the middle four lites on the
// grid `g`, shifted back by `shift` px.
function drawWindow(canvas, g, W, H, shift) {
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
  const SW = W + margin * 2;
  canvas.style.left = `${-margin}px`;
  canvas.style.width = `${SW}px`;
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
  // Skew about the grid's centre point, so it stays put and lands on the grid.
  gsap.set(canvas, { transformOrigin: `${ox + g.centre}px ${g.middle}px` });

  paintPanes(canvas, { width: SW, height: H, cols: cols.map(([l, r]) => [ox + l, ox + r]), rows });
}

// Paints lit panes and the shade around them into the canvas, `width` by `height` px.
// `cols` and `rows` are the panes' [from, to] in px; `slant` leans the columns right by
// that many px for each px down (0 = upright, for a layer that is skewed by transform).
// Painted pixel by pixel, not blurred with a filter: Safari drops an SVG blur this
// large and the whole light with it (iPhone and Mac, 2026-12-29). A blurred grid of
// boxes is just its blurred columns times its blurred rows, so this gives the same edges.
function paintPanes(canvas, { width, height, cols, rows, slant = 0 }) {
  canvas.width = Math.ceil(width * PANES_SCALE);
  canvas.height = Math.ceil(height * PANES_SCALE);
  // The columns as they stand at the top, from as far left as the slant reaches
  const lean = Math.ceil(canvas.height * slant) + 1;
  const px = width / canvas.width;
  const litAcross = softBands(cols.map(([l, r]) => [l + lean * px, r + lean * px]), canvas.width + lean + 1, (canvas.width + lean + 1) * px);
  const litDown = softBands(rows, canvas.height, height);
  const shade = tokenRGB('--color-cod-gray'), warm = tokenRGB('--color-bright-gold');
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(canvas.width, canvas.height);
  let i = 0;
  for (let y = 0; y < canvas.height; y++) {
    const from = lean - y * slant;
    const whole = Math.floor(from), part = from - whole;
    for (let x = whole; x < whole + canvas.width; x++) {
      // Between two pixels, or the slanted edges would climb in steps
      const lit = (litAcross[x] * (1 - part) + litAcross[x + 1] * part) * litDown[y];
      // The warmth laid over the shade, as one colour and alpha
      const warmth = WARMTH * lit;
      const dark = LIGHT_STRENGTH * (1 - lit) * (1 - warmth);
      const alpha = warmth + dark;
      for (let c = 0; c < 3; c++) image.data[i++] = (warm[c] * warmth + shade[c] * dark) / alpha;
      image.data[i++] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

// How lit each of `count` pixels spread over `size` px is, 0 to 1, by bands of light
// ([from, to] in px) whose edges are softened by EDGE_BLUR. The logistic curve stands
// in for a Gaussian's running total, within 1% of it.
function softBands(bands, count, size) {
  const past = (d) => 1 / (1 + Math.exp(-1.702 * d / EDGE_BLUR));
  return Float32Array.from({ length: count }, (_, i) => {
    const at = (i + 0.5) * size / count;
    return bands.reduce((lit, [from, to]) => lit + past(at - from) - past(at - to), 0);
  });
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
  const paper = tokenRGB('--color-alabaster-grey'), ink = tokenRGB('--color-cod-gray');
  return paper.map((c, i) => Math.round(c * (1 - LIGHT_STRENGTH + LIGHT_STRENGTH * ink[i] / 255)));
}

function tokenRGB(name) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name);
  return hex.trim().match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
}
