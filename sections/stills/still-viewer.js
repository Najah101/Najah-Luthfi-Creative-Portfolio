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
//   The viewer img is laid out once at F and only ever scaled uniformly, so it
//   can't stretch. At p = 0 it is scaled to cover T (exactly what the tile
//   shows) and a clip-path cuts it to T; at p = 1 it is at F, unclipped.
//   Image and clip both interpolate linearly between those, and since T sits
//   inside the covering image at p = 0 and both end on F, the clip stays
//   inside the image the whole way: no empty edge on any ratio.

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
      <img class="still-viewer-img" alt="" draggable="false" />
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
  const img = root.querySelector('.still-viewer-img');
  const closeBtn = root.querySelector('.still-viewer-close');
  const marks = [...root.querySelectorAll('.still-viewer-mark')];

  const setImgX = gsap.quickSetter(img, 'x', 'px');
  const setImgY = gsap.quickSetter(img, 'y', 'px');
  const setImgScale = gsap.quickSetter(img, 'scale');
  const markSetters = marks.map(mark => ({ x: gsap.quickSetter(mark, 'x', 'px'), y: gsap.quickSetter(mark, 'y', 'px') }));

  let tileEl = null;
  let tileImg = null;
  let natural = { w: 1, h: 1 };
  let F = null;
  let T = null;
  let start = null; // image transform that makes it cover T
  let returnFocus = null;
  const flight = { p: 0 };
  let flightTween = null;

  function layoutFinal() {
    F = fitRect(natural.w, natural.h);
    Object.assign(img.style, { left: `${F.l}px`, top: `${F.t}px`, width: `${F.w}px`, height: `${F.h}px` });
  }

  function measureTile() {
    T = rectOf(tileImg);
    const scale = Math.max(T.w / F.w, T.h / F.h);
    start = {
      scale,
      x: (T.l + T.w / 2) - (F.l + F.w / 2),
      y: (T.t + T.h / 2) - (F.t + F.h / 2),
    };
  }

  // One progress value drives the image, the clip and the marks together
  function render() {
    const p = flight.p;
    setImgX(lerp(start.x, 0, p));
    setImgY(lerp(start.y, 0, p));
    setImgScale(lerp(start.scale, 1, p));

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

  // Tiles hold small files; fetch and decode the large one off-DOM, then swap,
  // so the viewer never shows a blank frame while it loads
  function sharpen(still) {
    const large = new Image();
    large.src = stillUrl(still, 'lg');
    large.decode().then(() => {
      if (tileImg && img.dataset.stillId === still.id) img.src = large.src;
    }, () => {});
  }

  let isPending = false;
  // Tiles round their image by --radius-sm; the flight eases it to sharp corners
  let tileRadius = 0;

  async function open(el) {
    if (tileEl || isPending) return;
    const still = byId.get(el.dataset.stillId);
    const source = el.querySelector('img');
    if (!still || !source) return;

    // A lazy row tile may not have loaded yet; its ratio is needed for F.
    // Nothing is open until it has, so a close in the meantime is a no-op.
    if (!source.naturalWidth) {
      isPending = true;
      await source.decode().catch(() => {});
      isPending = false;
    }

    tileEl = el;
    tileImg = source;
    // The row rounds the img itself; the moodboard rounds the img's frame
    tileRadius = parseFloat(getComputedStyle(source).borderRadius)
      || parseFloat(getComputedStyle(source.parentElement).borderRadius) || 0;
    natural = { w: source.naturalWidth || 3, h: source.naturalHeight || 4 };

    img.dataset.stillId = still.id;
    img.src = source.currentSrc || source.src;
    img.alt = source.alt;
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
      tileImg.style.visibility = 'hidden';
      gsap.fromTo([scrim, stage, marks, closeBtn], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
    } else {
      flight.p = 0;
      render();
      // Same frame as the first render, so the tile's pixels hand over seamlessly
      tileImg.style.visibility = 'hidden';
      gsap.set(stage, { opacity: 1 });
      // Decisive leave, long settle: the photo lands well after the scrim
      flightTween = gsap.to(flight, { p: 1, duration: 0.95, ease: 'expo.inOut', onUpdate: render });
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
    img.removeAttribute('src');
    delete img.dataset.stillId;
    tileEl = null;
    tileImg = null;
    flightTween = null;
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

// Built on first use: nothing in the DOM until a still is opened
export function openStill(el) {
  if (!viewer) {
    viewer = createStillViewer();
    // Scroll rail closes whichever viewer detailStateChange named (GEMINI.md contract)
    window.closeStillViewer = viewer.close;
  }
  viewer.open(el);
}
