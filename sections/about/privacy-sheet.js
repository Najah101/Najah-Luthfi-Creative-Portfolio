import gsap from 'gsap';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';
import { createBackStep } from '../../shared/layout/back-button.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import '../../pages/privacy/privacy.css';
import './privacy-sheet.css';

// --------------------------------------------------------------------------
// Privacy sheet: the © line's Privacy link slides the policy up over the end,
// the way All Works and All Stills arrive, instead of opening a new tab.
// --------------------------------------------------------------------------
// The words live only in privacy.html, which stays the standalone page (a
// shared link, print, no JS). The sheet fetches that page once and lifts its
// <main> in, so the two can never drift apart. privacy.css is scoped to
// .privacy-page, which the sheet wears too. If the fetch fails, the link
// opens the page in a new tab as it always did.
//
// `onToggle(isOpen)` tells About's stepper to stand down while it's open, so
// wheel and keys scroll the sheet, not the page behind.

const CLOSE_X = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M5,5 L19,19" />
    <path d="M19,5 L5,19" />
  </svg>`;

// The sheet's own wipe matches All Stills (1.2 s expo.inOut both ways), and
// the copy rises out of it on the same 1.0 s expo.out, overlapping the wipe.
const WIPE = { duration: 1.2, ease: 'expo.inOut' };
const RISE = { duration: 1.0, ease: 'expo.out', stagger: 0.07 };
// Clipped shut and open with room above and below each block: the display
// serif's descenders (the y of Privacy) hang past the line box
const SHUT = 'inset(100% 0% -25% 0%)';
const OPEN = 'inset(-10% 0% -25% 0%)';

export function initPrivacySheet({ link, lenis, reduceMotion, onToggle }) {
  if (!link) return;

  const sheet = document.createElement('div');
  sheet.className = 'privacy-sheet privacy-page';
  // Lenis is stopped while it's open; this lets the wheel scroll the sheet natively
  sheet.setAttribute('data-lenis-prevent', '');
  sheet.innerHTML = `
    <header class="privacy-sheet-top">
      <p class="privacy-updated"></p>
      <button type="button" class="close-x privacy-sheet-close" data-cursor="CLOSE" aria-label="Close privacy">${CLOSE_X}</button>
    </header>
    <div class="privacy-sheet-body"></div>`;
  // On <body>, not in #about: About is its own stacking context, which would
  // trap the sheet under the nav
  document.body.appendChild(sheet);

  const body = sheet.querySelector('.privacy-sheet-body');
  const closeBtn = sheet.querySelector('.privacy-sheet-close');
  const dialog = createDialogFocus(sheet, { label: 'Privacy', initial: () => closeBtn });
  const backStep = createBackStep(close);

  let content = null; // the fetch, once
  let isOpen = false;
  let isClosing = false;

  const load = () => content ??= fetch(link.href)
    .then((res) => { if (!res.ok) throw new Error(res.status); return res.text(); })
    .then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.querySelector('main.privacy');
      if (!main) throw new Error('no policy in page');
      sheet.querySelector('.privacy-updated').replaceWith(doc.querySelector('.privacy-updated') ?? '');
      body.replaceChildren(main);
    })
    .catch((err) => { content = null; throw err; });

  // Warm it on the way to the link, so the click usually opens at once
  link.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });
  link.addEventListener('focus', () => load().catch(() => {}), { once: true });

  const blocks = () => [...body.querySelectorAll('.privacy-title, .privacy-lead, .privacy-part, .privacy-sign')];

  function open() {
    if (isOpen && !isClosing) return;
    const reopening = isClosing;
    isOpen = true;
    isClosing = false;
    gsap.killTweensOf([sheet, ...blocks()]);

    lenis?.stop();
    onToggle?.(true);
    sheet.classList.add('active');
    if (!reopening) sheet.scrollTop = 0;
    dialog.open();
    backStep.open();

    if (reduceMotion.matches) {
      gsap.set(blocks(), { clearProps: 'y,clipPath' });
      gsap.fromTo(sheet, { opacity: 0, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      return;
    }
    if (!reopening) {
      gsap.set(sheet, { opacity: 1, y: '100%', clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set(blocks(), { clipPath: SHUT, y: 80 });
    }
    gsap.to(sheet, { y: '0%', clipPath: 'inset(0% 0% 0% 0%)', ...WIPE });
    gsap.to(blocks(), {
      clipPath: OPEN, y: 0, ...RISE, delay: 0.3,
      // Left clipped, the title's descender room would stay a fixed box
      onComplete() { gsap.set(this.targets(), { clearProps: 'clipPath' }); },
    });
  }

  function close() {
    if (!isOpen || isClosing) return;
    isClosing = true;
    dialog.close();
    backStep.close();
    lenis?.start();
    onToggle?.(false);
    // The sheet leaves under a still pointer, so no mouseout clears the label
    resetCursorHover();
    gsap.killTweensOf([sheet, ...blocks()]);

    const finish = () => {
      isOpen = false;
      isClosing = false;
      sheet.classList.remove('active');
      gsap.set(sheet, { clearProps: 'y,clipPath,opacity' });
      gsap.set(blocks(), { clearProps: 'y,clipPath' });
    };

    if (reduceMotion.matches) {
      gsap.to(sheet, { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: finish });
      return;
    }
    // Only what's on screen sinks; the rest is clipped away with the sheet anyway
    const shown = blocks().filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    gsap.to(shown, { clipPath: SHUT, y: 80, duration: 1.0, ease: 'expo.inOut', stagger: 0.05 });
    gsap.to(sheet, { y: '100%', clipPath: 'inset(100% 0% 0% 0%)', ...WIPE, delay: 0.3, onComplete: finish });
  }

  link.addEventListener('click', (e) => {
    // A modified or middle click still means "a new tab": let the browser have it
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    load().then(open, () => window.open(link.href, '_blank', 'noopener'));
  });
  closeBtn.addEventListener('click', close);

  // Capture phase, so it claims Escape before About's own listeners (the
  // skills graph's unpin) see it: Escape closes only the top layer
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen || isClosing || e.defaultPrevented) return;
    e.preventDefault();
    close();
  }, { capture: true });
}
