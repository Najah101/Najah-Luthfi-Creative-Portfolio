import { isMobileLayout } from './layout-mode.js';

// --------------------------------------------------------------------------
// Back button (mobile layout): Back closes the top overlay, one layer at a
// time, instead of leaving the site (GEMINI.md, cross-section interface)
// --------------------------------------------------------------------------
// Each overlay registers once with its own close function and reports when it
// opens and closes:
//
//   const backStep = createBackStep(close);
//   backStep.open();   // in its open
//   backStep.close();  // in its close, however it was closed
//
// `stack` is what's open, topmost last. The browser's history is kept exactly
// as many entries deep, each marked with its depth in history.state. The two
// are matched once per tick, by count: the Directory opening All Works and
// folding away in the same tap swaps one layer for another and leaves the
// history alone. Desktop registers nothing, so its history is untouched.

const active = isMobileLayout();
const stack = [];       // the close function of each open overlay, topmost last
let isRewinding = false; // our own history.go is on its way; its popstate isn't a press
let isQueued = false;

const depth = () => history.state?.overlayDepth ?? 0;

// Going back a step makes the browser restore the scroll position that step was
// left at, which would cut short a jump the Directory has just started. So a
// step is set to 'manual' before another goes on top of it, and handed back to
// 'auto' (which a reload relies on) once we've landed on it again. The wait
// outlasts the browser's own restore, which comes after popstate.
const RESTORE_WAIT = 150; // ms
let restoreTimer = 0;
function allowRestoreSoon() {
  clearTimeout(restoreTimer);
  restoreTimer = setTimeout(() => { history.scrollRestoration = 'auto'; }, RESTORE_WAIT);
}

function match() {
  isQueued = false;
  if (isRewinding) return; // popstate matches again when it lands
  const extra = depth() - stack.length;
  if (extra > 0) {
    isRewinding = true;
    history.go(-extra);
    return;
  }
  for (let d = depth() + 1; d <= stack.length; d++) {
    clearTimeout(restoreTimer);
    history.scrollRestoration = 'manual';
    history.pushState({ ...history.state, overlayDepth: d }, '');
    history.scrollRestoration = 'auto';
  }
}

function queueMatch() {
  if (isQueued) return;
  isQueued = true;
  queueMicrotask(match);
}

if (active) {
  window.addEventListener('popstate', () => {
    allowRestoreSoon();
    if (isRewinding) {
      isRewinding = false;
    } else {
      // Back was pressed: close down to the step it landed on. Taken off the
      // stack first, so the overlay's own backStep.close() finds nothing to undo.
      while (stack.length > depth()) stack.pop()();
    }
    // Also undoes Forward, which lands on a step whose overlay is gone
    queueMatch();
  });

  // Reloaded with an overlay open (a phone drops background tabs): the page
  // comes back with nothing open but still a step deep. Step back out, once the
  // browser has put the scroll position back.
  window.addEventListener('load', () => setTimeout(queueMatch, RESTORE_WAIT), { once: true });
}

export function createBackStep(close) {
  // A function of its own, so two overlays sharing a closer stay two layers
  const layer = () => close();
  return {
    open() {
      if (!active || stack.includes(layer)) return;
      stack.push(layer);
      queueMatch();
    },
    close() {
      const at = stack.indexOf(layer);
      if (at === -1) return;
      stack.splice(at, 1);
      queueMatch();
    },
  };
}
