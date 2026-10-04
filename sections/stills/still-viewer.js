import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';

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
// as the incoming one slides in from the other, like a filmstrip being pulled,
// with a horizontal motion blur driven by their speed. Closing flies back to
// the current still's tile if one is on screen, and fades out if not.

const byId = new Map(stills.map(still => [still.id, still]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const MARK = 12;       // crop-mark arm length (px)
const MARK_GAP = 6;    // marks sit this far outside the photo's corners
// Blur px per px/frame of slide speed, and its ceiling. At the slide's peak
// (~150px a frame on a 1440px screen) this reaches the cap: a whip, not a smear.
const BLUR_PER_SPEED = 0.12;
const BLUR_MAX = 18;

let viewer = null;

function margins() {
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
const pad = (n) => String(n).padStart(2, '0');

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

const ARROW = (d) => `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <path d="${d}" />
  </svg>`;

function createStillViewer() {
  const root = document.createElement('div');
  root.className = 'still-viewer';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Still');
  const layerMarkup = `
      <div class="still-viewer-photo">
        <img class="still-viewer-img is-base" alt="" draggable="false" />
        <img class="still-viewer-img is-sharp" alt="" draggable="false" aria-hidden="true" />
      </div>`;
  root.innerHTML = `
    <svg class="still-viewer-defs" aria-hidden="true">
      <filter id="still-viewer-motion-blur" x="-10%" y="0" width="120%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="0 0" />
      </filter>
    </svg>
    <div class="still-viewer-scrim" data-cursor="CLOSE"></div>
    <div class="still-viewer-stage">
      ${layerMarkup}
      ${layerMarkup}
      <div class="still-viewer-shade" aria-hidden="true"></div>
    </div>
    <span class="still-viewer-mark is-tl" aria-hidden="true"></span>
    <span class="still-viewer-mark is-tr" aria-hidden="true"></span>
    <span class="still-viewer-mark is-bl" aria-hidden="true"></span>
    <span class="still-viewer-mark is-br" aria-hidden="true"></span>
    <button class="still-viewer-arrow is-prev" data-cursor-icon="left" aria-label="Previous still">${ARROW('M15,4 L7,12 L15,20')}</button>
    <button class="still-viewer-arrow is-next" data-cursor-icon="right" aria-label="Next still">${ARROW('M9,4 L17,12 L9,20')}</button>
    <p class="still-viewer-counter" aria-live="polite">
      <span class="still-viewer-count-mask"><span class="still-viewer-count">01</span></span>
      <span class="still-viewer-count-sep">/</span>
      <span class="still-viewer-total">01</span>
    </p>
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
  const blurFe = root.querySelector('#still-viewer-motion-blur feGaussianBlur');
  const prevBtn = root.querySelector('.still-viewer-arrow.is-prev');
  const nextBtn = root.querySelector('.still-viewer-arrow.is-next');
  const countMask = root.querySelector('.still-viewer-count-mask');
  const totalEl = root.querySelector('.still-viewer-total');
  // Fade in and out together with the close X
  const controls = [closeBtn, prevBtn, nextBtn, root.querySelector('.still-viewer-counter')];

  // Each layer holds two stacked images: the file it opened with, and the lg
  // file that fades in over it once it has landed and decoded
  const layers = [...root.querySelectorAll('.still-viewer-photo')].map(el => ({
    el,
    base: el.querySelector('.is-base'),
    sharp: el.querySelector('.is-sharp'),
    stillId: null,
    natural: { w: 1, h: 1 },
    F: null,
    sharpReady: false,
  }));
  let cur = layers[0];
  const otherLayer = () => (cur === layers[0] ? layers[1] : layers[0]);

  const markSetters = marks.map(mark => ({ x: gsap.quickSetter(mark, 'x', 'px'), y: gsap.quickSetter(mark, 'y', 'px') }));

  let tileEl = null;
  let tileImg = null;
  let T = null;
  let start = null; // photo box that covers T
  let fromMoodboard = false;
  let returnFocus = null;
  const flight = { p: 0 };
  let flightTween = null;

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

  function layoutFinal(layer) {
    layer.F = fitRect(layer.natural.w, layer.natural.h);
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
    // Landed, the clip would only equal F; dropping it lets a slide travel past F
    stage.style.clipPath = p >= 1 ? ''
      : `inset(${t}px ${window.innerWidth - r}px ${window.innerHeight - b}px ${l}px round ${radius}px)`;
    placeMarks(l, t, r, b);
  }

  // Tiles hold small files. The lg file loads during the flight but only
  // shows once the photo has landed and it has decoded, fading in over the
  // small one: swapping it mid-flight read as a sudden change of image.
  let hasLanded = false;

  function revealSharp(layer) {
    if (!hasLanded || slideTween || layer !== cur || !layer.sharpReady || !tileEl) return;
    gsap.to(layer.sharp, { opacity: 1, duration: 0.4, ease: 'power1.inOut' });
  }

  function sharpen(layer, still) {
    const url = stillUrl(still, 'lg');
    preload(url).then(async (ok) => {
      if (!ok || layer.stillId !== still.id) return;
      layer.sharp.src = url;
      await layer.sharp.decode().catch(() => {});
      if (layer.stillId !== still.id) return;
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
    layer.stillId = null;
    layer.sharpReady = false;
  }

  function preloadNeighbours() {
    if (ids.length < 2) return;
    [idx - 1, idx + 1].forEach(i => {
      const still = byId.get(ids[(i + ids.length) % ids.length]);
      if (still) preload(stillUrl(still, 'lg'));
    });
  }

  // The current number rolls through a mask in the direction of travel; the
  // total holds still. dir 0 = set without rolling.
  function setCount(dir) {
    // The newest number; any older one is still rolling out from a quick click
    const old = countMask.lastElementChild;
    const text = pad(idx + 1);
    [...countMask.children].forEach(el => { if (el !== old) el.remove(); });
    if (!dir || reduceMotion.matches) {
      gsap.killTweensOf(old);
      old.textContent = text;
      gsap.set(old, { clearProps: 'transform' });
      return;
    }
    const next = old.cloneNode();
    next.textContent = text;
    countMask.appendChild(next);
    gsap.killTweensOf(old);
    // One shared duration and ease, no delay: the two numbers stay exactly one
    // line apart the whole roll, so they never overlap in the mask
    const roll = { duration: 0.5, ease: 'power3.inOut' };
    gsap.to(old, { yPercent: -100 * dir, ...roll, onComplete: () => old.remove() });
    gsap.fromTo(next, { yPercent: 100 * dir }, { yPercent: 0, ...roll });
  }

  let isPending = false;
  // Tiles round their image by --radius-sm; the flight eases it to sharp corners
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
    isPending = false;

    tileEl = el;
    tileImg = source;
    tileRadius = radiusOf(source);
    fromMoodboard = !!el.closest('.stills-moodboard-container');

    ids = sequence.includes(still.id) ? sequence : [still.id];
    idx = ids.indexOf(still.id);
    scope = tileScope;
    root.classList.toggle('is-single', ids.length < 2);
    totalEl.textContent = pad(ids.length);
    setCount(0);

    cur.stillId = still.id;
    cur.base.alt = source.alt;
    cur.natural = { w: source.naturalWidth || 3, h: source.naturalHeight || 4 };
    cur.el.style.visibility = '';
    hasLanded = false;
    cur.sharpReady = false;
    gsap.killTweensOf(cur.sharp);
    gsap.set(cur.sharp, { opacity: 0 });
    sharpen(cur, still);

    layoutFinal(cur);
    measureTile();
    returnFocus = document.activeElement;

    root.classList.add('is-open');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true, id: 'still' } }));

    gsap.killTweensOf([flight, scrim, marks, ...controls]);

    const land = () => { hasLanded = true; revealSharp(cur); preloadNeighbours(); };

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
      flightTween = gsap.to(flight, { p: 1, duration: 0.95, ease: 'expo.inOut', onUpdate: render, onComplete: land });
      gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      // Marks appear once they've left the tile's edge, controls as the photo lands
      gsap.fromTo(marks, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out', delay: 0.15 });
      gsap.fromTo(controls, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', delay: 0.6, stagger: 0.05 });
    }
    closeBtn.focus({ preventScroll: true });
  }

  let renderedBlur = 0;
  function setBlur(amount) {
    // Each write re-filters both layers, so write only on a visible change
    const rounded = Math.round(amount * 2) / 2;
    if (rounded === renderedBlur) return;
    renderedBlur = rounded;
    blurFe.setAttribute('stdDeviation', `${rounded} 0`);
  }

  async function go(dir) {
    if (!tileEl || !hasLanded || ids.length < 2) return;
    // A click mid-slide lands the running one first, then starts from there
    if (slideTween) slideTween.progress(1);

    idx = (idx + dir + ids.length) % ids.length;
    setCount(dir);
    const still = byId.get(ids[idx]);
    const token = ++navToken;

    // lg if it was decoded ahead, else the md file now (small, quick) and lg after landing
    const lgUrl = stillUrl(still, 'lg');
    const hasLg = decodedUrls.has(lgUrl);
    const inc = otherLayer();
    clearLayer(inc);
    inc.stillId = still.id;
    inc.base.alt = still.alt;
    inc.base.src = hasLg ? lgUrl : stillUrl(still, 'md');
    await inc.base.decode().catch(() => {});
    // A newer click or a close took over while this decoded
    if (token !== navToken || !hasLanded) return;

    inc.natural = { w: inc.base.naturalWidth || 3, h: inc.base.naturalHeight || 4 };
    layoutFinal(inc);
    setBox(inc, inc.F.l, inc.F.t, inc.F.w, inc.F.h);
    inc.el.style.visibility = '';
    if (!hasLg) sharpen(inc, still);

    // The opening tile shows again behind the scrim; close finds a tile afresh
    if (tileImg) tileImg.style.visibility = '';

    const out = cur;
    const fromF = out.F;
    const toF = inc.F;
    const W = window.innerWidth;
    const slide = { p: 0 };
    let lastP = 0;

    const finish = () => {
      clearLayer(out);
      gsap.set(inc.el, { clearProps: 'transform,filter,opacity' });
      setBlur(0);
      cur = inc;
      slideTween = null;
      placeMarks(toF.l, toF.t, toF.l + toF.w, toF.t + toF.h);
      revealSharp(cur);
      preloadNeighbours();
    };

    if (reduceMotion.matches) {
      gsap.set(inc.el, { opacity: 0 });
      slideTween = gsap.timeline({ onComplete: finish })
        .to(out.el, { opacity: 0, duration: 0.3, ease: 'power1.inOut' }, 0)
        .to(inc.el, { opacity: 1, duration: 0.3, ease: 'power1.inOut' }, 0)
        .call(() => placeMarks(toF.l, toF.t, toF.l + toF.w, toF.t + toF.h), null, 0.15);
      return;
    }

    // Next pulls the strip to the right: the new photo enters from the left
    const side = -dir;
    gsap.set(inc.el, { x: side * W });
    out.el.style.filter = inc.el.style.filter = 'url(#still-viewer-motion-blur)';
    // Slow out of the frame, fast across, soft landing: power4 keeps both ends
    // still enough that the blur only lives in the middle of the pull
    slideTween = gsap.to(slide, {
      p: 1,
      duration: 0.8,
      ease: 'power4.inOut',
      onUpdate: () => {
        const p = slide.p;
        gsap.set(out.el, { x: -side * W * p });
        gsap.set(inc.el, { x: side * W * (1 - p) });
        // Per-60fps-frame speed, so the blur reads the same at any refresh rate
        const speed = Math.abs(p - lastP) * W / gsap.ticker.deltaRatio(60);
        lastP = p;
        setBlur(Math.min(speed * BLUR_PER_SPEED, BLUR_MAX));
        // The marks re-frame from one photo's corners to the other's
        placeMarks(
          lerp(fromF.l, toF.l, p),
          lerp(fromF.t, toF.t, p),
          lerp(fromF.l + fromF.w, toF.l + toF.w, p),
          lerp(fromF.t + fromF.h, toF.t + toF.h, p),
        );
      },
      onComplete: finish,
    });
  }

  // The visible tile of the current still nearest the screen centre: the
  // opening tile if the still hasn't changed, else any copy in the caller's view
  function findTile() {
    const id = ids[idx];
    if (tileEl && tileEl.dataset.stillId === id && document.contains(tileEl)) return tileEl;
    if (!scope) return null;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    let best = null;
    let bestDist = Infinity;
    for (const el of scope.querySelectorAll(`[data-still-id="${CSS.escape(id)}"]`)) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= 0 || r.left >= window.innerWidth || r.bottom <= 0 || r.top >= window.innerHeight) continue;
      const dist = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
      if (dist < bestDist) { best = el; bestDist = dist; }
    }
    return best;
  }

  function finishClose() {
    if (tileImg) tileImg.style.visibility = '';
    root.classList.remove('is-open');
    stage.style.clipPath = '';
    shade.style.opacity = '';
    layers.forEach(clearLayer);
    setBlur(0);
    tileEl = null;
    tileImg = null;
    flightTween = null;
    const landed = onLanded;
    onLanded = null;
    landed?.();
  }

  function close() {
    if (!tileEl) return;
    resetCursorHover();
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false, id: 'still' } }));
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });

    // Land any slide and drop any pending one, so close starts from a still photo
    navToken++;
    if (slideTween) slideTween.progress(1);
    hasLanded = false;

    gsap.killTweensOf([flight, scrim, marks, ...controls]);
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

    // Back to wherever the tile is now, from wherever the flight is now
    measureTile();
    render();
    // Quicker exit than entrance; the scrim lifts as the photo reaches the tile
    flightTween = gsap.to(flight, { p: 0, duration: 0.7, ease: 'power3.inOut', onUpdate: render, onComplete: finishClose });
    gsap.to(scrim, { opacity: 0, duration: 0.5, ease: 'power2.in', delay: 0.2 });
    gsap.to(marks, { opacity: 0, duration: 0.2, ease: 'power1.in', delay: 0.45 });
  }

  // The photo takes the pointer (see CSS) and does nothing with it; only the
  // scrim around it, and the X, close
  scrim.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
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
