import gsap from 'gsap';

export function initNav(lenis) {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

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
  const update = () => {
    const next = lenis.scroll >= endY;
    if (next === atEnd) return;
    atEnd = next;
    // Drops in slow and settles as the paper lands; leaves quicker, making way
    // for the directory coming back. The end look stays on until it has gone,
    // so the logo never flashes back in on the way out.
    if (next) nav.classList.add('is-at-end');
    gsap.to(nav, next
      ? { '--nav-end-show': 1, duration: 0.9, ease: 'expo.out', delay: 0.2, overwrite: true }
      : { '--nav-end-show': 0, duration: 0.3, ease: 'power2.in', overwrite: true,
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
