import { isMobileLayout } from './layout-mode.js';

// Mobile: while a viewer (the video detail or the stills viewer) is open, the
// page behind it holds still. On a touch screen a swipe over a fixed overlay
// that has nothing to scroll falls through to the page, and the story would
// scroll on underneath, pins and all. Desktop needs none of it: the wheel over
// a viewer moves nothing anyone can see.
//   in: detailStateChange { isOpen, id }  (GEMINI.md contract)
// The View Alls stop Lenis themselves, which already holds the page.
export function initScrollLock() {
  if (!isMobileLayout()) return;
  const open = new Set();
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.isOpen) open.add(e.detail.id);
    else open.delete(e.detail.id);
    document.documentElement.classList.toggle('is-scroll-locked', open.size > 0);
  });
}
