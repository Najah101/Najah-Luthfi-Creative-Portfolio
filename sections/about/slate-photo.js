import gsap from 'gsap';
import { prefersReducedMotion } from './reduced-motion.js';

// The slate portrait's three hover/click behaviours. Bound on the in-flow slate only,
// after the wipe has copied it, so the copy carries neither the label nor the click.
export function initSlatePhoto(photo) {
  initFlash(photo);
  initEdgeGlow(photo);
  initPhotoTilt(photo);
}

// The edge ring's light follows the pointer, as on the Stills row: the spot's centre
// is written in the photo's own pixels, so the ring lights nearest the cursor. Only
// while the pointer is over it; the ring is invisible otherwise (about.css).
function initEdgeGlow(photo) {
  if (!photo) return;
  // Measured on the figure: the photo tilts under the pointer (initPhotoTilt), and its
  // own rect would be the slanted outline; the figure's top-left is the photo's, untilted
  const figure = photo.closest('.slate-logo-col') || photo;
  photo.addEventListener('pointermove', (e) => {
    const rect = figure.getBoundingClientRect();
    photo.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    photo.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  });
}

// The photo leans under the pointer like a print pressed in the hand: the part under
// the cursor goes back. Portrait and liquid logo tilt as one plane (the tilt is on
// .slate-photo, which holds both), since moving the logo on its own would pull its
// trails off the photo's corners. The pointer is read on the figure, which never
// tilts: a tilting hover target pulls its edge away from a cursor near the border,
// drops the hover, snaps flat and catches it again, so the edge would flicker.
// Mouse only; off under reduced motion.
const TILT_MAX_Y = 4;          // deg, side to side
const TILT_MAX_X = 3;          // deg, up and down: less, since the photo is wider than tall
const TILT_PERSPECTIVE = 1400; // px: far enough that it reads as a lean, not a card flip
const TILT_FOLLOW = 0.8;       // s, power3.out: trails the pointer with a print's weight
const TILT_RELEASE = 1.2;      // s, expo.out: settles flat slowly, without a spring

function initPhotoTilt(photo) {
  const figure = photo?.closest('.slate-logo-col');
  if (!figure || prefersReducedMotion()) return;
  let toX, toY, release;
  const follow = () => {
    toX = gsap.quickTo(photo, 'rotationX', { duration: TILT_FOLLOW, ease: 'power3.out' });
    toY = gsap.quickTo(photo, 'rotationY', { duration: TILT_FOLLOW, ease: 'power3.out' });
  };
  gsap.set(photo, { transformPerspective: TILT_PERSPECTIVE });
  follow();

  figure.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    // Back before it settled: the follow takes over from wherever the release got to
    if (release) {
      release.kill();
      release = null;
      follow();
    }
    const rect = figure.getBoundingClientRect();
    // -0.5 … 0.5 across the photo; the caption under it is clamped to the bottom edge
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = Math.min((e.clientY - rect.top) / photo.offsetHeight, 1) - 0.5;
    // Pressing away: positive rotationY sends the right side back, positive
    // rotationX the top
    toY(nx * 2 * TILT_MAX_Y);
    toX(-ny * 2 * TILT_MAX_X);
  });

  figure.addEventListener('pointerleave', () => {
    // overwrite kills the follow tweens, so the next hover builds fresh ones
    release = gsap.to(photo, { rotationX: 0, rotationY: 0, duration: TILT_RELEASE, ease: 'expo.out', overwrite: true });
  });
}

// Click the portrait and the flash fires. A real flash is near-instant on and decays
// fast with a long tail, so it snaps to full in two frames and fades out on expo.out.
// The frame burns out to Alabaster while its glow spills onto the black around it,
// the way a flash lights the room as well as the subject. Clicks during a firing are
// ignored, so it can't flash more than about once a second (WCAG 2.3.1 allows three).
// Off under reduced motion: no label, no flash.
function initFlash(photo) {
  const flash = photo?.querySelector('.slate-flash');
  if (!flash || prefersReducedMotion()) return;
  photo.setAttribute('data-cursor', 'CLICK');
  let firing = null;
  photo.addEventListener('click', () => {
    if (firing?.isActive()) return;
    firing = gsap.timeline()
      .fromTo(flash, { opacity: 0 }, { opacity: 1, duration: 0.03, ease: 'none' })
      .to(flash, { opacity: 0, duration: 0.9, ease: 'expo.out' }, '+=0.04');
  });
}
