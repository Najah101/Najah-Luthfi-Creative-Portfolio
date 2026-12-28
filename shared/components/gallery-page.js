// Gallery page (mobile layout): the shell All Works and All Stills share on phones and
// tablets. A full-screen page with a header that stays put and a list the phone scrolls
// itself; it wipes up over the site and back down. Each section fills the list and owns
// its filters; desktop has the draggable walls instead (wrapping-canvas.js).
//
//   const page = createGalleryPage(root, { id, label, lenis, opener, header, scroller, reveals });
//   page.open()  page.close()  page.settle()  page.swap(rebuild)
//
// `header`: the parts in order, title, pills, then any controls; the close X is added
//           last. `reveals()`: the elements that wipe in, in reading order.
// Dispatches viewAllStateChange and answers open-view-all for its `id` (GEMINI.md contract).
import gsap from 'gsap';
import { createDialogFocus } from './dialog-focus.js';
import { createBackStep } from '../layout/back-button.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function createGalleryPage(root, { id, label, lenis, opener, header, scroller, reveals }) {
  const closeBtn = root.querySelector('.close-x');
  closeBtn.className = 'close-x gallery-close';
  const bar = document.createElement('div');
  bar.className = 'gallery-header';
  bar.append(...header, closeBtn);
  scroller.classList.add('gallery-scroller');
  root.classList.add('gallery-page');
  root.replaceChildren(bar, scroller);
  // Percent, not the pixels GSAP would read from the CSS: a turned phone keeps it parked
  gsap.set(root, { y: 0, yPercent: 100 });

  let isOpen = false;
  let reveal = null;

  const dialog = createDialogFocus(root, { label, initial: () => closeBtn });
  const backStep = createBackStep(close);

  // Tiles have to be whole before one flies into a viewer
  function settle() {
    reveal?.progress(1).kill();
    reveal = null;
  }

  // Only what the screen shows wipes in; the rest is simply there to scroll to.
  // Up from each tile's foot, the way the page itself arrives. Measured against the
  // scroller, which may still be on its way up.
  function wipeIn(delay) {
    settle();
    const box = scroller.getBoundingClientRect();
    const shown = reveals().filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > box.top && r.top < box.bottom;
    });
    if (!shown.length) return;
    // Clipped to nothing, a lazy image may wait until it's uncovered to start loading
    shown.forEach((el) => el.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }));
    reveal = reduceMotion.matches
      ? gsap.fromTo(shown, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out', delay: delay / 2, clearProps: 'opacity' })
      : gsap.fromTo(shown, { clipPath: 'inset(100% 0% 0% 0%)', y: 48 }, {
        clipPath: 'inset(0% 0% 0% 0%)',
        y: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: { amount: Math.min(0.4, shown.length * 0.05) },
        delay,
        clearProps: 'clipPath,transform',
      });
  }

  // A new filter or sort: the old set blinks out, the new one wipes in from its top.
  // Runs `rebuild` at once, so a second tap mid-change starts from the finished list.
  function swap(rebuild) {
    settle();
    rebuild();
    scroller.scrollTop = 0;
    wipeIn(0);
  }

  function open(e) {
    e?.preventDefault();
    if (isOpen) return;
    isOpen = true;
    root.classList.add('is-open');
    dialog.open();
    backStep.open();
    lenis?.stop();
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true, id } }));

    // Reopened mid-close, it turns round from where it is, list and all
    const isFresh = gsap.getProperty(root, 'yPercent') === 100;
    if (isFresh) scroller.scrollTop = 0;
    gsap.killTweensOf(root);
    if (reduceMotion.matches) {
      gsap.set(root, { yPercent: 0 });
      gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      return;
    }
    // In-out: a whole screen travelling, with a slow start and a hard settle
    gsap.to(root, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.inOut' });
    if (isFresh) wipeIn(0.45);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    dialog.close();
    backStep.close();
    lenis?.start();
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false, id } }));

    settle();
    gsap.killTweensOf(root);
    // Not painted while closed; parked for the next open
    const park = () => {
      root.classList.remove('is-open');
      gsap.set(root, { yPercent: 100, opacity: 1 });
    };
    if (reduceMotion.matches) {
      gsap.to(root, { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: park });
      return;
    }
    gsap.to(root, { yPercent: 100, duration: 0.9, ease: 'expo.inOut', onComplete: park });
  }

  // Escape closes the top layer only: a viewer over the list takes the press first,
  // whichever listener runs first (its state can't be read off the event alone)
  let viewerOpen = false;
  window.addEventListener('detailStateChange', (e) => { viewerOpen = e.detail.isOpen; });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || !isOpen || viewerOpen) return;
    e.preventDefault();
    close();
  });

  opener.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  window.addEventListener('open-view-all', (e) => { if (e.detail.id === id) open(); });

  return { open, close, settle, swap };
}
