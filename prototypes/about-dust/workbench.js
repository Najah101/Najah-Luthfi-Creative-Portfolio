// About dust workbench: the About backdrop (same about.css classes, same per-shot
// light setups) with the dust layer in it, and live controls. Wheel or ↑/↓ steps
// through the shots like the About stepper, relighting the lamps and moving the
// camera, so the dust can be judged in every setup. Copy values gives the settings
// object to pass to createDust() when it moves into the live section.
import gsap from 'gsap';
import { grainTileURL } from '/shared/effects/grain-tile.js';
import { mediaUrl } from '/shared/media/media-url.js';
import { createDust, DUST_DEFAULTS } from '/sections/about/about-dust.js';

const STORAGE_KEY = 'about-dust';
const slateSection = document.getElementById('about');
const controls = document.querySelector('.dust-controls');
const shotSelect = document.getElementById('shot');
const showSlate = document.getElementById('show-slate');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Backdrop -----------------------------------------------------------------
// Mirrors film-light.js LIGHT_DRIFT and the `light` setups on about.js shots. Copied, not
// imported: neither is exported (the shots are built inside initAbout). Keep in step if those change.
const LIGHT_NAMES = ['key', 'ember', 'fill'];
const LIGHT_DRIFT = {
  key: { x: '6vw', y: '-4vh', scale: 1.06, duration: 23 },
  ember: { x: '-5vw', y: '5vh', scale: 0.94, duration: 31 },
  fill: { x: '4vw', y: '6vh', scale: 1.08, duration: 37 }
};
const SHOTS = [
  { label: 'TAKE 01 // SLATE', light: { key: [0.2, 0.18, 1, 0.8], ember: [0.88, 0.95, 0.8, 0.5], fill: [0.62, 0.08, 0.8, 0.3] } },
  { label: 'SC 01 // INDIA', light: { key: [0.08, 0.1, 0.9, 0.45], ember: [0.7, 0.62, 1.25, 1], fill: [0.35, 0.92, 0.8, 0.25] } },
  { label: 'SC 02 // UK', light: { key: [0.76, 0.3, 1.15, 1], ember: [1.05, 1.05, 0.7, 0.3], fill: [0.2, 0.7, 0.9, 0.4] } },
  { label: 'SC 03 // THE CUT', light: { key: [0.44, 0.36, 1, 0.8], ember: [0.58, 0.62, 1, 0.8], fill: [0.5, 0.08, 0.7, 0.3] } },
  { label: 'EXPERIENCE', light: { key: [0.5, 1.08, 1.2, 0.45], ember: [0.08, 1.1, 0.9, 0.35], fill: [0.92, -0.05, 0.8, 0.2] } },
  { label: 'BIN // SKILL GRAPH', light: { key: [0.5, 0.52, 0.7, 0.7], ember: [0.5, 0.6, 0.55, 0.6], fill: [0.5, 0.45, 0.5, 0.2] } },
  { label: 'MASTER // 2.39:1', light: { key: [0.5, 0.5, 0.6, 0.1], ember: [0.5, 0.55, 0.5, 0.18], fill: [0.5, 0.5, 0.4, 0] } }
];

// Mirrors LIGHT_DUST_GAIN in film-light.js
const LIGHT_GAIN = { key: 1, ember: 0.9, fill: 0.45 };

const backdrop = document.createElement('div');
backdrop.id = backdrop.className = 'about-backdrop';
backdrop.classList.add('is-active');
backdrop.setAttribute('aria-hidden', 'true');
backdrop.innerHTML = `
  ${LIGHT_NAMES.map(n => `<div class="backdrop-light is-${n}"><div class="backdrop-glow"></div></div>`).join('')}
  <canvas class="about-dust"></canvas>
  <div class="backdrop-grain"></div>
`;
backdrop.style.setProperty('--grain-tile', `url(${grainTileURL()})`);
document.body.prepend(backdrop);

const lights = {};
for (const name of LIGHT_NAMES) {
  lights[name] = backdrop.querySelector(`.is-${name}`);
  const { duration, ...to } = LIGHT_DRIFT[name];
  if (!reduceMotion) gsap.to(lights[name].firstElementChild, { ...to, duration, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

function lightVars(name, shot) {
  const [fx, fy, scale, opacity] = SHOTS[shot].light[name];
  return { x: fx * window.innerWidth, y: fy * window.innerHeight, scale, opacity };
}

// The dust reads the lamps from the DOM each frame, so drift, relighting and (live)
// the pointer lean all reach it without being told
function readLights() {
  return LIGHT_NAMES.map((name) => {
    const rect = lights[name].firstElementChild.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      r: rect.width / 2,
      strength: gsap.getProperty(lights[name], 'opacity') * LIGHT_GAIN[name],
      warm: name === 'ember'
    };
  });
}

const dust = createDust(backdrop.querySelector('.about-dust'), { getLights: readLights, reduceMotion });
dust.setActive(true);

// ---- Shots: relight and move the camera like the stepper ------------------------
let shot = 0;
const shotLabel = document.querySelector('.dust-shot');
const cam = { y: 0 };
let lastCamY = 0;

function goToShot(next, animate = true) {
  next = gsap.utils.clamp(0, SHOTS.length - 1, next);
  const dir = Math.sign(next - shot);
  shot = next;
  shotLabel.textContent = `${String(shot + 1).padStart(2, '0')} / ${SHOTS[shot].label}`;
  shotSelect.value = String(shot);
  slateSection.classList.toggle('is-hidden', !showSlate.checked || shot !== 0);

  const duration = animate ? 1.4 : 0;
  for (const name of LIGHT_NAMES) {
    gsap.to(lights[name], { ...lightVars(name, shot), duration, ease: 'sine.inOut', overwrite: true });
  }
  // One viewport of camera travel per step, on the stepper's slow-in/slow-out
  if (animate && dir) {
    gsap.to(cam, {
      y: `+=${dir * window.innerHeight}`, duration: 1.1, ease: 'power3.inOut', overwrite: true,
      onUpdate: () => { dust.nudge(cam.y - lastCamY); lastCamY = cam.y; }
    });
  }
}

let wheelLock = 0;
window.addEventListener('wheel', (e) => {
  if (e.target.closest('.dust-controls')) return;
  const now = performance.now();
  if (now < wheelLock || Math.abs(e.deltaY) < 4) return;
  wheelLock = now + 900;
  goToShot(shot + Math.sign(e.deltaY));
}, { passive: true });

window.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input')) return;
  if (e.key === 'ArrowDown' || e.key === 'PageDown') goToShot(shot + 1);
  if (e.key === 'ArrowUp' || e.key === 'PageUp') goToShot(shot - 1);
  if (e.key === 'h' || e.key === 'H') controls.classList.toggle('is-hidden');
});

window.addEventListener('resize', () => goToShot(shot, false));

// ---- The live slate, for legibility -------------------------------------------
const html = await (await fetch('/index.html')).text();
const liveSlate = new DOMParser().parseFromString(html, 'text/html').getElementById('about-slate');
slateSection.appendChild(document.importNode(liveSlate, true));
const logo = slateSection.querySelector('.about-logo');
if (logo) {
  logo.setAttribute('src', mediaUrl(logo.dataset.mediaKey));
  logo.play().catch(() => {});
}

// ---- Controls -----------------------------------------------------------------
shotSelect.innerHTML = SHOTS.map((s, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')}</option>`).join('');

const saved = (() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; }
})();
const values = {};
const inputs = [];

const bind = (id, apply) => {
  const input = document.getElementById(id);
  const readout = input.parentElement.querySelector('output');
  const read = () => (input.type === 'checkbox' ? input.checked : Number(input.value));
  const defaultValue = read();
  if (id in saved) {
    if (input.type === 'checkbox') input.checked = saved[id];
    else input.value = saved[id];
  }
  const run = () => {
    const v = read();
    values[id] = v;
    if (readout) readout.textContent = input.type === 'checkbox' ? (v ? 'on' : 'off') : input.value;
    apply(v);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(values)); } catch { /* private window */ }
  };
  input.addEventListener(input.tagName === 'SELECT' || input.type === 'checkbox' ? 'change' : 'input', run);
  inputs.push({ input, defaultValue, run });
  run();
};

const DUST_KEYS = Object.keys(DUST_DEFAULTS);
for (const key of DUST_KEYS) bind(key, (v) => dust.setSettings({ [key]: v }));
bind('show-slate', () => goToShot(shot, false));
bind('show-lamps', (v) => backdrop.classList.toggle('lamps-hidden', !v));
shotSelect.addEventListener('change', () => goToShot(Number(shotSelect.value)));
goToShot(0, false);

// Copies the settings object to pass to createDust() in film-light.js
const copyButton = document.getElementById('copy-values');
copyButton.addEventListener('click', async () => {
  const text = `const DUST_SETTINGS = {\n${DUST_KEYS.map(k => `  ${k}: ${values[k]}`).join(',\n')}\n};`;
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'Copied';
  } catch {
    // Clipboard blocked (non-secure context or permission): show it to copy by hand.
    window.prompt('Copy these values:', text);
  }
  setTimeout(() => { copyButton.textContent = 'Copy values'; }, 1400);
});

document.getElementById('reset-values').addEventListener('click', () => {
  inputs.forEach(({ input, defaultValue, run }) => {
    if (input.type === 'checkbox') input.checked = defaultValue;
    else input.value = defaultValue;
    run();
  });
});

// ?clean starts with the panel hidden, ?shot=N on shot N (for screenshots)
const params = new URLSearchParams(location.search);
if (params.has('clean')) controls.classList.add('is-hidden');
if (params.has('shot')) goToShot(Number(params.get('shot')) - 1, false);
