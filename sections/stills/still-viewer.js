import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { showMediaOffline, clearMediaOffline } from '../../shared/components/media-offline.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import { createViewerNav, nearestVisible, rollCount, pad, ARROW_PREV, ARROW_NEXT } from '../../shared/components/viewer-nav.js';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { createBackStep } from '../../shared/layout/back-button.js';
import { onSwipe, onSwipeDown } from '../../shared/components/swipe.js';

// Stills viewer: stills have no details to show, so they don't use the video
// detail overlay. A tile shows a crop of its photo (object-fit: cover); the
// viewer shows the whole photo at its own ratio. The flight "uncrops" one
// into the other:
//
//   F = the photo's final rect: its natural ratio fitted inside the viewport
//       margins (contain), so it can never leave the screen.
//   T = the tile's visible image rect.
//   The viewer photo's box always keeps the photo's ratio, so it can't stretch.
//   At p = 0 it is the rect that covers T (exactly what the tile shows) and a
//   clip-path cuts it to T; at p = 1 it is F, unclipped. Box and clip both
//   interpolate linearly between those, and since T sits inside the covering
//   box at p = 0 and both end on F, the clip stays inside the image the whole
//   way: no empty edge on any ratio.
//
//   The box is resized every frame rather than laid out at F and scaled with a
//   transform: a GPU-shrunk F-size raster doesn't resample like the tile does,
//   and frame 0 visibly changed. Sized for real, the img paints at the tile's
//   size the same way the tile does, so the handover is pixel-identical.
//
//   The moodboard shades its top and bottom edges over the tiles; the viewer
//   sits above that, so it carries its own copy over the photo, fading with p.
//
// Once landed, the arrows (and ←/→) page through the stills the caller passed
// in `ids`. Two photo layers take turns: the outgoing one slides off one side
// as the incoming one slides in from the other (next from the right, the same
// way a scroll post pans), like a filmstrip being pulled,
// with a horizontal motion blur driven by their speed. Closing flies back to
// the current still's tile if one is on screen, and fades out if not.
//
// Scroll stills (Instagram scroll posts, `slides` > 1) land like any other on
// slide 1, then the frame opens out by PEEK of a slide on each side, showing
// the edges of the slides either side. The slides sit edge to edge on one
// track, so panning keeps the seams joined: the frame glides along a single
// image. The small arrows on those edges, a drag or a trackpad swipe pan the
// track; the outer arrows and ←/→ still page between stills. Each layer clips
// itself to its own frame (a negative clip-path inset reaches past the box),
// so the frame travels with the layer when paging between stills.

const byId = new Map(stills.map(still => [still.id, still]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const MARK = 12;       // crop-mark arm length (px)
const MARK_GAP = 6;    // marks sit this far outside the photo's corners
const PEEK = 0.1;      // a scroll still's frame shows this much of a slide either side
// Past either end, a drag moves the track this fraction of the hand: it gives,
// but plainly there's nothing more
const RUBBER = 0.3;
// A release faster than this (px/ms) flicks on a whole slide even if it hasn't
// crossed halfway
const FLICK_SPEED = 0.35;

let viewer = null;

function margins() {
  // Mobile: the arrows sit along the bottom (viewer-nav.css), so the photo
  // takes the width less the gutter and the crop marks' reach, and the height
  // less the close X above and the arrow row below
  if (isMobileLayout()) {
    return {
      x: 16 + MARK_GAP + MARK / 2,
      y: Math.max(window.innerHeight * 0.1, 76),
    };
  }
  // Sides clear the arrows (2vw + 24px inset, clear of the scroll rail, + 48px
  // hit area + 16px air), never less
  // than 4vw; top and bottom clear the close X (18px inset + 32px hit area)
  return {
    x: Math.max(window.innerWidth * 0.04, window.innerWidth * 0.02 + 88),
    y: Math.max(window.innerHeight * 0.08, 72),
  };
}

function fitRect(naturalW, naturalH) {
  const m = margins();
  const fit = Math.min((window.innerWidth - 2 * m.x) / naturalW, (window.innerHeight - 2 * m.y) / naturalH);
  const w = naturalW * fit;
  const h = naturalH * fit;
  return { l: (window.innerWidth - w) / 2, t: (window.innerHeight - h) / 2, w, h };
}

const rectOf = (el) => {
  const r = el.getBoundingClientRect();
  return { l: r.left, t: r.top, w: r.width, h: r.height };
};

const lerp = (a, b, p) => a + (b - a) * p;

// The row rounds the img itself; the moodboard rounds the img's frame
const radiusOf = (img) => parseFloat(getComputedStyle(img).borderRadius)
  || parseFloat(getComputedStyle(img.parentElement).borderRadius) || 0;

// Neighbours' lg files are decoded ahead so a slide can show them at once.
// Only the URLs are kept: holding the decoded Images would pin ~13MB each.
const decodedUrls = new Set();
const pendingUrls = new Map();
function preload(url) {
  if (decodedUrls.has(url)) return Promise.resolve(true);
  if (!pendingUrls.has(url)) {
    const image = new Image();
    image.src = url;
    pendingUrls.set(url, image.decode()
      .then(() => { decodedUrls.add(url); return true; }, () => false)
      .finally(() => pendingUrls.delete(url)));
  }
  return pendingUrls.get(url);
}

function createStillViewer() {
  const root = document.createElement('div');
  root.className = 'still-viewer';
  const layerMarkup = `
      <div class="still-viewer-photo">
        <div class="still-viewer-track">
          <img class="still-viewer-img is-base" alt="" draggable="false" />
          <img class="still-viewer-img is-sharp" alt="" draggable="false" aria-hidden="true" />
        </div>
      </div>`;
  root.innerHTML = `
    <div class="still-viewer-scrim" data-cursor="CLOSE"></div>
    <div class="still-viewer-stage">
      ${layerMarkup}
      ${layerMarkup}
      <div class="still-viewer-shade" aria-hidden="true"></div>
    </div>
    <div class="still-viewer-slide-nav">
      <span class="still-viewer-edge is-prev" aria-hidden="true"></span>
      <span class="still-viewer-edge is-next" aria-hidden="true"></span>
      <button class="viewer-chevron still-viewer-slide-arrow is-prev" data-cursor-icon="left" aria-label="Previous slide">${ARROW_PREV}</button>
      <button class="viewer-chevron still-viewer-slide-arrow is-next" data-cursor-icon="right" aria-label="Next slide">${ARROW_NEXT}</button>
      <p class="still-viewer-slide-count" aria-live="polite">
        <span class="still-viewer-slide-mask"><span>01</span></span>
        <span class="still-viewer-slide-total">/ 01</span>
      </p>
    </div>
    <span class="still-viewer-mark is-tl" aria-hidden="true"></span>
    <span class="still-viewer-mark is-tr" aria-hidden="true"></span>
    <span class="still-viewer-mark is-bl" aria-hidden="true"></span>
    <span class="still-viewer-mark is-br" aria-hidden="true"></span>
    <button class="close-x still-viewer-close" data-cursor="CLOSE" aria-label="Close still">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M5,5 L19,19" />
        <path d="M19,5 L5,19" />
      </svg>
    </button>
  `;
  // Outside #app's transformed runway, so `position: fixed` means the viewport
  document.body.appendChild(root);

  const scrim = root.querySelector('.still-viewer-scrim');
  const stage = root.querySelector('.still-viewer-stage');
  const closeBtn = root.querySelector('.still-viewer-close');
  const marks = [...root.querySelectorAll('.still-viewer-mark')];
  const shade = root.querySelector('.still-viewer-shade');
  const slideNav = root.querySelector('.still-viewer-slide-nav');
  const slidePrev = slideNav.querySelector('.still-viewer-slide-arrow.is-prev');
  const slideNext = slideNav.querySelector('.still-viewer-slide-arrow.is-next');
  const slideMask = slideNav.querySelector('.still-viewer-slide-mask');
  const slideTotal = slideNav.querySelector('.still-viewer-slide-total');
  // One peek's share of the opened-out frame, for the edge shading and arrows
  slideNav.style.setProperty('--edge', `${(100 * PEEK) / (1 + 2 * PEEK)}%`);
  // Arrows, counter and the paging slide, shared with the video detail
  const nav = createViewerNav(root, { noun: 'still', blurId: 'still-viewer-motion-blur' });
  // Fade in and out together with the close X
  const controls = [closeBtn, ...nav.controls];
  const dialog = createDialogFocus(root, { label: 'Still', initial: () => closeBtn });
  const backStep = createBackStep(close);

  // Each layer holds two stacked images: the file it opened with, and the lg
  // file that fades in over it once it has landed and decoded
  // A scroll still's slides 2…n sit after slide 1 (base/sharp) on the track.
  // `F` is always one slide's rect, centred in the frame; `peek` (0–1) opens
  // the frame out by PEEK either side; `pan` is the slide in view, fractional
  // mid-pan, and `slide` the one it's heading for.
  const layers = [...root.querySelectorAll('.still-viewer-photo')].map(el => ({
    el,
    track: el.querySelector('.still-viewer-track'),
    base: el.querySelector('.is-base'),
    sharp: el.querySelector('.is-sharp'),
    stillId: null,
    natural: { w: 1, h: 1 },
    F: null,
    sharpReady: false,
    isOffline: false,
    slides: 1,
    extraSlides: [],
    peek: 0,
    pan: 0,
    slide: 0,
  }));
  let cur = layers[0];
  const otherLayer = () => (cur === layers[0] ? layers[1] : layers[0]);

  const markSetters = marks.map(mark => ({ x: gsap.quickSetter(mark, 'x', 'px'), y: gsap.quickSetter(mark, 'y', 'px') }));

  let tileEl = null;
  let tileImg = null;
  let T = null;
  let start = null; // photo box that covers T
  let fromMoodboard = false;
  const flight = { p: 0 };

  // Paging
  let ids = [];
  let idx = 0;
  let scope = null;
  let slideTween = null;
  let navToken = 0;

  function setBox(layer, l, t, w, h) {
    const s = layer.el.style;
    s.left = `${l}px`;
    s.top = `${t}px`;
    s.width = `${w}px`;
    s.height = `${h}px`;
  }

  function placeMarks(l, t, r, b) {
    const corners = [
      [l - MARK_GAP, t - MARK_GAP],
      [r + MARK_GAP - MARK, t - MARK_GAP],
      [l - MARK_GAP, b + MARK_GAP - MARK],
      [r + MARK_GAP - MARK, b + MARK_GAP - MARK],
    ];
    corners.forEach(([x, y], i) => { markSetters[i].x(x); markSetters[i].y(y); });
  }

  // A scroll still fits its opened-out frame inside the margins; F is the
  // slide at its centre
  function layoutFinal(layer) {
    const k = layer.slides > 1 ? 1 + 2 * PEEK : 1;
    const frame = fitRect(layer.natural.w * k, layer.natural.h);
    const w = frame.w / k;
    layer.F = { l: frame.l + (frame.w - w) / 2, t: frame.t, w, h: frame.h };
  }

  // The layer's visible frame: F, opened out by its peek
  function frameOf(layer) {
    const F = layer.F;
    const px = PEEK * F.w * layer.peek;
    return { l: F.l - px, t: F.t, r: F.l + F.w + px, b: F.t + F.h };
  }

  // Percent of the layer box, so it holds through resizes
  function applyFrame(layer) {
    layer.el.style.clipPath = layer.slides > 1 ? `inset(0 ${-100 * PEEK * layer.peek}%)` : '';
    layer.track.style.transform = layer.pan ? `translateX(${-100 * layer.pan}%)` : '';
  }

  function measureTile() {
    T = rectOf(tileImg);
    const F = cur.F;
    // object-fit: cover, centred: F's ratio scaled until it fills T both ways
    const scale = Math.max(T.w / F.w, T.h / F.h);
    const w = F.w * scale;
    const h = F.h * scale;
    start = { l: T.l + (T.w - w) / 2, t: T.t + (T.h - h) / 2, w, h };
  }

  // One progress value drives the photo, the clip, the shade and the marks together
  function render() {
    const p = flight.p;
    const F = cur.F;
    setBox(cur, lerp(start.l, F.l, p), lerp(start.t, F.t, p), lerp(start.w, F.w, p), lerp(start.h, F.h, p));
    if (fromMoodboard) shade.style.opacity = 1 - p;

    const l = lerp(T.l, F.l, p);
    const t = lerp(T.t, F.t, p);
    const r = lerp(T.l + T.w, F.l + F.w, p);
    const b = lerp(T.t + T.h, F.t + F.h, p);
    const radius = lerp(tileRadius, 0, p);
    // The frame only opens out once landed, so this widens the marks from F
    const px = PEEK * F.w * cur.peek;
    // Landed, the clip would only equal F; dropping it lets a slide travel past F
    stage.style.clipPath = p >= 1 ? ''
      : `inset(${t}px ${window.innerWidth - r}px ${window.innerHeight - b}px ${l}px round ${radius}px)`;
    placeMarks(l - px, t, r + px, b);
    applyFrame(cur);
    placeSlideNav();
  }

  // Tiles hold small files. The lg file loads during the flight but only
  // shows once the photo has landed and it has decoded, fading in over the
  // small one: swapping it mid-flight read as a sudden change of image.
  let hasLanded = false;

  function revealSharp(layer) {
    if (!hasLanded || slideTween || layer !== cur || !layer.sharpReady || !tileEl) return;
    // The small file failed but lg came through: re-frame to the photo's real
    // ratio and let it fade in over the offline frame
    if (layer.isOffline) {
      layer.isOffline = false;
      layoutFinal(layer);
      render();
      layer.base.style.visibility = 'hidden';
      clearMediaOffline(layer.el);
    }
    gsap.to(layer.sharp, { opacity: 1, duration: 0.4, ease: 'power1.inOut' });
  }

  // A base file that failed to decode leaves the 3:4 fallback box: it shows
  // MEDIA OFFLINE until (if ever) the lg file lands
  function markOffline(layer) {
    layer.isOffline = !layer.base.naturalWidth;
    if (layer.isOffline) showMediaOffline(layer.el, { blank: true });
  }

  function sharpen(layer, still) {
    const url = stillUrl(still, 'lg');
    preload(url).then(async (ok) => {
      if (!ok || layer.stillId !== still.id) return;
      layer.sharp.src = url;
      await layer.sharp.decode().catch(() => {});
      if (layer.stillId !== still.id) return;
      if (layer.isOffline) layer.natural = { w: layer.sharp.naturalWidth, h: layer.sharp.naturalHeight };
      layer.sharpReady = true;
      revealSharp(layer);
    });
  }

  function clearLayer(layer) {
    gsap.killTweensOf([layer.el, layer.sharp]);
    layer.base.removeAttribute('src');
    layer.sharp.removeAttribute('src');
    gsap.set(layer.sharp, { opacity: 0 });
    gsap.set(layer.el, { clearProps: 'transform,opacity,filter' });
    layer.el.style.visibility = 'hidden';
    layer.base.style.visibility = '';
    clearMediaOffline(layer.el);
    layer.isOffline = false;
    layer.stillId = null;
    layer.sharpReady = false;
    gsap.killTweensOf(layer);
    layer.extraSlides.forEach(slide => { gsap.killTweensOf(slide.sharp); slide.el.remove(); });
    layer.extraSlides = [];
    layer.slides = 1;
    layer.peek = 0;
    layer.pan = 0;
    layer.slide = 0;
    layer.el.removeAttribute('data-cursor');
    applyFrame(layer);
  }

  // ── Scroll stills ──

  // Slides 2…n of a scroll still, on md files (quick); lg follows after landing
  function buildSlides(layer, still) {
    layer.slides = still.slides;
    if (still.slides < 2) return;
    layer.el.dataset.cursor = 'DRAG';
    const label = still.alt || 'Still';
    layer.base.alt = `${label}, slide 1 of ${still.slides}`;
    for (let n = 2; n <= still.slides; n++) {
      const el = document.createElement('div');
      el.className = 'still-viewer-slide';
      el.style.left = `${(n - 1) * 100}%`;
      el.innerHTML = `
        <img class="still-viewer-img is-base" alt="" draggable="false" />
        <img class="still-viewer-img is-sharp" alt="" draggable="false" aria-hidden="true" />`;
      const slide = { el, base: el.querySelector('.is-base'), sharp: el.querySelector('.is-sharp') };
      slide.base.alt = `${label}, slide ${n} of ${still.slides}`;
      slide.base.src = stillUrl(still, 'md', n);
      layer.track.appendChild(el);
      layer.extraSlides.push(slide);
    }
  }

  // The other slides' lg files, once the photo has landed: each fades in over
  // its md file when decoded, as slide 1 does
  function sharpenSlides(layer) {
    const still = byId.get(layer.stillId);
    if (!still) return;
    layer.extraSlides.forEach((slide, i) => {
      if (slide.sharp.getAttribute('src')) return;
      const url = stillUrl(still, 'lg', i + 2);
      preload(url).then(async (ok) => {
        if (!ok || layer.stillId !== still.id || !slide.el.isConnected) return;
        slide.sharp.src = url;
        await slide.sharp.decode().catch(() => {});
        if (layer.stillId !== still.id) return;
        gsap.to(slide.sharp, { opacity: 1, duration: 0.4, ease: 'power1.inOut' });
      });
    });
  }

  const isScroll = () => cur.slides > 1;
  let slideNavShown = false;

  // The slide controls ride the current layer's fully opened frame
  function placeSlideNav() {
    if (!isScroll() || !cur.F) return;
    const F = cur.F;
    const px = PEEK * F.w;
    const s = slideNav.style;
    s.left = `${F.l - px}px`;
    s.top = `${F.t}px`;
    s.width = `${F.w + 2 * px}px`;
    s.height = `${F.h}px`;
  }

  // An edge with no slide behind it is scrim: its arrow and shading go
  function updateSlideEnds() {
    slideNav.classList.toggle('is-first', cur.slide === 0);
    slideNav.classList.toggle('is-last', cur.slide === cur.slides - 1);
    // Out of the tab order too
    slidePrev.disabled = cur.slide === 0;
    slideNext.disabled = cur.slide === cur.slides - 1;
  }

  function showSlideNav() {
    if (!isScroll() || slideNavShown) return;
    slideNavShown = true;
    slideTotal.textContent = `/ ${pad(cur.slides)}`;
    rollCount(slideMask, pad(cur.slide + 1));
    updateSlideEnds();
    placeSlideNav();
    slideNav.classList.add('is-shown');
    gsap.killTweensOf(slideNav);
    gsap.fromTo(slideNav, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
  }

  function hideSlideNav(duration = 0.15) {
    if (!slideNavShown) return;
    slideNavShown = false;
    gsap.killTweensOf(slideNav);
    gsap.to(slideNav, {
      opacity: 0, duration, ease: 'power1.in',
      onComplete: () => slideNav.classList.remove('is-shown'),
    });
  }

  // Once the photo has landed on slide 1, the frame opens out to show the
  // slides either side, then the slide controls come
  function openFrame(layer) {
    if (layer.slides < 2) return;
    gsap.killTweensOf(layer);
    if (reduceMotion.matches) {
      layer.peek = 1;
      render();
      showSlideNav();
      return;
    }
    // A decisive widening that settles long, after the photo has come to rest
    gsap.to(layer, {
      peek: 1, duration: 0.7, ease: 'expo.out', onUpdate: render,
      onComplete: showSlideNav,
    });
  }

  // `ease` is the pan's role: a deliberate glide for a click, a quick settle
  // that carries the hand's momentum for a released drag
  function panTo(n, { ease = 'power3.inOut', duration = 0.7 } = {}) {
    const target = gsap.utils.clamp(0, cur.slides - 1, n);
    const dir = Math.sign(target - cur.slide);
    if (dir) rollCount(slideMask, pad(target + 1), dir);
    cur.slide = target;
    updateSlideEnds();
    gsap.killTweensOf(cur, 'pan');
    if (reduceMotion.matches) {
      cur.pan = target;
      applyFrame(cur);
      return;
    }
    gsap.to(cur, { pan: target, duration, ease, onUpdate: () => applyFrame(cur) });
  }

  const canPan = () => isScroll() && hasLanded && slideNavShown && !slideTween;

  function stepSlide(dir) {
    if (canPan()) panTo(cur.slide + dir);
  }

  // Past either end the track gives, but only RUBBER of the overshoot
  function rubber(pan) {
    const last = cur.slides - 1;
    if (pan < 0) return pan * RUBBER;
    if (pan > last) return last + (pan - last) * RUBBER;
    return pan;
  }

  // Drag: the track follows the hand and settles on a slide on release. A
  // press that barely moves is a click: on an edge, it pans to that slide.
  let drag = null;

  function onDragStart(e) {
    if (e.currentTarget !== cur.el || !canPan() || e.button !== 0) return;
    gsap.killTweensOf(cur, 'pan');
    drag = { x: e.clientX, from: cur.pan, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
    cur.el.setPointerCapture(e.pointerId);
  }

  function onDragMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    if (!drag.moved) return;
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.speed = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
    cur.pan = rubber(drag.from - dx / cur.F.w);
    applyFrame(cur);
  }

  function onDragEnd(e) {
    if (!drag) return;
    const { moved, speed, from, lastT } = drag;
    drag = null;
    if (!moved) {
      const F = cur.F;
      if (e.clientX < F.l) stepSlide(-1);
      else if (e.clientX > F.l + F.w) stepSlide(1);
      return;
    }
    // A pause before letting go is not a flick
    const isFlick = Math.abs(speed) > FLICK_SPEED && e.timeStamp - lastT < 80;
    let target = Math.round(cur.pan);
    if (isFlick && target === Math.round(from)) target -= Math.sign(speed);
    panTo(target, { ease: 'power3.out', duration: 0.5 });
  }

  // Trackpad swipe: moves the track like a drag; settles once the wheel goes quiet
  let wheelSettle = 0;
  function onWheel(e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    // Taken even when it can't pan, so the browser doesn't swipe back a page
    e.preventDefault();
    if (!canPan() || drag) return;
    gsap.killTweensOf(cur, 'pan');
    cur.pan = rubber(cur.pan + e.deltaX / cur.F.w);
    applyFrame(cur);
    clearTimeout(wheelSettle);
    wheelSettle = setTimeout(() => panTo(Math.round(cur.pan), { ease: 'power3.out', duration: 0.5 }), 120);
  }

  function preloadNeighbours() {
    if (ids.length < 2) return;
    [idx - 1, idx + 1].forEach(i => {
      const still = byId.get(ids[(i + ids.length) % ids.length]);
      if (still) preload(stillUrl(still, 'lg'));
    });
  }

  let isPending = false;
  // Tiles round their image by --radius-xs; the flight eases it to sharp corners
  let tileRadius = 0;

  // Called once the close flight has landed back on the tile, or right away if
  // this open is refused, so a caller that holds its tile still is always released
  let onLanded = null;

  async function open(el, { ids: sequence = [], scope: tileScope = null, onClosed } = {}) {
    if (tileEl || isPending) { onClosed?.(); return; }
    const still = byId.get(el.dataset.stillId);
    const source = el.querySelector('img');
    if (!still || !source) { onClosed?.(); return; }
    onLanded = onClosed;

    isPending = true;
    // A lazy row tile may not have loaded yet; its ratio is needed for F
    if (!source.naturalWidth) await source.decode().catch(() => {});
    // The viewer's copy must be decoded before the tile hides, or the handover
    // shows a blank frame and the photo pops in. It's the tile's cached file,
    // so this is quick. Nothing is open until then; a close meanwhile is a no-op.
    cur = layers[0];
    clearLayer(layers[1]);
    cur.base.src = source.currentSrc || source.src;
    await cur.base.decode().catch(() => {});
    markOffline(cur);
    isPending = false;

    tileEl = el;
    tileImg = source;
    tileRadius = radiusOf(source);
    fromMoodboard = !!el.closest('.stills-moodboard-container');

    ids = sequence.includes(still.id) ? sequence : [still.id];
    idx = ids.indexOf(still.id);
    scope = tileScope;
    nav.setTotal(ids.length);
    nav.setCount(idx + 1);

    cur.stillId = still.id;
    cur.base.alt = source.alt;
    buildSlides(cur, still);
    cur.natural = { w: source.naturalWidth || 3, h: source.naturalHeight || 4 };
    cur.el.style.visibility = '';
    hasLanded = false;
    cur.sharpReady = false;
    gsap.killTweensOf(cur.sharp);
    gsap.set(cur.sharp, { opacity: 0 });
    sharpen(cur, still);

    layoutFinal(cur);
    measureTile();

    root.classList.add('is-open');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true, id: 'still' } }));

    gsap.killTweensOf([flight, scrim, marks, ...controls]);

    const land = () => {
      hasLanded = true;
      revealSharp(cur);
      sharpenSlides(cur);
      openFrame(cur);
      preloadNeighbours();
    };

    if (reduceMotion.matches) {
      // No flight: the photo and scrim crossfade in place
      flight.p = 1;
      render();
      land();
      tileImg.style.visibility = 'hidden';
      gsap.fromTo([scrim, stage, marks, ...controls], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
    } else {
      flight.p = 0;
      render();
      // Same frame as the first render, so the tile's pixels hand over seamlessly
      tileImg.style.visibility = 'hidden';
      gsap.set(stage, { opacity: 1 });
      // Decisive leave, long settle: the photo lands well after the scrim
      gsap.to(flight, { p: 1, duration: 0.95, ease: 'expo.inOut', onUpdate: render, onComplete: land });
      gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      // Marks appear once they've left the tile's edge, controls as the photo lands
      gsap.fromTo(marks, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out', delay: 0.15 });
      gsap.fromTo(controls, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', delay: 0.6, stagger: 0.05 });
    }
    dialog.open();
    backStep.open();
  }

  async function go(dir) {
    if (!tileEl || !hasLanded || ids.length < 2) return;
    // A click mid-slide lands the running one first, then starts from there
    if (slideTween) slideTween.progress(1);
    drag = null;
    clearTimeout(wheelSettle);
    hideSlideNav();

    idx = (idx + dir + ids.length) % ids.length;
    nav.setCount(idx + 1, dir);
    const still = byId.get(ids[idx]);
    const token = ++navToken;

    // lg if it was decoded ahead, else the md file now (small, quick) and lg after landing
    const lgUrl = stillUrl(still, 'lg');
    const hasLg = decodedUrls.has(lgUrl);
    const inc = otherLayer();
    clearLayer(inc);
    inc.stillId = still.id;
    inc.base.alt = still.alt;
    buildSlides(inc, still);
    inc.base.src = hasLg ? lgUrl : stillUrl(still, 'md');
    await inc.base.decode().catch(() => {});
    // A newer click or a close took over while this decoded
    if (token !== navToken || !hasLanded) return;
    markOffline(inc);

    inc.natural = { w: inc.base.naturalWidth || 3, h: inc.base.naturalHeight || 4 };
    layoutFinal(inc);
    setBox(inc, inc.F.l, inc.F.t, inc.F.w, inc.F.h);
    // Paged to, a scroll still arrives with its frame already open
    if (inc.slides > 1) inc.peek = 1;
    applyFrame(inc);
    inc.el.style.visibility = '';
    if (!hasLg) sharpen(inc, still);

    // The opening tile shows again behind the scrim; close finds a tile afresh
    if (tileImg) tileImg.style.visibility = '';

    const out = cur;
    const fromF = frameOf(out);
    const toF = frameOf(inc);

    slideTween = nav.slide({
      out: out.el,
      inc: inc.el,
      dir,
      // The marks re-frame from one photo's corners to the other's
      onProgress: (p) => placeMarks(
        lerp(fromF.l, toF.l, p),
        lerp(fromF.t, toF.t, p),
        lerp(fromF.r, toF.r, p),
        lerp(fromF.b, toF.b, p),
      ),
      onComplete: () => {
        clearLayer(out);
        cur = inc;
        slideTween = null;
        placeMarks(toF.l, toF.t, toF.r, toF.b);
        revealSharp(cur);
        sharpenSlides(cur);
        showSlideNav();
        preloadNeighbours();
      },
    });
  }

  // The visible tile of the current still nearest the screen centre: the
  // opening tile if the still hasn't changed, else any copy in the caller's view
  function findTile() {
    const id = ids[idx];
    if (tileEl && tileEl.dataset.stillId === id && document.contains(tileEl)) return tileEl;
    if (!scope) return null;
    return nearestVisible(scope.querySelectorAll(`[data-still-id="${CSS.escape(id)}"]`));
  }

  function finishClose() {
    if (tileImg) tileImg.style.visibility = '';
    root.classList.remove('is-open');
    stage.style.clipPath = '';
    shade.style.opacity = '';
    layers.forEach(clearLayer);
    gsap.killTweensOf(slideNav);
    slideNavShown = false;
    slideNav.classList.remove('is-shown');
    nav.setBlur(0);
    tileEl = null;
    tileImg = null;
    const landed = onLanded;
    onLanded = null;
    landed?.();
  }

  function close() {
    if (!tileEl) return;
    resetCursorHover();
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false, id: 'still' } }));
    dialog.close();
    backStep.close();

    // Land any slide and drop any pending one, so close starts from a still photo
    navToken++;
    if (slideTween) slideTween.progress(1);
    hasLanded = false;
    drag = null;
    clearTimeout(wheelSettle);
    hideSlideNav();

    gsap.killTweensOf([flight, scrim, marks, ...controls, cur]);
    gsap.to(controls, { opacity: 0, duration: 0.15, ease: 'power1.in' });

    if (reduceMotion.matches) {
      gsap.to([scrim, stage, marks], { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: finishClose });
      return;
    }

    // Paged to a still with no tile on screen: nothing to fly back to, so it
    // sinks away as the scrim lifts
    const target = findTile();
    if (!target) {
      if (tileImg) tileImg.style.visibility = '';
      tileImg = null;
      gsap.to(cur.el, { opacity: 0, scale: 0.96, duration: 0.45, ease: 'power2.in', onComplete: finishClose });
      gsap.to(scrim, { opacity: 0, duration: 0.5, ease: 'power2.in', delay: 0.1 });
      gsap.to(marks, { opacity: 0, duration: 0.2, ease: 'power1.in' });
      return;
    }

    if (target !== tileEl) {
      if (tileImg) tileImg.style.visibility = '';
      tileEl = target;
      tileImg = target.querySelector('img');
      tileRadius = radiusOf(tileImg);
    }
    tileImg.style.visibility = 'hidden';

    const flyBack = () => {
      // Back to wherever the tile is now, from wherever the flight is now
      measureTile();
      render();
      // Quicker exit than entrance; the scrim lifts as the photo reaches the tile
      gsap.to(flight, { p: 0, duration: 0.7, ease: 'power3.inOut', onUpdate: render, onComplete: finishClose });
      gsap.to(scrim, { opacity: 0, duration: 0.5, ease: 'power2.in', delay: 0.2 });
      gsap.to(marks, { opacity: 0, duration: 0.2, ease: 'power1.in', delay: 0.45 });
    };

    // The tile shows slide 1 alone: the frame closes in and the track runs
    // back to slide 1 together, then the photo flies home
    if (cur.peek || cur.pan) {
      gsap.to(cur, {
        peek: 0, pan: 0, duration: 0.45, ease: 'power3.inOut', onUpdate: render, onComplete: flyBack,
      });
    } else {
      flyBack();
    }
  }

  // The photo takes the pointer (see CSS) and does nothing with it; only the
  // scrim around it, and the X, close
  scrim.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  nav.prev.addEventListener('click', () => go(-1));
  nav.next.addEventListener('click', () => go(1));
  slidePrev.addEventListener('click', () => stepSlide(-1));
  slideNext.addEventListener('click', () => stepSlide(1));
  layers.forEach(({ el }) => {
    el.addEventListener('pointerdown', onDragStart);
    el.addEventListener('pointermove', onDragMove);
    el.addEventListener('pointerup', onDragEnd);
    el.addEventListener('pointercancel', onDragEnd);
    el.addEventListener('wheel', onWheel, { passive: false });
  });
  // A swipe pages between stills like the outer arrows, except on a scroll
  // post's photo, where the same gesture pans its slides (the drag above)
  onSwipe(root, (dir) => go(dir), {
    ignore: (e) => cur.slides > 1 && cur.el.contains(e.target),
  });
  // Down closes, on a scroll post too: its slides only pan sideways
  onSwipeDown(root, () => { if (hasLanded) close(); });
  window.addEventListener('keydown', (e) => {
    if (!tileEl) return;
    // Marked handled so All Stills underneath stays open
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  });
  window.addEventListener('resize', () => {
    if (!tileEl || !cur.F) return;
    if (slideTween) slideTween.progress(1);
    layoutFinal(cur);
    if (tileImg) measureTile();
    if (start) render();
  });

  return { open, close };
}

// Built on first use: nothing in the DOM until a still is opened.
// `ids`: the still ids the arrows page through, in order. `scope`: where to
// look for a tile to land on when closing after paging. `onClosed` runs once
// the photo is back on its tile (see open()).
export function openStill(el, options) {
  if (!viewer) {
    viewer = createStillViewer();
    // Scroll rail closes whichever viewer detailStateChange named (GEMINI.md contract)
    window.closeStillViewer = viewer.close;
  }
  viewer.open(el, options);
}
