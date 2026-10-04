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
//   The moodboard darkens its edges with a vignette over the tiles; the viewer
//   sits above it, so it carries its own copy over the photo, fading with p.

const byId = new Map(stills.map(still => [still.id, still]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const MARK = 12;       // crop-mark arm length (px)
const MARK_GAP = 6;    // marks sit this far outside the photo's corners

let viewer = null;

function margins() {
  // Sides breathe at 4vw; top and bottom clear the close X (18px inset + 32px hit area)
  return { x: Math.max(window.innerWidth * 0.04, 48), y: Math.max(window.innerHeight * 0.08, 72) };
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

function createStillViewer() {
  const root = document.createElement('div');
  root.className = 'still-viewer';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Still');
  root.innerHTML = `
    <div class="still-viewer-scrim"></div>
    <div class="still-viewer-stage" data-cursor="CLOSE">
      <div class="still-viewer-photo">
        <img class="still-viewer-img is-base" alt="" draggable="false" />
        <img class="still-viewer-img is-sharp" alt="" draggable="false" aria-hidden="true" />
      </div>
      <div class="still-viewer-vignette" aria-hidden="true"></div>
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
  // The flight moves one layer holding two stacked images: the tile's own
  // (already decoded) file, and the lg file that fades in over it after landing
  const photo = root.querySelector('.still-viewer-photo');
  const img = root.querySelector('.still-viewer-img.is-base');
  const sharpImg = root.querySelector('.still-viewer-img.is-sharp');
  const closeBtn = root.querySelector('.still-viewer-close');
  const marks = [...root.querySelectorAll('.still-viewer-mark')];
  const vignette = root.querySelector('.still-viewer-vignette');

  const markSetters = marks.map(mark => ({ x: gsap.quickSetter(mark, 'x', 'px'), y: gsap.quickSetter(mark, 'y', 'px') }));

  let tileEl = null;
  let tileImg = null;
  let natural = { w: 1, h: 1 };
  let F = null;
  let T = null;
  let start = null; // photo box that covers T
  let fromMoodboard = false;
  let returnFocus = null;
  const flight = { p: 0 };
  let flightTween = null;

  function layoutFinal() {
    F = fitRect(natural.w, natural.h);
  }

  function measureTile() {
    T = rectOf(tileImg);
    // object-fit: cover, centred: F's ratio scaled until it fills T both ways
    const scale = Math.max(T.w / F.w, T.h / F.h);
    const w = F.w * scale;
    const h = F.h * scale;
    start = { l: T.l + (T.w - w) / 2, t: T.t + (T.h - h) / 2, w, h };
  }

  // One progress value drives the photo, the clip, the vignette and the marks together
  function render() {
    const p = flight.p;
    photo.style.left = `${lerp(start.l, F.l, p)}px`;
    photo.style.top = `${lerp(start.t, F.t, p)}px`;
    photo.style.width = `${lerp(start.w, F.w, p)}px`;
    photo.style.height = `${lerp(start.h, F.h, p)}px`;
    if (fromMoodboard) vignette.style.opacity = 1 - p;

    const l = lerp(T.l, F.l, p);
    const t = lerp(T.t, F.t, p);
    const r = lerp(T.l + T.w, F.l + F.w, p);
    const b = lerp(T.t + T.h, F.t + F.h, p);
    const radius = lerp(tileRadius, 0, p);
    stage.style.clipPath =
      `inset(${t}px ${window.innerWidth - r}px ${window.innerHeight - b}px ${l}px round ${radius}px)`;

    const corners = [
      [l - MARK_GAP, t - MARK_GAP],
      [r + MARK_GAP - MARK, t - MARK_GAP],
      [l - MARK_GAP, b + MARK_GAP - MARK],
      [r + MARK_GAP - MARK, b + MARK_GAP - MARK],
    ];
    corners.forEach(([x, y], i) => { markSetters[i].x(x); markSetters[i].y(y); });
  }

  // Tiles hold small files. The lg file loads during the flight but only
  // shows once the photo has landed and it has decoded, fading in over the
  // small one: swapping it mid-flight read as a sudden change of image.
  let hasLanded = false;
  let sharpReady = false;

  function revealSharp() {
    if (!hasLanded || !sharpReady || !tileEl) return;
    gsap.to(sharpImg, { opacity: 1, duration: 0.4, ease: 'power1.inOut' });
  }

  function sharpen(still) {
    const large = new Image();
    large.src = stillUrl(still, 'lg');
    large.decode().then(() => {
      if (img.dataset.stillId !== still.id) return;
      sharpImg.src = large.src;
      sharpReady = true;
      revealSharp();
    }, () => {});
  }

  let isPending = false;
  // Tiles round their image by --radius-sm; the flight eases it to sharp corners
  let tileRadius = 0;

  // Called once the close flight has landed back on the tile, or right away if
  // this open is refused, so a caller that holds its tile still is always released
  let onLanded = null;

  async function open(el, onClosed) {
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
    img.src = source.currentSrc || source.src;
    await img.decode().catch(() => {});
    isPending = false;

    tileEl = el;
    tileImg = source;
    // The row rounds the img itself; the moodboard rounds the img's frame
    tileRadius = parseFloat(getComputedStyle(source).borderRadius)
      || parseFloat(getComputedStyle(source.parentElement).borderRadius) || 0;
    natural = { w: source.naturalWidth || 3, h: source.naturalHeight || 4 };
    fromMoodboard = !!el.closest('.stills-moodboard-container');

    img.dataset.stillId = still.id;
    img.alt = source.alt;
    hasLanded = false;
    sharpReady = false;
    gsap.killTweensOf(sharpImg);
    gsap.set(sharpImg, { opacity: 0 });
    sharpen(still);

    layoutFinal();
    measureTile();
    returnFocus = document.activeElement;

    root.classList.add('is-open');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true, id: 'still' } }));

    gsap.killTweensOf([flight, scrim, marks, closeBtn]);

    if (reduceMotion.matches) {
      // No flight: the photo and scrim crossfade in place
      flight.p = 1;
      render();
      hasLanded = true;
      tileImg.style.visibility = 'hidden';
      gsap.fromTo([scrim, stage, marks, closeBtn], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
    } else {
      flight.p = 0;
      render();
      // Same frame as the first render, so the tile's pixels hand over seamlessly
      tileImg.style.visibility = 'hidden';
      gsap.set(stage, { opacity: 1 });
      // Decisive leave, long settle: the photo lands well after the scrim
      flightTween = gsap.to(flight, {
        p: 1, duration: 0.95, ease: 'expo.inOut', onUpdate: render,
        onComplete: () => { hasLanded = true; revealSharp(); },
      });
      gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      // Marks appear once they've left the tile's edge, X after the photo lands
      gsap.fromTo(marks, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out', delay: 0.15 });
      gsap.fromTo(closeBtn, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', delay: 0.6 });
    }
    closeBtn.focus({ preventScroll: true });
  }

  function finishClose() {
    if (tileImg) tileImg.style.visibility = '';
    root.classList.remove('is-open');
    stage.style.clipPath = '';
    vignette.style.opacity = '';
    img.removeAttribute('src');
    sharpImg.removeAttribute('src');
    gsap.set(sharpImg, { opacity: 0 });
    delete img.dataset.stillId;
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

    gsap.killTweensOf([flight, scrim, marks, closeBtn]);
    gsap.to(closeBtn, { opacity: 0, duration: 0.15, ease: 'power1.in' });

    if (reduceMotion.matches) {
      gsap.to([scrim, stage, marks], { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: finishClose });
      return;
    }

    // Back to wherever the tile is now, from wherever the flight is now
    measureTile();
    render();
    // Quicker exit than entrance; the scrim lifts as the photo reaches the tile
    flightTween = gsap.to(flight, { p: 0, duration: 0.7, ease: 'power3.inOut', onUpdate: render, onComplete: finishClose });
    gsap.to(scrim, { opacity: 0, duration: 0.5, ease: 'power2.in', delay: 0.2 });
    gsap.to(marks, { opacity: 0, duration: 0.2, ease: 'power1.in', delay: 0.45 });
  }

  stage.addEventListener('click', close);
  scrim.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tileEl) close();
  });
  window.addEventListener('resize', () => {
    if (!tileEl || !F) return;
    layoutFinal();
    measureTile();
    render();
  });

  return { open, close };
}

// Built on first use: nothing in the DOM until a still is opened.
// `onClosed` runs once the photo is back on its tile (see open())
export function openStill(el, onClosed) {
  if (!viewer) {
    viewer = createStillViewer();
    // Scroll rail closes whichever viewer detailStateChange named (GEMINI.md contract)
    window.closeStillViewer = viewer.close;
  }
  viewer.open(el, onClosed);
}
