// Contact light workbench: lays out the runway the same way contact.js does,
// draws a window light that travels with the camera, points each word's and
// tile's shadow away from it every frame, pans with the wheel or arrow keys, and drives the controls.
import gsap from 'gsap';
import '/shared/components/industrial-btn.js';

const stack = document.querySelector('#stills-contact-stack');
const track = document.querySelector('.horizontal-track');
const runway = document.querySelector('.typographic-runway');
const contact = document.querySelector('#contact');
const beats = [...document.querySelectorAll('.runway-beat')];
const tiles = [...document.querySelectorAll('.contact-info-item')];
const curvePath = document.querySelector('.runway-curve-path');
const light = document.querySelector('.window-light');

// Same placement rule as contact.js layoutRunwayBeats(): each beat starts 75%
// along the previous line (90% before beat 4).
function layoutRunway() {
  let x = window.innerWidth * 0.12;
  beats.forEach((beat, i) => {
    beat.style.left = `${x}px`;
    const lineWidth = (beat.querySelector('h2, p') || beat).offsetWidth;
    x += i < beats.length - 1 ? lineWidth * (i === 2 ? 0.9 : 0.75) : lineWidth;
  });
  runway.style.width = `${Math.ceil(x + window.innerWidth * 0.125)}px`;
  drawCurve();
}

// Same wave as contact.js calculateRunwayCurve(), drawn in full.
function drawCurve() {
  const [b1, b2, b3, b4] = beats;
  const H = runway.clientHeight;
  const yMid = H * 0.5, yTop = yMid - H * 0.18, yBottom = yMid + H * 0.18;
  const right = (b) => b.offsetLeft + b.offsetWidth;
  const x1 = b1.offsetLeft + b1.offsetWidth * 0.35;
  const xc1 = (right(b1) + b3.offsetLeft) * 0.5;
  const xt2 = (right(b2) + b4.offsetLeft) * 0.5;
  const xc2 = (right(b3) + right(b4)) * 0.5;
  const xEnd = runway.offsetWidth;
  const k = 0.44;
  const seg = (xa, ya, xb, yb) => `C ${xa + (xb - xa) * k},${ya} ${xb - (xb - xa) * k},${yb} ${xb},${yb}`;
  curvePath.setAttribute('d', [
    `M 0,${yBottom}`, `L ${x1},${yBottom}`,
    seg(x1, yBottom, xc1, yTop),
    seg(xc1, yTop, xt2, yBottom),
    seg(xt2, yBottom, xc2, yTop),
    seg(xc2, yTop, xEnd, yMid),
  ].join(' '));
}

// ---- Paper grain -------------------------------------------------------------

// About's grain recipe (about.js grainTileURL): black/white specks with random
// alpha. Here the strength is baked into the tile's alpha, because the tile is the
// panels' own background (paper grain under everything, moving 1:1 with the
// camera) and a background image has no opacity of its own.
function grainTileURL(strength) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
    img.data[i + 3] = Math.abs(v - 0.5) * 2 * 255 * strength;
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}
const setGrain = (strength) => stack.style.setProperty('--grain-tile', `url(${grainTileURL(strength)})`);

// ---- Window light -----------------------------------------------------------

// Sun through a French window, falling down and to the right: the panes are
// skewed so their bottoms land further right, and the light source sits far off
// the top-left. Everything outside the panes gets the shade, the panes get warmth.
const SKEW_DEG = 28;
// Edge softness of the window's shadow. Low = a window close to the wall in hard
// sun, so the frame reads crisply; high = a far window on a hazy day.
let edgeBlur = 6;
let lightSource = { x: 0, y: 0 };

// The light shares the camera's rig but lags it a little, the way the sun
// creeps across a room: drift is a small fraction of the pan.
const DRIFT = 0.06;
let drift = true;
const lightX = () => (drift ? gsap.getProperty(track, 'x') * DRIFT : 0);

// Where the contact grid's lines sit once the camera has landed on the form. The
// form is the last panel and exactly one frame wide, so at the end of the pan its
// panel coordinates are frame coordinates.
function contactGridLines() {
  const panel = contact.getBoundingClientRect();
  const cells = [...contact.querySelectorAll('.contact-info-item')].map((el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - panel.left, r: r.right - panel.left, t: r.top - panel.top, b: r.bottom - panel.top };
  });
  const [first] = cells;
  return {
    left: Math.min(...cells.map((c) => c.l)),
    right: Math.max(...cells.map((c) => c.r)),
    top: Math.min(...cells.map((c) => c.t)),
    bottom: Math.max(...cells.map((c) => c.b)),
    centre: first.r, // the first cell (Email) ends on the centre line
    middle: first.b, // ...and on the middle line
  };
}

function drawLight() {
  const W = window.innerWidth, H = window.innerHeight;
  const svgOffset = W * 0.3; // the svg starts 30vw left of the frame
  light.setAttribute('viewBox', `0 0 ${W * 1.6} ${H}`);

  // A French window: two casements split by a thick centre mullion, each with
  // thinner glazing bars into four lites. The middle four lites are built from
  // the contact grid, so when the camera lands on the form they fall on its four
  // cells: the glazing bars on the grid's top, middle and bottom lines (skewX
  // leaves horizontals horizontal, so these match exactly), the mullion through
  // its centre point, every lite one cell wide and one cell tall, just slanted.
  // The top and bottom lites run off screen, so the window has no visible edge.
  const g = contactGridLines();
  const mullion = W * 0.03, bar = W * 0.012;
  // At the end of the pan the light has drifted by this much; build it that much
  // back so it lands on the grid after drifting.
  const endDrift = drift ? -maxPan() * DRIFT : 0;
  const ox = svgOffset - endDrift;
  const rowEdges = [
    [-H * 0.2, g.top - bar / 2],
    [g.top + bar / 2, g.middle - bar / 2],
    [g.middle + bar / 2, g.bottom - bar / 2],
    [g.bottom + bar / 2, H * 1.2],
  ];
  const colEdges = [
    [g.left, g.centre - mullion / 2],
    [g.centre + mullion / 2, g.right],
  ];
  const panes = rowEdges.flatMap(([t, b]) => colEdges.map(([l, r]) => ({ x: ox + l, y: t, w: r - l, h: b - t })));
  const rect = ({ x, y, w, h }) => `M ${x},${y} h ${w} v ${h} h ${-w} Z`;
  // Skew about the grid's centre point, so that point (where mullion and middle
  // bar cross) stays put and lands on the grid's centre.
  const cx = ox + g.centre, cy = g.middle;
  const skew = `translate(${cx} ${cy}) skewX(${SKEW_DEG}) translate(${-cx} ${-cy})`;

  // The shade is one shape: a sheet far bigger than the frame with the panes cut
  // out (even-odd), blurred as a whole. The blur region is set in user space and
  // overshoots the sheet, or Chrome clips the blur to the shape's bounding box.
  const pad = W;
  const sheet = `M ${-pad},${-pad} H ${W * 1.6 + pad} V ${H + pad} H ${-pad} Z`;
  light.innerHTML = `
    <defs>
      <filter id="window-soft" filterUnits="userSpaceOnUse" x="${-pad}" y="${-pad}" width="${W * 1.6 + pad * 2}" height="${H + pad * 2}">
        <feGaussianBlur stdDeviation="${edgeBlur}" />
      </filter>
    </defs>
    <g filter="url(#window-soft)">
      <path class="light-shade" fill-rule="evenodd" d="${sheet} ${panes.map(rect).join(' ')}" transform="${skew}" />
      <path class="light-warm" d="${panes.map(rect).join(' ')}" transform="${skew}" />
    </g>`;

  // The source sits up and to the left along the skew, so shadows fall down-right.
  const centreInFrame = g.centre - endDrift;
  lightSource = { x: centreInFrame - H * Math.tan(SKEW_DEG * Math.PI / 180) * 1.6, y: -H * 1.6 };
}

// ---- Shadows ----------------------------------------------------------------

// Shadow length per group (px at the light's centre line).
const shadowLength = { word: 16, tile: 6 };
let lastTrackX = null;
const casters = [...beats, ...tiles];


// The shade's colour: Alabaster under the multiply layer at its current strength,
// channel by channel. Shadows are painted in it (see the CSS on darken).
function setShadeColour(strength) {
  const css = getComputedStyle(document.documentElement);
  const rgb = (name) => css.getPropertyValue(name).trim().match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
  const paper = rgb('--color-alabaster-grey'), ink = rgb('--color-cod-gray');
  const shade = paper.map((c, i) => Math.round(c * (1 - strength + strength * ink[i] / 255)));
  stack.style.setProperty('--shade-rgb', shade.join(' '));
}

// Each caster's shadow points from the light through its centre. Far from the
// light it lengthens a little (up to +40%), so words sliding away stretch. The
// light is held still against the camera here too: it lives in the track, so it
// is moved back by the pan, then on by the drift.
function updateShadows() {
  const trackX = gsap.getProperty(track, 'x');
  if (trackX === lastTrackX) return;
  lastTrackX = trackX;

  const W = window.innerWidth;
  const lx = lightSource.x + lightX();
  gsap.set(light, { x: -trackX + lightX() });
  casters.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.right < -W || r.left > W * 2) return;
    const dx = r.left + r.width / 2 - lx, dy = r.top + r.height / 2 - lightSource.y;
    const d = Math.hypot(dx, dy);
    const len = shadowLength[tiles.includes(el) ? 'tile' : 'word'] * (1 + 0.4 * Math.min(1, Math.abs(dx) / (W * 2)));
    el.style.setProperty('--shadow-x', `${(dx / d * len).toFixed(2)}px`);
    el.style.setProperty('--shadow-y', `${(dy / d * len).toFixed(2)}px`);
  });
}
gsap.ticker.add(updateShadows);
const refreshShadows = () => { lastTrackX = null; updateShadows(); };

// ---- Pan --------------------------------------------------------------------
let target = 0;
// From the panels, not track.scrollWidth: the light lives in the track and is
// moved by transform every frame, which would stretch scrollWidth and let the
// pan run on past the form.
const maxPan = () => runway.offsetWidth + contact.offsetWidth - window.innerWidth;
// expo.out over 0.9s: heavy enough to feel like Lenis on the live site.
const moveTo = gsap.quickTo(track, 'x', { duration: 0.9, ease: 'expo.out' });
function pan(delta) {
  target = gsap.utils.clamp(0, maxPan(), target + delta);
  moveTo(-target);
}
window.addEventListener('wheel', (e) => {
  e.preventDefault();
  pan(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
}, { passive: false });
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') pan(window.innerWidth * 0.4);
  if (e.key === 'ArrowLeft') pan(-window.innerWidth * 0.4);
  if (e.key === 'h' || e.key === 'H') document.querySelector('.light-controls').classList.toggle('is-hidden');
});

// ---- Controls ---------------------------------------------------------------
// Every control shows its value beside it, and Copy values puts them all on the
// clipboard as JSON, keyed by control id, to paste back for the live port.
const values = {};
const bind = (id, apply) => {
  const input = document.getElementById(id);
  const readout = input.parentElement.querySelector('output');
  const run = () => {
    const v = input.type === 'checkbox' ? input.checked : Number(input.value);
    values[id] = v;
    if (readout) readout.textContent = input.type === 'checkbox' ? (v ? 'on' : 'off') : input.value;
    apply(v);
    refreshShadows();
  };
  input.addEventListener('input', run);
  run();
};
bind('light-strength', (v) => { light.style.setProperty('--light-strength', v); setShadeColour(v); });
bind('light-edge', (v) => { edgeBlur = v; drawLight(); });
bind('light-warmth', (v) => light.style.setProperty('--light-warmth', v));
bind('light-drift', (v) => { drift = v; drawLight(); });
bind('word-length', (v) => { shadowLength.word = v; });
bind('word-soft', (v) => stack.style.setProperty('--word-shadow-soft', `${v}px`));
bind('word-alpha', (v) => stack.style.setProperty('--word-shadow-alpha', v));
bind('tile-length', (v) => { shadowLength.tile = v; });
bind('tile-soft', (v) => stack.style.setProperty('--tile-shadow-soft', `${v}px`));
bind('tile-alpha', (v) => stack.style.setProperty('--tile-shadow-alpha', v));
bind('grain', setGrain);

const copyButton = document.getElementById('copy-values');
copyButton.addEventListener('click', async () => {
  const text = JSON.stringify({ contactLight: values }, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'Copied';
  } catch {
    // Clipboard blocked (non-secure context or permission): show it to copy by hand.
    window.prompt('Copy these values:', text);
  }
  setTimeout(() => { copyButton.textContent = 'Copy values'; }, 1400);
});

function layoutAll() {
  layoutRunway();
  drawLight();
  refreshShadows();
}
layoutAll();
// ?at=end opens on the contact form, ?at=<px> at that pan (handy for screenshots).
document.fonts?.ready.then(() => {
  layoutAll();
  const at = new URLSearchParams(location.search).get('at');
  if (at) {
    target = at === 'end' ? maxPan() : gsap.utils.clamp(0, maxPan(), Number(at) || 0);
    gsap.set(track, { x: -target });
    refreshShadows();
  }
});
window.addEventListener('resize', () => { layoutAll(); pan(0); });
