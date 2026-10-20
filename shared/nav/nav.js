import gsap from 'gsap';
// The light SVG player: no expressions, which the comp doesn't use, at about
// half the full build's weight
import lottie from 'lottie-web/build/player/lottie_light';
import markAnimation from '../../resources/NL Logo Hover Animation.json';

export function initNav(lenis) {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  initMark(nav.querySelector('.nav-mark'));

  // The scroll-away is driven by the hero (via --nav-scroll-hide). nav.js only
  // clears the nav out of the way while either View All, whose headers sit at
  // the top edge, is open.
  window.addEventListener('viewAllStateChange', (e) => {
    nav.classList.toggle('is-view-all-open', e.detail.isOpen);
  });

  // Faded is not gone: at opacity 0 the links still took clicks and Tab stops.
  // Both hide variables (the hero's scroll-away, the end's return below) are
  // written inline, so watching the style attribute catches every change,
  // including the scrub still catching up after the scroll has stopped.
  const inner = nav.querySelector('.nav-inner');
  if (inner) {
    const syncInert = () => {
      const hide = parseFloat(nav.style.getPropertyValue('--nav-scroll-hide')) || 0;
      const show = parseFloat(nav.style.getPropertyValue('--nav-end-show')) || 0;
      inner.inert = hide - show > 0.95;
    };
    new MutationObserver(syncInert).observe(nav, { attributes: true, attributeFilter: ['style'] });
  }

  // The end brings the nav back, dark on its Alabaster and without its logo
  // (the directory leaves there). --nav-end-show cancels the hero's scroll-away
  // in nav.css.
  //   in: scrollMarks { owner: 'about', marks: [end] }
  if (!lenis) return;
  let endY = Infinity;
  let atEnd = false;
  let endTween = null;
  const update = () => {
    const next = lenis.scroll >= endY;
    if (next === atEnd) return;
    atEnd = next;
    // Drops in slow and settles as the paper lands; leaves quicker, making way
    // for the directory coming back. The end look stays on until it has gone,
    // so the ink never flips back to white on the Alabaster as it leaves.
    // Only the previous end tween is killed: overwrite: true would kill every
    // tween on #main-nav, the hero's --nav-scroll-hide scrub included, leaving
    // the nav hidden for good after one visit to the end. ('auto' resolves at
    // first render, so the delayed drop-in could still kill a later leave.)
    if (next) nav.classList.add('is-at-end');
    endTween?.kill();
    endTween = gsap.to(nav, next
      ? { '--nav-end-show': 1, duration: 0.9, ease: 'expo.out', delay: 0.2 }
      : { '--nav-end-show': 0, duration: 0.3, ease: 'power2.in',
          onComplete: () => nav.classList.remove('is-at-end') });
  };
  lenis.on('scroll', update);
  window.addEventListener('scrollMarks', (e) => {
    if (e.detail.owner !== 'about') return;
    const end = e.detail.marks.find((m) => m.id === 'end');
    if (!end) return;
    endY = end.y;
    update();
  });
}

// The logo writes itself out into the name on hover or focus and folds back on
// leave. Both ways run from the frame it is on, so a quick pass over it turns
// back mid-word instead of jumping. Reduced motion shows either end at once.
function initMark(mark) {
  const art = mark?.querySelector('.nav-mark-art');
  if (!art) return;

  const anim = lottie.loadAnimation({
    container: art,
    renderer: 'svg',
    loop: false,
    autoplay: false,
    animationData: markAnimation,
    // Pinned left, so the logo sits where it always does whatever the box size
    rendererSettings: { preserveAspectRatio: 'xMinYMid meet' },
  });
  const lastFrame = anim.totalFrames - 1;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const setOpen = (open) => {
    mark.classList.toggle('is-open', open);
    if (reduced.matches) {
      anim.goToAndStop(open ? lastFrame : 0, true);
      return;
    }
    anim.setDirection(open ? 1 : -1);
    anim.play();
  };

  mark.addEventListener('pointerenter', () => setOpen(true));
  mark.addEventListener('pointerleave', () => {
    if (mark !== document.activeElement) setOpen(false);
  });
  mark.addEventListener('focus', () => setOpen(true));
  mark.addEventListener('blur', () => {
    if (!mark.matches(':hover')) setOpen(false);
  });
}
