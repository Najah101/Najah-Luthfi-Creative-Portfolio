import gsap from 'gsap';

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

// The player and the comp are a third of the site's JS but only move on hover,
// so they load after the page: once it is idle, or at the first hover or focus
// if that comes sooner. Until then .nav-mark-art holds the comp's first frame
// as a static SVG drawn by this same player (npm run media:nav-mark writes it
// into index.html), so the swap is invisible.
function loadMarkPlayer() {
  return Promise.all([
    // The light SVG player: no expressions, which the comp doesn't use, at
    // about half the full build's weight
    import('lottie-web/build/player/lottie_light'),
    import('../../resources/NL Logo Hover Animation.json'),
  ]).then(([player, comp]) => ({ lottie: player.default, animationData: comp.default }));
}

const whenIdle = (fn) => ('requestIdleCallback' in window
  ? requestIdleCallback(fn, { timeout: 3000 })
  : setTimeout(fn, 1500));

// The logo writes itself out into the name on hover or focus and folds back on
// leave. Both ways run from the frame it is on, so a quick pass over it turns
// back mid-word instead of jumping. Reduced motion shows either end at once.
function initMark(mark) {
  const art = mark?.querySelector('.nav-mark-art');
  if (!art) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let anim = null;
  let loading = null;
  let open = false;

  const play = () => {
    if (reduced.matches) {
      anim.goToAndStop(open ? anim.totalFrames - 1 : 0, true);
      return;
    }
    anim.setDirection(open ? 1 : -1);
    anim.play();
  };

  const load = () => loading ??= loadMarkPlayer().then(({ lottie, animationData }) => {
    // Swapped in one task, so no frame shows neither drawing
    art.replaceChildren();
    anim = lottie.loadAnimation({
      container: art,
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData,
      // Pinned left, so the logo sits where it always does whatever the box size
      rendererSettings: { preserveAspectRatio: 'xMinYMid meet' },
    });
    // A hover that arrived while it loaded plays now
    if (open) play();
  });

  const setOpen = (next) => {
    open = next;
    mark.classList.toggle('is-open', open);
    if (anim) play();
    else load();
  };

  if (document.readyState === 'complete') whenIdle(load);
  else window.addEventListener('load', () => whenIdle(load), { once: true });

  mark.addEventListener('pointerenter', () => setOpen(true));
  mark.addEventListener('pointerleave', () => {
    if (mark !== document.activeElement) setOpen(false);
  });
  mark.addEventListener('focus', () => setOpen(true));
  mark.addEventListener('blur', () => {
    if (!mark.matches(':hover')) setOpen(false);
  });
}
