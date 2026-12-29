// "There's more below": once the visitor has stopped for a moment, a red line draws
// out along the bottom of the screen and SCROLL rises over its centre, the directory
// lifting out of its way. The first movement or click sends both away, and they return
// at the next pause. The look and the motion are in scroll-cue.css, switched by .is-on. Near
// the line the cursor melts into it (scroll-cue-blob.js), and a click goes on to the
// next stop; on the mobile layout, with no cursor, a tap on the word does.
//   in:   scrollMarks, viewAllStateChange, detailStateChange
//   uses: rail.goToMark(id), directory.setRaised() / isInUse() / box()
//         (the section bar on the mobile layout, which adds seat())

import { isMobileLayout } from '../layout/layout-mode.js';
import { initCueBlob } from './scroll-cue-blob.js';

const REST_MS = 3000; // stillness before it shows: long enough not to nag mid-read
const MOVED_PX = 0.5; // Lenis also reports sub-pixel settling, which isn't scrolling
const AT_STOP = 4;    // px: resting this close to a stop counts as being on it

// Where a click goes next, in page order (scroll mark ids). The form's stop is the start
// of its hold: from its end, a click at the start would travel without moving anything.
// The films and reels are stops only on the mobile layout, where Works is a long list.
const STOPS = ['works', 'works-film-2', 'works-film-3', 'works-film-4', 'works-film-5', 'works-reels', 'stills', 'contact-form-hold', 'about-slate', 'about-scene-1', 'about-scene-2',
  'about-scene-3', 'about-experience', 'about-skills', 'end-stop'];
// How much of the screen Contact may have crossed, from the right, before the cue leaves
// Stills: short of the middle, so SCROLL never sits across the edge
const STILLS_OUT = 1 / 3;
// Stills' background turns from dark to light as the section comes up; this many screens
// before its stop the change is half done (interactive-bg.js), and the word turns dark
const STILLS_LIGHT = 0.6;
// About on the mobile layout scrolls freely, its parts longer or shorter than a screen.
// In screens: stops nearer than ABOUT_NEAR are taken in one go (a tablet shows two scenes
// at once), and one further than ABOUT_FAR is reached a screenful at a time, so a tap
// never skips past what hasn't been read (the skills list)
const ABOUT_NEAR = 0.25;
const ABOUT_FAR = 1.25;
const ABOUT_PAGE = 0.8;
const FIELDS = 'input, textarea';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// `hero` = what initHero() returns: `revealed` resolves once the page can be seen, so
// the line never draws behind the intro, and `goToWorks` is its own glide to Works.
export function initScrollCue(lenis, { rail, directory, hero }) {
  const cue = document.getElementById('scroll-cue');
  if (!cue || !hero) return;

  const marks = new Map();
  const layersOpen = new Set(); // View Alls and viewers, by id
  let isRevealed = false;
  let isOn = false;
  let isRaised = false;
  let restTimer = null;
  let lastY = lenis.scroll;

  const goOn = (e) => {
    const y = lenis.scroll;
    const H = window.innerHeight;
    const ahead = STOPS.filter((id) => marks.get(id) > y + AT_STOP);
    let next = ahead[0];
    if (isMobileLayout() && y >= marks.get('about-slate') - AT_STOP) {
      next = ahead.findLast((id) => marks.get(id) < y + H * ABOUT_NEAR) ?? next;
      if (marks.get(next) > y + H * ABOUT_FAR) {
        lenis.scrollTo(y + H * ABOUT_PAGE, { immediate: prefersReducedMotion() });
        return;
      }
    }
    if (next === 'works') hero.goToWorks(e);
    else if (next) rail.goToMark(next);
  };
  const blob = initCueBlob(cue, { onSelect: goOn, obstacle: () => directory?.box() });
  if (isMobileLayout()) cue.addEventListener('click', goOn); // only its tap area takes the tap (scroll-cue.css)

  // The ground under the cue: 'clouds' (the hero), 'dark' or 'light', or null where it stays away: Contact's
  // runway, on the way to the form, and the end, with nothing below
  function groundAt(y) {
    if (!marks.has('stills') || !marks.has('end')) return y < 1 ? 'clouds' : null;
    if (y < marks.get('sky-clear')) return 'clouds';
    const runway = marks.get('runway');
    if (y < marks.get('stills') - window.innerHeight * STILLS_LIGHT) return 'dark';
    if (y < runway + (marks.get('contact') - runway) * STILLS_OUT) return 'light';
    if (y < marks.get('contact-form-hold') - AT_STOP) return null;
    if (y < marks.get('about-wipe')) return 'light';
    return y < marks.get('end') ? 'dark' : null;
  }

  function show(next) {
    if (next === isOn) return;
    isOn = next;
    cue.classList.toggle('is-on', isOn);
    blob.setLineOut(isOn);
  }

  function raiseDirectory(next) {
    if (next === isRaised) return;
    isRaised = next;
    directory?.setRaised(isRaised);
  }

  // `keepRaised`: someone's hand is on the directory, so it stays where it is
  function waitForRest({ keepRaised = false } = {}) {
    clearTimeout(restTimer);
    show(false);
    if (!keepRaised) raiseDirectory(false);
    const ground = groundAt(lenis.scroll);
    if (!isRevealed || !ground || layersOpen.size || document.activeElement?.matches(FIELDS)) return;
    restTimer = setTimeout(() => {
      // The directory mustn't move from under a hand that is using it
      if (directory?.isInUse()) { waitForRest({ keepRaised: true }); return; }
      cue.dataset.ground = ground;
      // On the mobile layout's section bar while that is out, else on the screen's edge
      cue.style.setProperty('--cue-seat', `${directory?.seat?.() ?? 0}px`);
      show(true);
      raiseDirectory(true);
    }, REST_MS);
  }

  lenis.on('scroll', () => {
    if (Math.abs(lenis.scroll - lastY) < MOVED_PX) return;
    lastY = lenis.scroll;
    waitForRest();
  });

  // A click anywhere, as movement does. On click, not press: the directory and the blob
  // would slide out from under the pointer before the click landed. Captured, so a
  // handler that stops the event can't hide it.
  window.addEventListener('click', () => waitForRest({ keepRaised: !!directory?.isInUse() }), true);

  window.addEventListener('scrollMarks', ({ detail }) => {
    detail.marks.forEach(({ id, y }) => marks.set(id, y));
    // A refresh can change what this spot is, but mustn't blink a cue that still holds
    if (!isOn || groundAt(lenis.scroll) !== cue.dataset.ground) waitForRest();
  });

  // The rail opens both View Alls from here; the page under them can't scroll
  const trackLayer = ({ detail: { isOpen, id } }) => {
    if (isOpen) layersOpen.add(id);
    else layersOpen.delete(id);
    waitForRest();
  };
  window.addEventListener('viewAllStateChange', trackLayer);
  window.addEventListener('detailStateChange', trackLayer);

  // Someone typing in the contact form isn't looking for more page
  document.addEventListener('focusin', (e) => { if (e.target.matches(FIELDS)) waitForRest(); });
  // activeElement is still the body between two fields, hence the wait
  document.addEventListener('focusout', (e) => { if (e.target.matches(FIELDS)) setTimeout(waitForRest); });

  hero.revealed.then(() => {
    isRevealed = true;
    waitForRest();
  });
}
