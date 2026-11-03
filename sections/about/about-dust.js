// Dust in the light: motes hanging in About's air that only show where the backdrop's
// lamps fall on them, like dust in a projector beam. They have no light of their own;
// each frame a mote samples the lights at its position, so the dust follows the
// per-shot relighting for free and goes dark when the picture fades out.
//
// The caller hands over a canvas and a getLights() that reads the backdrop, and drives
// setActive() / nudge(). Tuned in /prototypes/about-dust/.
import gsap from 'gsap';

export const DUST_DEFAULTS = {
  count: 260,       // motes at 1920x1080; scales with the viewport's area
  size: 1,          // multiplies every mote's size
  brightness: 1,    // how strongly a lit mote shows
  ambient: 0.05,    // how much a mote shows outside every light (0 = only in the beams)
  drift: 1,         // speed of the slow air currents
  updraft: 0.35,    // warm air rising off the lamps
  turbulence: 1,    // how much the currents curl
  wake: 1,          // how hard a moving pointer stirs the air
  wakeRadius: 220,  // px around the pointer that gets stirred
  glint: 0.6,       // flakes catching the light as they turn
  bokeh: 1,         // count of the large out-of-focus motes in front
  parallax: 1       // depth shift with the pointer and with scroll
};

// Three depths. Far motes are fine specks that barely move; near ones are past the
// focus plane, so they read as soft discs (bokeh) and drift fastest across frame.
const LAYERS = [
  { share: 0.7, depth: 0.25, size: [0.5, 1.2], speed: 0.45, alpha: 1 },
  { share: 0.3, depth: 0.6, size: [1, 2.2], speed: 0.8, alpha: 0.9 },
  { share: 0.035, depth: 1, size: [9, 24], speed: 1.5, alpha: 0.22, bokeh: true }
];

const REFERENCE_AREA = 1920 * 1080;
const SPRITE_PX = 128;

// Closest-side radial gradients (about.css) fall to zero at the box edge; this curve
// matches their stops closely enough that a mote dims where the glow dims.
function falloff(d, r) {
  const t = d / r;
  return t >= 1 ? 0 : Math.pow(1 - t, 1.6);
}

function tokenRGB(name) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// A white-hot speck: hard core, short soft halo
function dotSprite([r, g, b]) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  const ctx = c.getContext('2d');
  const h = SPRITE_PX / 2;
  const grad = ctx.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.25, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return c;
}

// Out-of-focus disc: flat body with a slightly brighter rim and a soft edge, like a
// real lens's bokeh rather than a blurred dot
function bokehSprite([r, g, b]) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  const ctx = c.getContext('2d');
  const h = SPRITE_PX / 2;
  const grad = ctx.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.78, `rgba(${r},${g},${b},0.7)`);
  grad.addColorStop(0.9, `rgba(${r},${g},${b},0.85)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return c;
}

/**
 * @param {HTMLCanvasElement} canvas  fills the viewport (position: fixed or inside a fixed layer)
 * @param {object} options
 * @param {() => {x:number,y:number,r:number,strength:number,warm:boolean}[]} options.getLights
 *        light centres and radii in viewport px; strength 0..1; warm = the ember
 * @param {number} [options.density] share of the motes kept (the lite tier keeps a third)
 */
export function createDust(canvas, { getLights, settings = {}, reduceMotion = false, density = 1 }) {
  const ctx = canvas.getContext('2d');
  const s = { ...DUST_DEFAULTS, ...settings };

  // Neutral motes catch the grey key and fill; warm ones the ember. The ember on its
  // own (Brown Red) is too dark to read as a lit speck, so its motes are lifted
  // toward Alabaster: dust in red light glows warm, not maroon.
  const neutral = tokenRGB('--color-alabaster-grey');
  const red = tokenRGB('--color-brown-red');
  const warm = red.map((c, i) => Math.round(c + (neutral[i] - c) * 0.35));
  const sprites = {
    dot: [dotSprite(neutral), dotSprite(warm)],
    bokeh: [bokehSprite(neutral), bokehSprite(warm)]
  };

  let W = 0, H = 0;
  let motes = [];
  let time = 0;
  let active = false;
  // Still air (reduced motion, or About's pause): the motes only change when the
  // lamps or the scroll move them, so the canvas redraws only then
  let frozen = false;
  let dirty = true;
  let lastLightKey = '';

  // Pointer, with a smoothed velocity so one jittery event doesn't kick the air
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, nx: 0, ny: 0, last: 0 };
  // Parallax offsets per layer, eased so the depth shift lags like a heavy rig
  let lean = { x: 0, y: 0 };

  function spawn(layer, anywhere) {
    const [min, max] = layer.size;
    return {
      layer,
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 20,
      size: min + Math.random() * (max - min),
      seed: Math.random() * 100,
      wander: Math.random() * Math.PI * 2,  // brownian heading
      wx: 0, wy: 0,                          // velocity left by the pointer's wake
      phase: Math.random() * Math.PI * 2,    // flake rotation, for glints
      spin: 0.3 + Math.random() * 1.3,
      twinkle: 0.75 + Math.random() * 0.25   // each flake has its own reflectance
    };
  }

  function populate() {
    dirty = true;
    const scale = (W * H) / REFERENCE_AREA;
    motes = [];
    for (const layer of LAYERS) {
      const n = Math.round(s.count * layer.share * scale * density * (layer.bokeh ? s.bokeh * 2.2 : 1));
      for (let i = 0; i < n; i++) motes.push(spawn(layer, true));
    }
  }

  // One canvas px per CSS px, even on 2x screens: the motes are soft glows, and
  // Najah saw no difference from 2x on his 2x laptop (Phase 10.8c, 2026-11-03),
  // while 2x had four times the pixels to clear and blend every frame.
  // The browser stretches the canvas to its CSS size.
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    populate();
  }

  function onPointerMove(e) {
    const now = performance.now();
    const dt = Math.max(1, now - pointer.last) / 1000;
    if (pointer.last && dt < 0.1) {
      // px/s, smoothed: a flick reads as a gust, not a single-frame spike
      pointer.vx += ((e.clientX - pointer.x) / dt - pointer.vx) * 0.35;
      pointer.vy += ((e.clientY - pointer.y) / dt - pointer.vy) * 0.35;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.nx = e.clientX / W - 0.5;
    pointer.ny = e.clientY / H - 0.5;
    pointer.last = now;
  }

  // Slow, curling currents from a few crossed sine waves: cheap, smooth, and with
  // incommensurate rates it never visibly repeats over the length of a visit
  function flow(x, y, seed) {
    const t = time * s.turbulence;
    const fx = Math.sin(y * 0.0042 + t * 0.13 + seed) + 0.5 * Math.sin(y * 0.0113 - t * 0.071 + x * 0.002);
    const fy = 0.6 * Math.cos(x * 0.0037 - t * 0.109 + seed * 0.7) + 0.3 * Math.sin((x + y) * 0.006 + t * 0.05);
    return [fx, fy];
  }

  function step(dt) {
    time += dt;
    const settle = Math.pow(0.12, dt);  // wake bleeds off over ~1 s: the air stills
    const stir = Math.min(1, dt * 9);
    const pSpeed = Math.hypot(pointer.vx, pointer.vy);
    const R = s.wakeRadius;

    // The pointer's own velocity decays when it stops, so a resting pointer stops stirring
    pointer.vx *= Math.pow(0.02, dt);
    pointer.vy *= Math.pow(0.02, dt);

    const leanK = 1 - Math.pow(0.08, dt);
    lean.x += (pointer.nx - lean.x) * leanK;
    lean.y += (pointer.ny - lean.y) * leanK;

    for (const m of motes) {
      const L = m.layer;
      const [fx, fy] = flow(m.x, m.y, m.seed);
      m.wander += (Math.random() - 0.5) * 3 * dt;
      const speed = 9 * s.drift * L.speed;

      // Wake: motes near a moving pointer are dragged along its path and curl off to
      // the side it passed on, like air behind a hand; near motes look more stirred
      // because they're closer to the lens
      if (s.wake > 0 && pSpeed > 20) {
        const sx = m.x + lean.x * L.depth * -28 * s.parallax;
        const sy = m.y + lean.y * L.depth * -20 * s.parallax;
        const dx = sx - pointer.x, dy = sy - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          const f = (1 - d / R) ** 2 * s.wake * (0.4 + L.depth);
          const side = Math.sign(dx * pointer.vy - dy * pointer.vx) || 1;
          const curlX = (-pointer.vy / pSpeed) * side * Math.min(pSpeed, 900) * 0.12;
          const curlY = (pointer.vx / pSpeed) * side * Math.min(pSpeed, 900) * 0.12;
          m.wx += (pointer.vx * 0.3 + curlX - m.wx) * f * stir;
          m.wy += (pointer.vy * 0.3 + curlY - m.wy) * f * stir;
        }
      }
      m.wx *= settle;
      m.wy *= settle;

      m.x += (fx * speed + Math.cos(m.wander) * 2.5 * L.speed + m.wx) * dt;
      m.y += (fy * speed + Math.sin(m.wander) * 2.5 * L.speed - 7 * s.updraft * L.speed + m.wy) * dt;
      m.phase += m.spin * dt;

      // Wrap with a margin wide enough that a bokeh disc never pops at the edge
      const pad = m.size * s.size * 2 + 30;
      if (m.y < -pad) { m.y = H + pad; m.x = Math.random() * W; }
      else if (m.y > H + pad) { m.y = -pad; m.x = Math.random() * W; }
      if (m.x < -pad) m.x = W + pad;
      else if (m.x > W + pad) m.x = -pad;
    }
  }

  function draw(lights) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';  // overlapping motes add up like light

    for (const m of motes) {
      const L = m.layer;
      const x = m.x + lean.x * L.depth * -28 * s.parallax;
      const y = m.y + lean.y * L.depth * -20 * s.parallax;

      let lit = 0, ember = 0;
      for (const l of lights) {
        const f = falloff(Math.hypot(x - l.x, y - l.y), l.r) * l.strength;
        if (l.warm) ember += f; else lit += f;
      }

      // A flake turning edge-on to the lamp flares for a moment; pow keeps the flare
      // rare and short (a few % of each turn), so it reads as a glint, not a blink
      const glint = 1 + s.glint * 3 * Math.pow(Math.max(0, Math.sin(m.phase)), 28);
      const k = s.brightness * L.alpha * m.twinkle * (L.bokeh ? 1 : glint);
      const aNeutral = Math.min(1, (lit + s.ambient) * k);
      const aWarm = Math.min(1, ember * k);
      if (aNeutral + aWarm < 0.004) continue;

      const size = m.size * s.size * (L.bokeh ? 1 : 4);  // dot sprites are mostly halo
      const [spriteN, spriteW] = L.bokeh ? sprites.bokeh : sprites.dot;
      if (aNeutral > 0.002) {
        ctx.globalAlpha = aNeutral;
        ctx.drawImage(spriteN, x - size / 2, y - size / 2, size, size);
      }
      if (aWarm > 0.002) {
        ctx.globalAlpha = aWarm;
        ctx.drawImage(spriteW, x - size / 2, y - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick() {
    // Capped so a backgrounded tab doesn't come back to one huge leap
    const dt = Math.min(gsap.ticker.deltaRatio() / 60, 0.05);
    const lights = getLights();
    if (!reduceMotion && !frozen) {
      step(dt);
      draw(lights);
      return;
    }
    // Whole px and three decimals of strength: finer changes can't be seen
    const key = lights.map(l => `${l.x | 0},${l.y | 0},${l.r | 0},${l.strength.toFixed(3)}`).join('|');
    if (!dirty && key === lastLightKey) return;
    dirty = false;
    lastLightKey = key;
    draw(lights);
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  return {
    setActive(on) {
      if (on === active) return;
      active = on;
      dirty = true;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    },

    // About's pause control: the air stops, but the motes still take the lamps'
    // light as the stepper relights each shot
    setFrozen(on) {
      frozen = on;
      dirty = true;
    },

    // Thins the motes already in the air rather than respawning them, so a switch
    // mid-view drops specks instead of scattering the whole field. Evenly spaced
    // through the list (built layer by layer), so every depth keeps its share.
    setDensity(next) {
      if (next >= density) return;
      const keep = next / density;
      density = next;
      motes = motes.filter((_, i) => Math.floor((i + 1) * keep) > Math.floor(i * keep));
      dirty = true;
    },

    setSettings(next) {
      const repopulate = next.count !== undefined && next.count !== s.count
        || next.bokeh !== undefined && next.bokeh !== s.bokeh;
      Object.assign(s, next);
      dirty = true;
      if (repopulate) populate();
    },

    // Scroll moves the camera, not the air: shift every mote by its depth so the
    // dust parallaxes past the (fixed) lights as the stepper travels
    nudge(dy) {
      if (reduceMotion || !dy) return;
      dirty = true;
      for (const m of motes) m.y -= dy * m.layer.depth * 0.18 * s.parallax;
    },

    destroy() {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    }
  };
}
