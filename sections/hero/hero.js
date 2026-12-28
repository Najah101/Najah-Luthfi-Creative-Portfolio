import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
// Each encode is cropped to its painted box; this says where the box sat in its frame
import { perfTier } from '../../shared/perf/perf-tier.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { playIntro } from './hero-intro.js';
import LAYER_BOXES from '../../resources/Hero BG/Layers/layers.json';

// Three WebP encodes per layer from scripts/hero-layers.mjs (npm run media:hero),
// plus AVIFs for the layers it marks (the sky)
const LAYER_URLS = import.meta.glob('../../resources/Hero BG/Layers/*.{webp,avif}', {
  eager: true, query: '?url', import: 'default'
});
const LAYER_ASPECT = 5504 / 3072; // the masters' frame

// The layers are 105vw × 105vh, each frame placed as background-size: cover, so the
// width it must fill is the larger of the two sides at the masters' aspect, in device pixels.
// Up to 15% past a set's width still reads sharp at rest (the fly-through zooms past
// any size), so each set covers up to 1.15× its width. A 1080p screen, or a 1080p
// laptop at 125% scaling, needs ~2030 px and gets the 1920 set: ~60% of the 2560
// set's bytes, which itself is half the 3840's. Its halftone dots are a touch softer
// than the 2560's at that size; Najah compared both and chose it (2026-11-02).
// Picked once at load: a later resize keeps what has already decoded.
// Lite (perf-tier.js) stops at the 2560 set: a weak laptop with a 4K or other
// very sharp screen otherwise downloads and decodes the 3840 set (~4 MB, 2.25×
// the 2560's pixels), which delays the hero's first paint; the 2560 set there
// is only slightly softer (Najah, 2026-11-03). A mid-visit downgrade comes
// after the layers have loaded, so only a tier decided at load applies.
const LAYER_WIDTHS = [1920, 2560, 3840];
const LITE_MAX_LAYER_WIDTH = 2560;
function layerWidth() {
  const cssWidth = Math.max(window.innerWidth, window.innerHeight * LAYER_ASPECT) * 1.05;
  const need = cssWidth * (window.devicePixelRatio || 1);
  // A phone in portrait shows only the middle quarter of a frame, yet its 3×
  // screen asks for the 3840 set: seven layers of that decoded is more image
  // memory than mobile Safari allows a tab, so phones stop at 2560 whatever
  // the tier (a forced ?perf=full included)
  const capped = perfTier() === 'lite' || isMobileLayout();
  const widths = capped ? LAYER_WIDTHS.filter(w => w <= LITE_MAX_LAYER_WIDTH) : LAYER_WIDTHS;
  return widths.find(w => need <= w * 1.15) ?? widths.at(-1);
}

function layerUrl(slug, width, format = 'webp') {
  return LAYER_URLS[`../../resources/Hero BG/Layers/${slug}-${width}.${format}`];
}

// The layer covers itself with a frame box exactly as background-size: cover would
// place the uncropped encode (hero.css), and the crop sits in that frame at its
// box, so every pixel lands where it did. The frame takes the encode's own aspect
// (2560×1429, not quite the masters' 5504:3072), as cover did.
// No decoding="async" on the <img>: with it Chrome drew tiles before the decode
// landed, and on 2x screens (the 3840 set) parts of the main cloud were missing
// for seconds after the curtain lifted.
// The layers the reveal waits for (KEY_LAYERS) are fetched at high priority: all
// seven sit in the viewport, so the browser would otherwise share the line
// between them evenly.
function createLayerArt(slug, width, key) {
  const { frame: [frameW, frameH], box: [x, y, w, h] } = LAYER_BOXES[slug][width];
  const frame = document.createElement('div');
  frame.className = 'hero-layer-frame';
  frame.style.setProperty('--frame-aspect', frameW / frameH);
  const img = document.createElement('img');
  img.className = 'hero-layer-art';
  img.alt = '';
  Object.assign(img.style, {
    left: `${(x / frameW) * 100}%`,
    top: `${(y / frameH) * 100}%`,
    width: `${(w / frameW) * 100}%`,
    height: `${(h / frameH) * 100}%`
  });
  // An AVIF, where one exists, goes first; browsers without AVIF take the WebP.
  // The <picture> is unpositioned, so the <img> still places itself in the frame.
  // src is set last: a detached <img> starts fetching the moment it gets one, and
  // the WebP would download before the <picture> could choose the AVIF.
  const avif = layerUrl(slug, width, 'avif');
  if (avif) {
    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.type = 'image/avif';
    source.srcset = avif;
    picture.append(source, img);
    frame.appendChild(picture);
  } else {
    frame.appendChild(img);
  }
  if (key) img.fetchPriority = 'high';
  img.src = layerUrl(slug, width);
  return { frame, img };
}

gsap.registerPlugin(ScrollTrigger);

// Past this the curtain lifts on whatever has arrived: on a slow connection a
// visitor sees a partial sky rather than a black screen with no end.
const REVEAL_TIMEOUT_MS = 8000;

// Where in the fly-through (timeline seconds) the whole hero starts to fade. Until
// then the opaque sky covers the WebGL background, which waits for the `sky-clear`
// mark this becomes.
// 0.45, not later: Works' centre video shows only through this dissolve, and it
// has to be seen coming out of the cloud (Najah: at 0.6 it came too late).
// sections/videos/works-arrival.js keeps the same number as SKY_THINS.
const HERO_FADE_START = 0.45;

// One curve per role in the fly-through, scrubbed by scroll:
// - UI leaving (nav, buttons, the lines around the title): power2.out, so the
//   first notch of scroll already moves them and the page answers at once.
// - Camera push (cloud layers and title scaling): power2.in. Linear scale reads as
//   braking, since each step is a smaller share of the size already reached; easing
//   in keeps the dolly gathering speed into the cloud.
// - Crossfade (hero out, Works in): sine.inOut, soft at both ends like the curtain.
const EASE = { leave: 'power2.out', push: 'power2.in', dissolve: 'sine.inOut' };

// The fly-through runs over FLIGHT_SCREENS of scroll, in timeline seconds 0–1.
// Then the pin holds Works still for HOLD_SCREENS more: without it Works sat
// framed at a single scroll pixel, and scrolling by hand always ran past it.
// Shorter on phones and tablets, where 2.5 took several swipes to reach a video (Najah).
const FLIGHT_SCREENS = isMobileLayout() ? 1.5 : 2.5;
// Phones and tablets only pause: Works runs on down the page there, so a long hold would
// read as a stuck scroll.
const HOLD_SCREENS = isMobileLayout() ? 0.15 : 0.5;
const FLIGHT_DURATION = 1;

// The layers that fill the frame: the reveal waits for these and the title. The
// sky is the whole backdrop and the main cloud the tower behind the title; the
// other five are scattered details over them. Waiting for all seven held the
// curtain on the slowest of them (PLAN 10.7g); those now fade in as they arrive.
const KEY_LAYERS = new Set(['sky', 'main-cloud']);

// A detail layer that decodes after the reveal fades in rather than popping:
// sine.out, so it is already mostly there when the eye catches it and settles
// softly. Slower than a UI fade, as befits scenery.
const LATE_LAYER_FADE = { duration: 0.9, ease: 'sine.out' };

// Holds the hero's curtain until the title and the key layers have downloaded
// and decoded, then lifts it in one fade from black (the film opening, not a UI
// fade). sine.inOut keeps both ends soft so the black never "snaps" off.
// On every load Najah's logo intro plays over it instead
// (hero-intro.js): it holds before its transition until the same decode, then
// opens onto the hero, and the curtain goes the moment it does.
// The other layers' frames are hidden until their own decode (the fly-through
// tweens each layer's outer element, never its frame, so this can't fight it).
// Resolves once the hero can be seen: the curtain is gone.
function revealWhenDecoded(container, layers, intro, markReady) {
  const curtain = container.querySelector('.hero-curtain');
  let revealed = false;

  layers.filter(layer => !layer.key).forEach(({ frame, img }) => {
    gsap.set(frame, { opacity: 0 });
    // A layer that fails to load stays hidden: the scene reads without it
    img.decode().then(() => {
      if (revealed) gsap.to(frame, { opacity: 1, ...LATE_LAYER_FADE });
      else gsap.set(frame, { opacity: 1 });
    }, () => {});
  });

  if (!curtain) {
    revealed = true;
    markReady();
    return Promise.resolve();
  }

  const decodes = layers.filter(layer => layer.key).map(({ img }) => img.decode());
  const title = container.querySelector('.hero-image-title');
  if (title) decodes.push(title.decode());

  // The serif lines too, or on a slow connection they fade in in the fallback
  // serif and swap mid-reveal. load(), not fonts.ready: that only waits for fonts
  // already requested, and at this point the italic may not have been asked for.
  const line = container.querySelector('.hero-title-line');
  if (line) {
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(line);
    decodes.push(document.fonts.load(`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`));
  }

  // allSettled: a layer that fails to load must not hold the curtain forever
  const decoded = Promise.allSettled(decodes);
  const timeout = new Promise(resolve => setTimeout(resolve, REVEAL_TIMEOUT_MS));

  const ready = Promise.race([decoded, timeout]);
  // Set as the curtain starts to go, so a layer decoding mid-lift fades in
  ready.then(() => {
    revealed = true;
    markReady();
  });

  return intro.then(async (introRevealsIt) => {
    if (!introRevealsIt) {
      await ready;
      await gsap.to(curtain, { opacity: 0, duration: 1.4, ease: 'sine.inOut' });
    }
    curtain.remove();
  });
}

// Progress through the flight only: the hold after it is Works at rest
function reportFlight(timeline) {
  const progress = Math.min(1, timeline.time() / FLIGHT_DURATION);
  window.dispatchEvent(new CustomEvent('heroFlight', { detail: { progress } }));
}

// Scroll y where the fly-through lands (Works framed), before the hold
function flightEnd(timeline) {
  const { start, end } = timeline.scrollTrigger;
  return start + (end - start) * (FLIGHT_DURATION / timeline.duration());
}

export function initHero(containerId, lenis) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Before the layers exist: the intro locks scroll and hides the page while it plays
  let markReady;
  const heroReady = new Promise((resolve) => { markReady = resolve; });
  const intro = playIntro(heroReady, lenis);

  const width = layerWidth();
  const layerData = [
    { slug: 'sky', z: 0, speed: 0.01 },
    { slug: 'stars', z: 5, speed: 0.05 },
    { slug: 'moon', z: 10, speed: 0.05 },
    { slug: 'distant-clouds', z: 20, speed: 0.15 },
    { slug: 'main-cloud', z: 30, speed: 0.3 },       // the tower behind the title
    { slug: 'midground-clouds', z: 40, speed: 0.6 },
    { slug: 'foreground-clouds', z: 50, speed: 1.2 }
  ];

  const layers = [];

  layerData.forEach((layer) => {
    const el = document.createElement('div');
    el.classList.add('hero-layer');
    el.style.zIndex = layer.z;
    const key = KEY_LAYERS.has(layer.slug);
    const { frame, img } = createLayerArt(layer.slug, width, key);
    el.appendChild(frame);
    container.appendChild(el);
    layers.push({ el, frame, img, key, speed: layer.speed });
  });

  const revealed = revealWhenDecoded(container, layers, intro, markReady);

  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
  }, { passive: true });

  const heroImage = document.querySelector('.hero-image-title');
  const heroHitArea = document.querySelector('.hero-text-hit-area');

  // The lines above and below the title are placed from its height, and the
  // whole hero scales with its width: CSS sizes the title, so the scale is read
  // back from it rather than computed twice (hero.css). At this title width the
  // lines and buttons are full size; a wider title grows alone.
  const FULL_SCALE_TITLE_WIDTH = 800;
  function syncTitleSize() {
    if (!heroImage) return;
    container.style.setProperty('--hero-image-height', `${heroImage.offsetHeight}px`);
    container.style.setProperty('--hero-scale', Math.min(1, heroImage.offsetWidth / FULL_SCALE_TITLE_WIDTH));
  }
  window.addEventListener('resize', syncTitleSize, { passive: true });
  if (heroImage) {
    if (heroImage.complete) {
      syncTitleSize();
    } else {
      heroImage.addEventListener('load', syncTitleSize);
    }
  }

  // On gsap.ticker with the site's other loops. It idles once the hero has faded
  // out (autoAlpha leaves visibility: hidden inline, so it also wakes on the way
  // back, scrub lag included) and once the layers have caught up with the mouse.
  function startParallax() {
    const SETTLED = 1e-4;
    function animate() {
      if (container.style.visibility === 'hidden') return;
      const dx = mouseX - currentX;
      const dy = mouseY - currentY;
      if (Math.abs(dx) < SETTLED && Math.abs(dy) < SETTLED) return;

      // 0.05 per 60fps frame, normalised so the trail feels the same at 30 or 120fps
      const follow = 1 - Math.pow(0.95, gsap.ticker.deltaRatio());
      currentX += dx * follow;
      currentY += dy * follow;

      layers.forEach(layer => {
        const xPos = currentX * layer.speed * -40;
        const yPos = currentY * layer.speed * -40;
        gsap.set(layer.el, { x: xPos, y: yPos, force3D: true });
      });
    }
    gsap.ticker.add(animate);
    return () => {
      gsap.ticker.remove(animate);
      currentX = currentY = 0;
      gsap.set(layers.map(l => l.el), { x: 0, y: 0 });
    };
  }

  // The fly-through is rebuilt per motion preference; gsap.matchMedia reverts one
  // build (tweens, pin, inline styles) and runs the other if the setting changes live.
  let tl;
  let reduceMotion = false;

  function buildFlyThrough(reduced) {
    const timeline = gsap.timeline({
      // Works arrives with the camera: it plays its own entrance from this
      // (GEMINI.md contract), smoothed exactly as the clouds are drawn
      onUpdate: () => reportFlight(timeline),
      scrollTrigger: {
        trigger: "#hero-video-stack",
        pin: true,
        scrub: 1,
        start: "top top",
        // Reduced motion keeps the pin (Works still starts where it ends) but drops
        // to one screen: more scroll than that with nothing moving is dead space.
        end: `+=${((reduced ? 1 : FLIGHT_SCREENS) + HOLD_SCREENS) * 100}%`
      }
    });

    const animQueue = [
      // Name, links and logo leave as one: the nav CSS turns this variable into
      // their slide and fade, and lets the close-button X override it
      { el: document.getElementById('main-nav'), start: 0, duration: 0.25, ease: EASE.leave, navHide: 1, opacity: null },
      // The wrapper only slides: opacity < 1 on it would make it a backdrop root and
      // the buttons' frosted glass would cut out in one frame. Its children fade instead;
      // opacity on the glass element itself fades the blur with it.
      { el: document.querySelector('.hero-bottom-text'), start: 0, duration: 0.25, ease: EASE.leave, y: 150, opacity: null },
      { el: document.querySelectorAll('.hero-bottom-text .industrial-btn'), start: 0, duration: 0.25, ease: EASE.leave, hide: true },
      // The tags part from the title as the camera pushes in: one down, one up
      { el: document.querySelector('.hero-subtitle'), start: 0, duration: 0.25, ease: EASE.leave, y: 150 },
      { el: document.querySelector('.hero-portfolio-tag'), start: 0, duration: 0.25, ease: EASE.leave, y: -150 },
      { el: layers[6].el, start: 0.02, duration: 0.3, ease: EASE.push, scale: 3 }, // foreground
      { el: heroHitArea, start: 0.05, duration: 0.35, ease: EASE.push, scale: 2.5 }, // the title
      { el: layers[5].el, start: 0.10, duration: 0.4, ease: EASE.push, scale: 2.5 }, // midground
      { el: layers[4].el, start: 0.15, duration: 0.45, ease: EASE.push, scale: 2.5 }, // main cloud
      { el: layers[3].el, start: 0.20, duration: 0.5, ease: EASE.push, scale: 2 }, // distant clouds
      { el: layers[2].el, start: 0.25, duration: 0.55, ease: EASE.push, scale: 1.5 }, // moon
      { el: layers[1].el, start: 0.30, duration: 0.6, ease: EASE.push, scale: 1.5 }, // stars
      // Fade out the entire hero section; Works and the WebGL background show through
      { el: document.getElementById('hero'), start: HERO_FADE_START, duration: 1 - HERO_FADE_START, ease: EASE.dissolve, opacity: 0, hide: true }
    ];

    animQueue.forEach(item => {
      if (item.el) {
        const vars = {
          ease: item.ease,
          duration: item.duration
        };
        // Every item fades out unless it names a target; null leaves opacity alone
        if (item.opacity !== null) vars.opacity = item.opacity !== undefined ? item.opacity : 0;
        // Faded is not gone: the buttons opt back into pointer events, so
        // at opacity 0 they still took clicks over the carousel and kept their Tab
        // stops. autoAlpha adds visibility: hidden at 0 and lifts it on the way back.
        if (item.hide) { vars.autoAlpha = vars.opacity; delete vars.opacity; }
        // Reduced motion: no zoom or slide (the vestibular triggers), only the crossfade
        if (!reduced && item.scale !== undefined) vars.scale = item.scale;
        if (!reduced && item.y !== undefined) vars.y = item.y;
        // Not gated by `reduced`: the nav CSS drops the slide and keeps the fade
        if (item.navHide !== undefined) vars['--nav-scroll-hide'] = item.navHide;
        if (Object.keys(vars).length > 2) timeline.to(item.el, vars, item.start);
      }
    });

    // The hold: nothing moves, so the scrub maps those screens onto Works at rest
    const flightScreens = reduced ? 1 : FLIGHT_SCREENS;
    timeline.to({}, { duration: FLIGHT_DURATION * HOLD_SCREENS / flightScreens }, FLIGHT_DURATION);

    return timeline;
  }

  const mm = gsap.matchMedia();
  mm.add({ full: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    reduceMotion = ctx.conditions.reduced;
    tl = buildFlyThrough(reduceMotion);
    if (!reduceMotion) return startParallax();
  });

  // Handle click-to-scroll for the Explore Works button, the Nav Works link and the scroll cue
  const exploreWorksBtn = document.querySelector('industrial-btn[href="#videos"]');
  const navWorksBtn = document.querySelector('.nav-links a[href="#videos"]');

  const scrollToVideos = (e) => {
    e.preventDefault();
    if (lenis && tl && tl.scrollTrigger) {
      // Scroll to the exact pixel position where the hero fly-through finishes:
      // a 3 s glide, or an instant jump under reduced motion
      lenis.scrollTo(flightEnd(tl), reduceMotion ? { immediate: true } : { duration: 3 });
    }
  };

  // Works shares the hero's pinned stack and sits under it, invisible, until the
  // fly-through ends. Tabbing out of the hero would otherwise walk focus through
  // tiles nobody can see and then jump to Stills, so keyboard focus landing there
  // early plays the fly-through like Explore Works does. Keyboard only
  // (:focus-visible): the pointer can't reach Works before it's on screen anyway.
  const stack = document.getElementById('hero-video-stack');
  if (stack) stack.addEventListener('focusin', (e) => {
    if (container.contains(e.target) || !e.target.matches(':focus-visible')) return;
    // Only on the way in: Tab within Works mid-glide mustn't restart it
    if (e.relatedTarget && stack.contains(e.relatedTarget) && !container.contains(e.relatedTarget)) return;
    if (!tl || !tl.scrollTrigger || window.scrollY >= flightEnd(tl) - 1) return;
    scrollToVideos(e);
  });
  if (exploreWorksBtn) exploreWorksBtn.addEventListener('click', scrollToVideos);
  if (navWorksBtn) navWorksBtn.addEventListener('click', scrollToVideos);

  // Scroll marks (GEMINI.md contract): Works starts where the fly-through ends and
  // holds until `works-hold-end`; the sky clears where the hero's fade starts on
  // the scrubbed timeline
  ScrollTrigger.addEventListener('refresh', () => {
    if (!tl || !tl.scrollTrigger) return;
    reportFlight(tl);
    const { start, end } = tl.scrollTrigger;
    const skyClear = start + (end - start) * (HERO_FADE_START / tl.duration());
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'hero',
        marks: [{ id: 'home', y: 0 }, { id: 'sky-clear', y: skyClear }, { id: 'works', y: flightEnd(tl) }, { id: 'works-hold-end', y: end }]
      }
    }));
  });

  // For the scroll cue (main.js hands it over)
  return { revealed, goToWorks: scrollToVideos };
}
