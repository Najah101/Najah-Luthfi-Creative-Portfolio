import gsap from 'gsap';
import { isMobileLayout } from '../layout/layout-mode.js';

// --------------------------------------------------------------------------
// Performance tier: 'full' or 'lite' (GEMINI.md, cross-section interface)
// --------------------------------------------------------------------------
// The site is tuned on a laptop with a discrete GPU. On integrated graphics the
// stacked full-screen effects (blurs, the WebGL background, About's lights) are
// GPU-bound, so modules with a lite variant draw less when the tier is 'lite'.
// Decided once at import, before any section inits, from what the browser says
// about the device; a watchdog may then downgrade once if scrolling is slow.
// Never back up within a visit: switching looks twice would read as a glitch.

const STORAGE_KEY = 'perf-tier';

// Software rendering draws the GPU's work on the CPU: lite on its own.
const SOFTWARE_GPU = /swiftshader|llvmpipe|software|basic render/i;
// Integrated GPUs that struggle with several full-screen layers: Intel's HD and
// UHD lines. Iris Xe and Apple silicon cope and stay full.
const WEAK_GPU = /intel.*\b(u?hd) graphics/i;

// The watchdog's judgement: median frame time over this much scrolling, against
// the slower of SLOW_FRAME_MS and the display's own frame interval at rest × SLOW_FACTOR
// (a 30 Hz power-saving display isn't a slow device).
const WATCH_WINDOW_MS = 2000;
const SLOW_FRAME_MS = 22; // under 45 fps on a 60 Hz screen
const SLOW_FACTOR = 1.35;
const STALL_MS = 250; // a tab switch or a one-off decode, not a trend

function readOverride() {
  const param = new URLSearchParams(window.location.search).get('perf');
  try {
    if (param === 'auto') localStorage.removeItem(STORAGE_KEY);
    else if (param === 'full' || param === 'lite') localStorage.setItem(STORAGE_KEY, param);
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'full' || stored === 'lite') return stored;
  } catch {
    // Storage blocked (private window): the URL still decides for this load
    if (param === 'full' || param === 'lite') return param;
  }
  return null;
}

function gpuRenderer() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return '';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // don't hold a second context
    return String(name || '');
  } catch {
    return '';
  }
}

// Two weak signals, or software rendering, make 'lite': any one alone is common
// on machines that run the site fine (4 cores, a UHD chip beside a discrete GPU).
// The mobile layout is lite on its own: a phone's GPU can draw the full tier,
// but on battery, at 3× pixel density and on a thermally throttled chip it
// can't hold it for a whole visit, and a phone that heats up and drops frames
// halfway down the page is worse than one that never blurred (shared/layout).
function detectTier() {
  if (isMobileLayout()) return 'lite';
  const renderer = gpuRenderer();
  if (SOFTWARE_GPU.test(renderer)) return 'lite';
  const signals = [
    navigator.deviceMemory > 0 && navigator.deviceMemory <= 4,
    navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4,
    Boolean(navigator.connection?.saveData),
    WEAK_GPU.test(renderer),
  ];
  return signals.filter(Boolean).length >= 2 ? 'lite' : 'full';
}

const override = readOverride();
let tier = override ?? detectTier();
document.documentElement.dataset.perf = tier;

export function perfTier() {
  return tier;
}

// Starts the watchdog. Called once from main.js after Lenis exists; does nothing
// when the tier is forced or already lite.
export function initPerfTier(lenis) {
  if (override || tier === 'lite' || !lenis) return;

  const resting = [];
  let restInterval = 1000 / 60;
  let scrolling = [];
  let scrolledMs = 0;

  function watch(time, deltaTime) {
    if (document.hidden || deltaTime > STALL_MS) return;
    if (!lenis.isScrolling) {
      // The display's own pace, from idle frames: the bar a scroll is held to
      resting.push(deltaTime);
      if (resting.length >= 60) {
        restInterval = median(resting);
        resting.length = 0;
      }
      return;
    }
    scrolling.push(deltaTime);
    scrolledMs += deltaTime;
    if (scrolledMs < WATCH_WINDOW_MS) return;
    const slow = median(scrolling) > Math.max(SLOW_FRAME_MS, restInterval * SLOW_FACTOR);
    scrolling = [];
    scrolledMs = 0;
    if (!slow) return;
    gsap.ticker.remove(watch);
    tier = 'lite';
    document.documentElement.dataset.perf = tier;
    window.dispatchEvent(new CustomEvent('perfTierChange', { detail: { tier } }));
  }

  gsap.ticker.add(watch);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
