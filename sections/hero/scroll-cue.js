// "There's more below": once the visitor has stopped for a moment, a red line draws
// out along the bottom of the screen and SCROLL rises over its centre. The first
// movement sends both away, and they return at the next pause. The look and the
// motion are in scroll-cue.css, switched by .is-on. Near the line the cursor melts
// into it (scroll-cue-blob.js).

import { initCueBlob } from './scroll-cue-blob.js';

const REST_MS = 2000; // stillness before it shows: long enough not to nag mid-read
const MOVED_PX = 0.5; // Lenis also reports sub-pixel settling, which isn't scrolling

// `revealed` resolves once the hero can be seen, so the wait starts from there and
// the line never draws behind the intro.
export function initScrollCue(cue, lenis, revealed) {
  const blob = initCueBlob(cue);
  let isRevealed = false;
  let restTimer = null;
  let lastY = lenis.scroll;
  const layersOpen = new Set(); // View Alls and viewers, by id

  function show(isOn) {
    cue.classList.toggle('is-on', isOn);
    blob.setLineOut(isOn);
  }

  function waitForRest() {
    clearTimeout(restTimer);
    show(false);
    if (!isRevealed || layersOpen.size) return;
    restTimer = setTimeout(() => show(true), REST_MS);
  }

  lenis.on('scroll', () => {
    if (Math.abs(lenis.scroll - lastY) < MOVED_PX) return;
    lastY = lenis.scroll;
    waitForRest();
  });

  // The rail opens both View Alls from here; the page under them can't scroll
  const trackLayer = ({ detail: { isOpen, id } }) => {
    if (isOpen) layersOpen.add(id);
    else layersOpen.delete(id);
    waitForRest();
  };
  window.addEventListener('viewAllStateChange', trackLayer);
  window.addEventListener('detailStateChange', trackLayer);

  revealed.then(() => {
    isRevealed = true;
    waitForRest();
  });
}
