import gsap from 'gsap';
import { createDust } from './about-dust.js';
import { grainTileURL } from '../../shared/effects/grain-tile.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { perfTier } from '../../shared/perf/perf-tier.js';

// Lite tier (Najah, PLAN.md 10.11): a third of the dust, and the lamps hold still
// inside each shot's setup instead of breathing (the per-shot relight and the
// pointer lean stay). The drift moves three larger-than-screen glows every frame.
const LITE_DUST_DENSITY = 1 / 3;
const isLite = () => perfTier() === 'lite';

// --------------------------------------------------------------------------
// Film Light: out-of-focus practicals behind the story, plus the flicker
// --------------------------------------------------------------------------
// The backdrop is three huge soft lights (key, ember, fill) on pitch black with a fine
// static grain, sitting *behind* the text. Each shot has its own lighting setup
// (see `light` on the shots in about.js), scrubbed by the same smoothed progress as
// the frame (viewfinder.js). The flicker is a separate veil *over* the picture, like
// uneven exposure. Only transform and opacity animate on either layer, so both stay
// on the compositor. The grain tile is full strength; .backdrop-grain's own opacity
// sets how much shows.

// Fixed layer created by JS (appended outside the section, like the wipe copy).
// If one already exists from a previous init, replace it.
function fixedLayer(parent, id, html) {
  document.getElementById(id)?.remove();
  const layer = document.createElement('div');
  layer.id = id;
  layer.className = id;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = html;
  parent.appendChild(layer);
  return layer;
}

export function createFilmstock(parent) {
  const layer = fixedLayer(parent, 'about-filmstock', '<div class="filmstock-flicker"></div>');
  return {
    setActive(on) {
      layer.classList.toggle('is-active', on);
    },
    setPaused(on) {
      layer.classList.toggle('is-paused', on);
    },
    setClip(clipPath) {
      if (layer.style.clipPath !== clipPath) layer.style.clipPath = clipPath;
    }
  };
}

export const LIGHT_NAMES = ['key', 'ember', 'fill'];

// Each light breathes on its own long loop. The periods share no common factor, so
// the three never line up into a visible cycle; the drift lives on an inner element
// so it adds to the per-shot setup instead of fighting it for `transform`.
const LIGHT_DRIFT = {
  key: { x: '6vw', y: '-4vh', scale: 1.06, duration: 23 },
  ember: { x: '-5vw', y: '5vh', scale: 0.94, duration: 31 },
  fill: { x: '4vw', y: '6vh', scale: 1.08, duration: 37 }
};

// The drift tweens in vw/vh (LIGHT_DRIFT), which GSAP keeps as written. Converted
// here by arithmetic: getProperty's own px conversion measures a temporary
// element, a layout per call.
const VIEWPORT_UNIT = { vw: () => window.innerWidth / 100, vh: () => window.innerHeight / 100, px: () => 1 };
function driftPx(el, prop) {
  const raw = String(gsap.getProperty(el, prop, 'native'));
  const unit = raw.match(/[a-z%]+$/)?.[0] || 'px';
  return (parseFloat(raw) || 0) * (VIEWPORT_UNIT[unit]?.() ?? 1);
}

// How much each lamp lights the dust, from its glow's peak alpha in about.css
// (key 20% Dust Grey, ember 26% Brown Red, fill 8% Alabaster)
const LIGHT_DUST_GAIN = { key: 1, ember: 0.9, fill: 0.45 };

// setup = { key: [x, y, scale, opacity], … } with x/y as fractions of the viewport
export function lightVars(setup, W, H) {
  const out = {};
  for (const name of LIGHT_NAMES) {
    const [fx, fy, scale, opacity] = setup[name];
    out[name] = { x: fx * W, y: fy * H, scale, opacity };
  }
  return out;
}

export function createBackdrop(parent) {
  const layer = fixedLayer(parent, 'about-backdrop', `
    ${LIGHT_NAMES.map(n => `<div class="backdrop-light is-${n}"><div class="backdrop-glow"></div></div>`).join('')}
    <canvas class="about-dust"></canvas>
    <div class="backdrop-grain"></div>
  `);
  layer.style.setProperty('--grain-tile', `url(${grainTileURL()})`);

  const lights = {};
  const drift = [];
  for (const name of LIGHT_NAMES) {
    lights[name] = layer.querySelector(`.is-${name}`);
    const { duration, ...to } = LIGHT_DRIFT[name];
    drift.push(gsap.to(lights[name].firstElementChild, {
      ...to, duration, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true
    }));
  }

  // The dust reads where each lamp is every frame, so the per-shot relight, the
  // drift and the pointer lean all reach it without being told. Worked out from
  // GSAP's transform values, not getBoundingClientRect: the frame ticker has just
  // written those transforms, so a rect read would force a layout every frame.
  // A light's box is centred on its origin (about.css), so its centre is its x/y
  // plus the lean (xPercent of its own size); scale is about the centre. The glow's
  // drift sits inside the light, so the light's scale applies to it too.
  const sizes = {};
  const measureLights = () => LIGHT_NAMES.forEach((name) => { sizes[name] = lights[name].offsetWidth; });
  measureLights();
  window.addEventListener('resize', measureLights);

  const dust = createDust(layer.querySelector('.about-dust'), {
    reduceMotion: prefersReducedMotion(),
    density: isLite() ? LITE_DUST_DENSITY : 1,
    getLights: () => LIGHT_NAMES.map((name) => {
      const light = lights[name];
      const glow = light.firstElementChild;
      const size = sizes[name];
      const get = gsap.getProperty(light);
      const scale = get('scale');
      return {
        x: get('x') + get('xPercent') / 100 * size + driftPx(glow, 'x') * scale,
        y: get('y') + get('yPercent') / 100 * size + driftPx(glow, 'y') * scale,
        r: size / 2 * scale * gsap.getProperty(glow, 'scale'),
        strength: get('opacity') * LIGHT_DUST_GAIN[name],
        warm: name === 'ember'
      };
    })
  });

  let active = false;
  let paused = false;
  const syncDrift = () => drift.forEach(t => (active && !paused && !prefersReducedMotion() && !isLite() ? t.play() : t.pause()));
  window.addEventListener('perfTierChange', () => {
    syncDrift();
    dust.setDensity(LITE_DUST_DENSITY);
  });

  return {
    lights,
    dust,

    // About's pause control: the lamps hold where they are and the dust stops
    setPaused(on) {
      paused = on;
      syncDrift();
      dust.setFrozen(on);
    },

    // Rides in under the wipe copy with the same clip, then drops behind the in-flow
    // section once the wipe lands (the copy and the in-flow slate are pixel-identical
    // at p = 1, so the swap can't be seen).
    setWipe(p, clipPath) {
      const on = p > 0;
      if (on !== active) {
        active = on;
        layer.classList.toggle('is-active', on);
        syncDrift();
        dust.setActive(on);
      }
      const wiping = on && p < 1;
      layer.classList.toggle('is-wiping', wiping);
      const clip = wiping ? clipPath : 'none';
      if (layer.style.clipPath !== clip) layer.style.clipPath = clip;
    }
  };
}
