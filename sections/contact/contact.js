import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createWindowLight } from './window-light.js';
import { contactLinks } from '../../shared/content/contact-links.js';
import { renderLinkTiles } from '../../shared/components/link-tile.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';

gsap.registerPlugin(ScrollTrigger);

export function initContact(lenis) {
  const stack = document.getElementById('stills-contact-stack');
  const track = document.querySelector('.horizontal-track');
  const stills = document.getElementById('stills');
  const contact = document.getElementById('contact');
  
  if (!stack || !track || !stills || !contact) return;

  // Mobile: the form leaves the pinned track and follows it in the page's own
  // flow, so the runway pans to "talk to me." and the page then scrolls down
  // onto the form. In the track, a phone's keyboard opening under a field
  // scrolls the page to show it, which moves the pin and pans the form away
  // mid-word. Moved before anything measures the track.
  const mobile = isMobileLayout();
  // The hold around it keeps it still on screen before About wipes over it (contact.css).
  const hold = mobile ? document.createElement('div') : null;
  if (mobile) {
    hold.className = 'contact-hold';
    stack.after(hold);
    hold.append(contact);
    // Stuck by its bottom edge when it's taller than the screen, so all of it gets seen
    const fitHold = () => contact.style.setProperty('--contact-top', `${Math.min(0, window.innerHeight - contact.offsetHeight)}px`);
    new ResizeObserver(fitHold).observe(contact);
    ScrollTrigger.addEventListener('refreshInit', fitHold);
  }

  // Built first: the runway curve and the window light measure the tiles
  const contactGrid = contact.querySelector('.contact-info-grid');
  if (contactGrid) {
    renderLinkTiles(contactGrid, contactLinks, {
      className: 'contact-info-item',
      srStatus: contact.querySelector('.contact-sr-status')
    });
  }

  // --------------------------------------------------------------------------
  // 1. Dynamic 90% Text Overlap Runway Layout & Dynamic Accent Curve
  // --------------------------------------------------------------------------
  const runway = document.querySelector('.typographic-runway');
  const beats = document.querySelectorAll('.runway-beat');
  const curvePath = document.querySelector('.runway-curve-path');
  let curveTotalLength = 0;
  let curveEndX = 0;

  function calculateRunwayCurve() {
    if (!runway || !curvePath || beats.length < 4) return;

    const beat1 = beats[0];
    const beat2 = beats[1];
    const beat3 = beats[2];
    const beat4 = beats[3];

    // Measure vertical positions relative to runway
    const H = runway.clientHeight || window.innerHeight;

    // Symmetric Y heights: gentle amplitude for "little highs and lows"
    // Center is yMid = 50vh. amp is 18vh.
    // yTop = yMid - amp (32vh from top); yBottom = yMid + amp (32vh from bottom)
    // Distance from screen top and bottom edges is exactly identical (32vh).
    const yMid = H * 0.5;
    const amp = H * 0.18;
    const yTop = yMid - amp;
    const yBottom = yMid + amp;

    // Measure exact horizontal bounds of all 4 beats to guarantee zero text collision
    const b1_left = beat1.offsetLeft;
    const b1_right = b1_left + beat1.offsetWidth;

    const b2_left = beat2.offsetLeft;
    const b2_right = b2_left + beat2.offsetWidth;

    const b3_left = beat3.offsetLeft;
    const b3_right = b3_left + beat3.offsetWidth;

    const b4_left = beat4.offsetLeft;
    const b4_right = b4_left + beat4.offsetWidth;

    // The curve runs past the runway into the contact panel and ends on the grid's
    // middle line at its left edge. Measured against the runway's box: both live in
    // the panned track, so the pan cancels out.
    // Mobile: the form isn't in the track, so the wave settles on the runway's
    // own end, level on the middle line, and the page carries on down from there.
    const runwayBox = runway.getBoundingClientRect();
    const gridBox = contactGrid && !mobile ? contactGrid.getBoundingClientRect() : null;
    const xEnd = gridBox ? gridBox.left - runwayBox.left : runway.offsetWidth;
    const yEnd = gridBox ? gridBox.top + gridBox.height / 2 - runwayBox.top : yMid;
    curveEndX = xEnd;

    // Waypoints for smooth organic wave weaving through the open clearances:
    // x0: Left edge of Alabaster runway panel
    // x1: Gentle glide under Beat 1 before ascending
    // xCrest1: Cresting above Beat 2 in open top space between Beat 1 & Beat 3
    // xTrough2: Troughing under Beat 3 in open bottom space between Beat 2 & Beat 4
    // xCrest2: Cresting above Beat 4 in open top space after Beat 3
    // xEnd: Smooth horizontal landing on the contact grid's middle line
    const x0 = 0;
    const x1 = b1_left + beat1.offsetWidth * 0.35;
    const xCrest1 = (b1_right + b3_left) * 0.5;
    const xTrough2 = (b2_right + b4_left) * 0.5;
    const xCrest2 = (b3_right + b4_right) * 0.5;

    // Control handle ratio for horizontal tangents at peaks/troughs (C1 smooth continuous)
    const k = 0.44;

    const d = [];

    // 1. Start at (0, yBottom) and glide calmly under Beat 1
    d.push(`M ${x0.toFixed(1)},${yBottom.toFixed(1)}`);
    d.push(`L ${x1.toFixed(1)},${yBottom.toFixed(1)}`);

    // 2. Ascend smoothly into Crest 1 above Beat 2 (horizontal tangents at both ends)
    const dx1 = xCrest1 - x1;
    d.push(`C ${(x1 + dx1 * k).toFixed(1)},${yBottom.toFixed(1)} ${(xCrest1 - dx1 * k).toFixed(1)},${yTop.toFixed(1)} ${xCrest1.toFixed(1)},${yTop.toFixed(1)}`);

    // 3. Descend smoothly into Trough 2 under Beat 3 (horizontal tangents at both ends)
    const dx2 = xTrough2 - xCrest1;
    d.push(`C ${(xCrest1 + dx2 * k).toFixed(1)},${yTop.toFixed(1)} ${(xTrough2 - dx2 * k).toFixed(1)},${yBottom.toFixed(1)} ${xTrough2.toFixed(1)},${yBottom.toFixed(1)}`);

    // 4. Ascend smoothly into Crest 2 above Beat 4 (horizontal tangents at both ends)
    const dx3 = xCrest2 - xTrough2;
    d.push(`C ${(xTrough2 + dx3 * k).toFixed(1)},${yBottom.toFixed(1)} ${(xCrest2 - dx3 * k).toFixed(1)},${yTop.toFixed(1)} ${xCrest2.toFixed(1)},${yTop.toFixed(1)}`);

    // 5. Descend gracefully from Crest 2 onto the grid's middle line at (xEnd, yEnd)
    const dx4 = xEnd - xCrest2;
    d.push(`C ${(xCrest2 + dx4 * k).toFixed(1)},${yTop.toFixed(1)} ${(xEnd - dx4 * k).toFixed(1)},${yEnd.toFixed(1)} ${xEnd.toFixed(1)},${yEnd.toFixed(1)}`);

    curvePath.setAttribute('d', d.join(' '));

    // Update length for scroll-driven trim animation
    curveTotalLength = curvePath.getTotalLength();
    curvePath.style.strokeDasharray = `${curveTotalLength}`;
    updateRunwayCurveTrim();
  }

  function updateRunwayCurveTrim() {
    if (!curvePath || curveTotalLength === 0 || !runway) return;

    const runwayRect = runway.getBoundingClientRect();
    const screenWidth = window.innerWidth;

    // Animate the line drawing tip at 75% of screen width
    const targetScreenX = screenWidth * 0.75;
    const drawnDistance = targetScreenX - runwayRect.left;

    let progress = drawnDistance / curveEndX;
    progress = Math.max(0, Math.min(1, progress));

    const offset = curveTotalLength * (1 - progress);
    curvePath.style.strokeDashoffset = `${offset.toFixed(1)}px`;
  }

  function layoutRunwayBeats() {
    if (!runway || beats.length === 0) return;

    const startX = window.innerWidth * 0.12; // Start at 12vw
    let currentX = startX;

    beats.forEach((beat, index) => {
      beat.style.left = `${currentX}px`;

      // Measure the exact rendered width of the full text line
      const textEl = beat.querySelector('h2, p') || beat;
      const lineWidth = textEl.offsetWidth;

      // Next text starts 90% along this line's length: the beats alternate top and
      // bottom, so a 10% overlap reads as one sentence without the lines colliding
      currentX += lineWidth * (index < beats.length - 1 ? 0.90 : 1);
    });

    // Distance between "talk to me" and the end of the runway panel (0.125 * innerWidth)
    const cushion = window.innerWidth * 0.125;
    const totalWidth = Math.ceil(currentX + cushion);
    runway.style.width = `${totalWidth}px`;

    // Recalculate accent curve trajectory to match new positions
    calculateRunwayCurve();
  }

  layoutRunwayBeats();

  if (document.fonts) {
    // The refresh re-lays the runway with the real fonts' widths (refreshInit below)
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  // --------------------------------------------------------------------------
  // 2. Scroll-Triggered Text Mask (Reveal Once) & Scroll-Interactive Underline
  // --------------------------------------------------------------------------
  // Mobile: the form isn't on the runway, so the pan can't reveal it; it rises
  // as it scrolls up into view instead (section 3)
  const allRevealItems = [
    ...document.querySelectorAll('.runway-beat'),
    mobile ? null : contact
  ].filter(Boolean);

  // Text Mask Reveal: animates in the first time and stays revealed
  function revealItem(item) {
    if (item.dataset.revealed === 'true') return;
    item.dataset.revealed = 'true';
    const maskContents = item.querySelectorAll('.mask-box > *');
    settle(gsap.to(maskContents, {
      y: '0%',
      duration: 0.75,
      stagger: 0.08,
      ease: 'power3.out',
      // A revealed beat stays revealed, so its masks open up and stop clipping
      // the word's shadow. The form's masks stay shut: its success swap uses them.
      onComplete: () => {
        if (item.classList.contains('runway-beat')) {
          item.querySelectorAll('.mask-box').forEach((mask) => mask.classList.add('is-open'));
        }
      }
    }));
  }

  function checkTextReveals() {
    allRevealItems.forEach(item => {
      if (item.dataset.revealed === 'true') return;
      const rect = item.getBoundingClientRect();
      if (rect.left < window.innerWidth * 0.90 && rect.right > 0) revealItem(item);
    });
  }

  // Underlines for "frame", "SHOOT", and "talk to me": Scroll interactive when the word is completely shown on screen
  const underlineItems = [
    {
      word: document.querySelector('.runway-beat.beat-2 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-2 .trim-line'),
      isActive: false
    },
    {
      word: document.querySelector('.runway-beat.beat-3 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-3 .trim-line'),
      isActive: false
    },
    {
      word: document.querySelector('.runway-beat.beat-4 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-4 .trim-line'),
      isActive: false
    }
  ].filter(item => item.word && item.underline);

  function checkUnderlines() {
    const screenWidth = window.innerWidth;

    underlineItems.forEach(item => {
      const rect = item.word.getBoundingClientRect();

      // When the word is completely shown on screen (entire right edge is inside viewport)
      if (rect.right <= screenWidth - 10) {
        if (!item.isActive) {
          item.isActive = true;
          settle(gsap.to(item.underline, {
            scaleX: 1,
            duration: 0.55,
            ease: 'power2.out',
            overwrite: 'auto'
          }));
        }
      } else if (rect.right > screenWidth + 30) {
        // When scrolled backward and the word moves back off-screen to the right
        if (item.isActive) {
          item.isActive = false;
          settle(gsap.to(item.underline, {
            scaleX: 0,
            duration: 0.35,
            ease: 'power2.in',
            overwrite: 'auto'
          }));
        }
      }
    });
  }

  function onScrollUpdate() {
    checkTextReveals();
    checkUnderlines();
    updateRunwayCurveTrim();
  }

  // --------------------------------------------------------------------------
  // 3. Horizontal Camera Pan & Pinned Track Scrub
  // --------------------------------------------------------------------------
  // How far the camera pans: from the track's start to the contact panel's right
  // edge, the last panel. Not track.scrollWidth: anything moved by transform inside
  // the track (the stills lag, the window light) can stretch that while it moves.
  // Mobile: the runway is the last panel (the form follows in the page's flow).
  const lastPanel = mobile ? runway : contact;
  const panLength = () => lastPanel.offsetLeft + lastPanel.offsetWidth - window.innerWidth;
  const getScrollAmount = () => -panLength();

  // The pan runs over PAN_SCREENS of scroll (PAN_DURATION timeline seconds), with
  // HOLD_SCREENS of stillness either side: on the stills row before it starts and
  // on the form after it ends. Without the holds each was framed at a single
  // scroll pixel, so scrolling by hand ran straight on into the pan or into About.
  // A phone's runway is about as many screens wide as a desktop's but each
  // screen is short, so fewer of them keep the pan from crawling under the thumb
  const PAN_SCREENS = mobile ? 3.2 : 4.2;
  const HOLD_SCREENS = 0.5;
  const PAN_DURATION = 10;
  const HOLD_DURATION = PAN_DURATION * HOLD_SCREENS / PAN_SCREENS;

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: stack,
      start: 'top top',
      end: `+=${(PAN_SCREENS + HOLD_SCREENS * 2) * 100}%`, // Generous cinematic scroll distance
      scrub: 0.8,
      pin: true,
      invalidateOnRefresh: true
    }
  });

  // Stills parallax: while the runway slides over it, stills is held back by this
  // fraction of the pan, so it drifts left slower than the runway arrives. The runway
  // is opaque and later in the DOM, so it covers what stills leaves behind. The lag
  // is capped at one viewport of pan: by then the runway covers the whole screen.
  const STILLS_LAG = 0.45;
  // Parallax is the classic vestibular trigger: off for reduced motion
  const stillsLag = prefersReducedMotion() ? 0 : STILLS_LAG;

  // Window light over the runway and form, with the words' and tiles' shadows
  // (window-light.js). Rebuilt on every refresh, after the runway is laid out.
  // Mobile: the light falls on the runway alone and lands on its end (no tiles
  // in the track to land on, and none to cast shadows)
  const windowLight = createWindowLight({
    stack,
    track,
    runway,
    contact: mobile ? null : contact,
    words: beats,
    tiles: mobile ? [] : contact.querySelectorAll('.contact-info-item')
  });
  windowLight.layout();
  ScrollTrigger.addEventListener('refresh', windowLight.layout);

  // Track translates uniformly — camera dolly across the world
  tl.to(track, {
    x: getScrollAmount,
    ease: 'none',
    duration: PAN_DURATION,
    onUpdate: () => {
      const panX = -gsap.getProperty(track, 'x');
      const lead = Math.max(0, stills.offsetWidth - window.innerWidth);
      const overlap = gsap.utils.clamp(0, window.innerWidth, panX - lead);
      gsap.set(stills, { x: overlap * stillsLag });
      windowLight.update();
      // Reveals, underlines and the curve trim read where the words are on
      // screen, so they follow the track as drawn, not scroll events: the
      // scrub moves the track for 0.8 s after the last one, and an instant
      // jump (reduced motion's nav) gets a single scroll event before the
      // track has arrived, which left the form with no sentence
      onScrollUpdate();
    }
  }, HOLD_DURATION);
  // The hold on the form: nothing moves, the scrub just runs on
  tl.to({}, { duration: HOLD_DURATION }, HOLD_DURATION + PAN_DURATION);

  // Initial check once DOM is ready
  onScrollUpdate();

  // Lay the runway out at the start of every refresh, so the pin measures its new
  // width, and re-sync once it's done. ScrollTrigger already refreshes itself on
  // resize (debounced), so no resize listener of our own: one refreshed on every
  // resize event, on top of ScrollTrigger's own.
  ScrollTrigger.addEventListener('refreshInit', layoutRunwayBeats);
  ScrollTrigger.addEventListener('refresh', onScrollUpdate);

  // --------------------------------------------------------------------------
  // 4. Cursor Adaptation over Alabaster Grey Background
  // --------------------------------------------------------------------------
  const lightPanels = document.querySelectorAll('.typographic-runway, #contact');
  const cursor = document.getElementById('custom-cursor');

  if (cursor) {
    lightPanels.forEach(panel => {
      panel.addEventListener('mouseenter', () => {
        cursor.classList.add('is-on-light-bg');
      });
      panel.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-on-light-bg');
      });
    });
  }

  // --------------------------------------------------------------------------
  // 5. Seamless Anchor Navigation for Pinned Runway
  // --------------------------------------------------------------------------
  // The jump is a long sideways camera move, so it cuts under reduced motion
  const jumpTo = (targetScroll, duration) => {
    const cut = prefersReducedMotion();
    if (lenis) lenis.scrollTo(targetScroll, { duration, immediate: cut });
    else window.scrollTo({ top: targetScroll, behavior: cut ? 'auto' : 'smooth' });
  };

  // Where the form is whole on screen: the pin's end, or on a phone the form's
  // own top in the page's flow
  const formY = () => (mobile ? hold.getBoundingClientRect().top + window.scrollY : tl.scrollTrigger.end);

  document.querySelectorAll('a[href="#contact"], industrial-btn[href="#contact"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (tl.scrollTrigger) jumpTo(formY(), 1.8);
    });
  });

  // Mobile: the form rises out of its masks as it comes up into view (on the
  // runway the pan does that, checkTextReveals above)
  if (mobile) {
    ScrollTrigger.create({ trigger: hold, start: 'top 70%', once: true, onEnter: () => revealItem(contact) });
  }

  document.querySelectorAll('a[href="#stills"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (tl.scrollTrigger) jumpTo(tl.scrollTrigger.start, 1.5);
    });
  });

  // Scroll rail landmarks (GEMINI.md contract). The track pans linearly between the
  // two holds, so a track offset converts straight to scroll y. `stills-hold-end`:
  // the pan starts. `runway`: the Alabaster runway's left edge reaches the rail at
  // the right edge (the rail switches to dark ink). `contact`: the stills section has
  // fully left the frame. `contact-form-hold`: the pan ends, form fully on screen.
  // `contact-form`: the pin's end, after the hold (where the rail's Contact item lands).
  const RAIL_INSET = 24;
  const panToScrollY = (offset) => {
    const st = tl.scrollTrigger;
    const pan = panLength();
    const frac = pan > 0 ? gsap.utils.clamp(0, 1, offset / pan) : 0;
    return st.start + (HOLD_DURATION + frac * PAN_DURATION) / tl.duration() * (st.end - st.start);
  };
  ScrollTrigger.addEventListener('refresh', () => {
    const st = tl.scrollTrigger;
    if (!st) return;
    const toY = panToScrollY;
    // Mobile: Contact starts where the runway has panned home ("talk to me."
    // whole), and the form is the page's next screen down, held flat on the
    // rail since the form scrolls by rather than holding still
    const formTop = formY();
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'contact',
        marks: [
          { id: 'stills', y: st.start },
          { id: 'stills-hold-end', y: toY(0) },
          { id: 'runway', y: toY(stills.offsetWidth - window.innerWidth + RAIL_INSET) },
          { id: 'contact', y: mobile ? st.end : toY(stills.offsetWidth) },
          { id: 'contact-form-hold', y: mobile ? formTop : toY(panLength()) },
          { id: 'contact-form', y: mobile ? formTop : st.end }
        ]
      }
    }));
  });

  // Keyboard focus into the pinned track. Tabbing onto something the camera hasn't
  // reached (the form's fields sit in the DOM long before the pan arrives) makes the
  // browser scroll every clipped ancestor to show it: the stack slides sideways and
  // the field's mask scrolls, knocking the runway out of line. Undo that, and move
  // the camera to the focused panel instead: the form at the pin's end, the stills
  // row at its start. Keyboard only: a click can only land on what is on screen.
  const unscrollAncestors = (el) => {
    for (let node = el.parentElement; node && node !== stack.parentElement; node = node.parentElement) {
      node.scrollLeft = 0;
      node.scrollTop = 0;
    }
  };
  stack.addEventListener('focusin', (e) => {
    unscrollAncestors(e.target);
    // Some browsers scroll after focusin fires; catch that on the next frame
    requestAnimationFrame(() => unscrollAncestors(e.target));
    const st = tl.scrollTrigger;
    if (!st || !e.target.matches(':focus-visible')) return;

    const y = window.scrollY;
    let target = null;
    if (contact.contains(e.target)) {
      revealItem(contact);
      // The form is only whole once the pan has ended (the hold on it)
      if (y < panToScrollY(panLength()) - 2) target = st.end;
    } else if (stills.contains(e.target)) {
      // The stills row is whole from before the pin until the runway starts covering it
      const coveredFrom = panToScrollY(stills.offsetWidth - window.innerWidth);
      if (y > coveredFrom || y < st.start - window.innerHeight) target = st.start;
    }
    if (target === null) return;
    // Quick but still a camera move, not a cut; a cut under reduced motion
    jumpTo(target, 0.9);
  });

  // --------------------------------------------------------------------------
  // 6. Mad Libs Form → Formspree
  // --------------------------------------------------------------------------
  // Native <input type="text"> already keeps entries single-line and strips rich
  // text on paste, so the inputs need no sanitizing handlers.
  const form = document.getElementById('contact-form');
  const successState = document.querySelector('.contact-success-state');
  if (form && successState) initContactForm(form, successState);

}

// ----------------------------------------------------------------------------
// Contact form: validation → sending → success (in-place swap, Send Another) | error.
// Request/response shape is the GEMINI.md "Contact form → Formspree" contract.
// ----------------------------------------------------------------------------
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Reduced motion: jump an animation to its end. progress(1) still fires its
// callbacks (.add() steps, onComplete), so state stays in step.
const settle = (anim) => {
  if (prefersReducedMotion()) anim.progress(1);
  return anim;
};

const FORMSPREE_ID = import.meta.env.VITE_FORMSPREE_ID;
const FORMSPREE_ENDPOINT = `https://formspree.io/f/${FORMSPREE_ID}`;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Project and email shrink to fit a long entry, down to this share of the
// sentence's size; smaller stops reading as part of the sentence
const SHRINK_KEYS = ['project', 'email'];
const MIN_FIT = 0.6;
// Long enough to read the REC state; a fast response would otherwise flash it for a frame
const MIN_SENDING_MS = 700;
// A stalled connection never rejects on its own, which would leave the button
// on REC for good; past this it gives up and shows Signal lost (input kept)
const SEND_TIMEOUT_MS = 15000;
const TIMECODE_FPS = 24;
const FRAME = 1 / TIMECODE_FPS;
// Clip-path wipes: shown, hidden off the right (enters left to right), hidden off the left (exits left to right)
const CLIP_SHOWN = 'inset(0% 0% 0% 0%)';
const CLIP_BEFORE = 'inset(0% 100% 0% 0%)';
const CLIP_AFTER = 'inset(0% 0% 0% 100%)';

const FIELD_NOTES = {
  name: { empty: 'Needs a name', rejected: 'That name was refused' },
  project: { empty: 'Needs a project', rejected: 'That project was refused' },
  email: { empty: 'Needs an email', invalid: 'Email needs an @ and a domain', rejected: 'That email was refused — check it or try another' },
};

function formatTimecode(frames) {
  const ff = frames % TIMECODE_FPS;
  const totalSec = Math.floor(frames / TIMECODE_FPS);
  return [Math.floor(totalSec / 3600), Math.floor(totalSec / 60) % 60, totalSec % 60, ff]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

// Film slipping in the gate: two hard one-frame jumps, no easing between them.
// A soft sine shake reads as a UI toy; a frame-quantised judder reads as film.
function gateSlip(el, delay) {
  // the judder is pure motion; the red trim line and the note still flag the field
  if (prefersReducedMotion()) return;
  gsap.timeline({ delay })
    .set(el, { x: '-0.14em' })
    .set(el, { x: '0.07em' }, FRAME)
    .set(el, { x: 0 }, FRAME * 2);
}

function initContactForm(form, successState) {
  const contactEmail = document.querySelector('#contact a[href^="mailto:"]')?.href.replace('mailto:', '') ?? '';

  const fields = {
    name: form.elements.name,
    project: form.elements.project,
    email: form.elements.email,
  };
  const fieldKeys = Object.keys(fields);
  const honeypot = form.elements._gotcha;
  const note = form.querySelector('.contact-note');
  const srStatus = form.querySelector('.contact-sr-status');
  // <industrial-btn> renders its inner <button> on upgrade, so look it up lazily
  const getButton = () => form.querySelector('#contact-submit-btn button');
  const sentence = form.querySelector('.mad-libs-sentence');
  const sentenceMask = sentence.closest('.mask-box');
  // "First step" above the sentence: it leaves and returns with it, since a prompt to
  // write makes no sense over "Got it."
  const promptLines = form.querySelectorAll('.contact-prompt .mask-box > *');
  const sendFooter = form.querySelector(':scope > .contact-footer');
  const successTitle = successState.querySelector('.success-title');
  const successSubtitle = successState.querySelector('.success-subtitle');
  const againFooter = successState.querySelector('.contact-again-footer');
  let defaultLabel = null;
  let isSending = false;
  let isSwapping = false; // a form ↔ confirmation swap is mid-flight
  let noteMode = null; // null | 'validation' | 'error'

  // ── Shrink to fit ─────────────────────────────────────────────────────────
  // The text is measured on a canvas, not in the input: trying sizes on the input
  // itself would disturb its scroll position and caret mid-typing. No resize
  // handling: box and text both scale with the column, so the ratio holds.
  const ruler = document.createElement('canvas').getContext('2d');
  const CARET_ROOM_PX = 4;
  const updateFit = (input) => {
    const { fontStyle, fontWeight, fontFamily } = getComputedStyle(input);
    ruler.font = `${fontStyle} ${fontWeight} ${getComputedStyle(sentence).fontSize} ${fontFamily}`;
    const needed = ruler.measureText(input.value).width + CARET_ROOM_PX;
    input.style.setProperty('--fit', gsap.utils.clamp(MIN_FIT, 1, input.clientWidth / needed).toFixed(3));
  };

  // ── Overflow fade ─────────────────────────────────────────────────────────
  // The boxes are fixed so the sentence never reflows while typing. An entry
  // longer than its box (past the smallest fit, where it shrinks) fades out on the
  // cut side, so it reads as "there's more".
  const updateClip = (input) => {
    const overflow = input.scrollWidth - input.clientWidth;
    input.classList.toggle('is-clipped-start', overflow > 1 && input.scrollLeft > 1);
    input.classList.toggle('is-clipped-end', overflow > 1 && input.scrollLeft < overflow - 1);
  };
  fieldKeys.forEach((key) => {
    const input = fields[key];
    const update = () => updateClip(input);
    // Registered before the fade's listeners, so the fade measures the fitted text
    if (SHRINK_KEYS.includes(key)) {
      ['input', 'change'].forEach((type) => input.addEventListener(type, () => updateFit(input)));
    }
    // change covers autofill; keyup and pointerup cover caret moves that scroll the box
    ['input', 'change', 'focus', 'scroll', 'keyup', 'pointerup', 'select'].forEach((type) => {
      input.addEventListener(type, update);
    });
    // The browser scrolls a blurred input back to its start after the blur event
    input.addEventListener('blur', () => requestAnimationFrame(update));
  });

  // ── Field + note helpers ──────────────────────────────────────────────────
  const fieldIssue = (key) => {
    const value = fields[key].value.trim();
    if (!value) return FIELD_NOTES[key].empty;
    if (key === 'email' && !EMAIL_PATTERN.test(value)) return FIELD_NOTES.email.invalid;
    return null;
  };

  const setInvalid = (key, invalid) => {
    fields[key].classList.toggle('is-invalid', invalid);
    fields[key].setAttribute('aria-invalid', String(invalid));
    // Tabbing back to a red field reads out the note saying why
    if (invalid) fields[key].setAttribute('aria-describedby', note.id);
    else fields[key].removeAttribute('aria-describedby');
  };

  const showNote = (content, mode) => {
    const alreadyShown = noteMode !== null;
    note.replaceChildren(...content);
    note.classList.add('is-visible');
    noteMode = mode;
    if (alreadyShown) return; // on screen already: swap the text, don't re-wipe it
    // Hard left-to-right clip wipe, like a line typed onto a continuity sheet
    settle(gsap.fromTo(note,
      { clipPath: CLIP_BEFORE },
      { clipPath: CLIP_SHOWN, duration: 0.55, ease: 'power4.out', overwrite: true }));
  };

  const hideNote = () => {
    if (noteMode === null) return;
    noteMode = null;
    note.classList.remove('is-visible');
    // Exits off the right edge, the way it came in, and quicker
    settle(gsap.to(note, {
      clipPath: CLIP_AFTER,
      duration: 0.3,
      ease: 'power2.in',
      overwrite: true,
      onComplete: () => note.replaceChildren(),
    }));
  };

  const showValidation = (issues) => {
    showNote([`Note — ${issues.join(' · ')}`], 'validation');
  };

  const showSignalLost = () => {
    const link = document.createElement('a');
    link.href = `mailto:${contactEmail}`;
    link.textContent = contactEmail;
    link.dataset.cursor = 'SEND';
    showNote(['Signal lost — nothing sent. Try again, or email ', link], 'error');
  };

  // Flag fields, judder them in reading order, and focus the first one
  const flagFields = (keys) => {
    fieldKeys.forEach((key) => setInvalid(key, keys.includes(key)));
    keys.forEach((key, i) => gateSlip(fields[key], i * FRAME * 2));
    // preventScroll: the form sits in a pinned track; a native focus scroll would fight Lenis
    fields[keys[0]].focus({ preventScroll: true });
  };

  // While the validation note is up, a fixed field clears itself and drops out of the note
  form.addEventListener('input', (e) => {
    const key = fieldKeys.find((k) => fields[k] === e.target);
    if (!key || noteMode !== 'validation' || !fields[key].classList.contains('is-invalid')) return;
    if (fieldIssue(key)) return;
    setInvalid(key, false);
    const remaining = fieldKeys
      .filter((k) => fields[k].classList.contains('is-invalid'))
      .map(fieldIssue)
      .filter(Boolean);
    if (remaining.length) showValidation(remaining);
    else hideNote();
  });

  // ── Button label ──────────────────────────────────────────────────────────
  const setLabel = (...content) => {
    const text = getButton()?.querySelector('.btn-text');
    if (!text) return;
    if (defaultLabel === null) defaultLabel = text.textContent;
    text.replaceChildren(...content);
  };
  const resetLabel = () => {
    if (defaultLabel !== null) setLabel(defaultLabel);
  };

  // ── Sending state: inputs locked, button shows a running REC timecode ────
  let stopTimecode = null;

  const setSending = (on) => {
    isSending = on;
    form.classList.toggle('is-sending', on);
    form.setAttribute('aria-busy', String(on));
    fieldKeys.forEach((key) => { fields[key].readOnly = on; });
    // aria-disabled, not disabled: disabling the focused button drops keyboard focus
    // to <body>. isSending already blocks a second send.
    getButton()?.setAttribute('aria-disabled', String(on));
    // The REC timecode is visual only; this line is what a screen reader hears
    if (srStatus) srStatus.textContent = on ? 'Sending your message' : '';

    if (!on) {
      stopTimecode?.();
      stopTimecode = null;
      return;
    }

    const dot = document.createElement('span');
    dot.className = 'rec-dot';
    dot.textContent = '●';
    const timecode = document.createElement('span');
    timecode.className = 'rec-timecode';
    timecode.textContent = formatTimecode(0);
    setLabel(dot, ' Rec ', timecode);

    const startedAt = performance.now();
    const tick = () => {
      timecode.textContent = formatTimecode(Math.floor((performance.now() - startedAt) / 1000 * TIMECODE_FPS));
    };
    gsap.ticker.add(tick);
    stopTimecode = () => gsap.ticker.remove(tick);
  };

  // Resolves { ok: true } or { ok: false, fieldErrors: [key] }. Never throws: every
  // failure becomes the error state, and the typed input is never touched.
  const send = async () => {
    const startedAt = performance.now();
    let outcome;
    try {
      if (!FORMSPREE_ID) throw new Error('VITE_FORMSPREE_ID is not set');
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        body: JSON.stringify({
          name: fields.name.value.trim(),
          project: fields.project.value.trim(),
          email: fields.email.value.trim(),
          _gotcha: honeypot?.value ?? '',
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        outcome = { ok: true };
      } else {
        const fieldErrors = (body.errors ?? []).map((err) => err.field).filter((f) => fieldKeys.includes(f));
        outcome = { ok: false, fieldErrors };
        console.error('[contact] Formspree rejected the submission', res.status, body);
      }
    } catch (err) {
      outcome = { ok: false, fieldErrors: [] };
      console.error('[contact] Could not reach Formspree', err);
    }
    const remaining = MIN_SENDING_MS - (performance.now() - startedAt);
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
    return outcome;
  };

  // ── Success: the form turns into the confirmation, in place ──────────────
  // One direction per swap, like a vertical pan: on success everything travels down
  // (form out below, confirmation in from above); Send Another travels up.
  // Hidden layers go inert so Tab can't reach inputs sitting under their mask
  const showConfirmation = (on) => {
    successState.classList.toggle('active', on);
    successState.inert = !on;
    sentenceMask.inert = on;
    sendFooter.inert = on;
    // The Send button just went inert under the focus: hand focus to the
    // confirmation, which reads out its title and the reply address
    if (on) successState.focus({ preventScroll: true });
  };

  const playSuccess = () => {
    isSwapping = true;
    const firstName = fields.name.value.trim().split(/\s+/)[0].slice(0, 24);
    const email = fields.email.value.trim();

    settle(gsap.timeline({ onComplete: () => { isSwapping = false; } })
      // The sentence sinks into its mask: an exit, so it accelerates away (power3.in)
      .to([sentence, ...promptLines], { y: '125%', duration: 0.45, ease: 'power3.in' })
      .to(sendFooter, { clipPath: CLIP_AFTER, duration: 0.35, ease: 'power2.in' }, 0)
      .add(() => {
        setSending(false);
        resetLabel();
        form.reset();
        // reset() fires no input event, so clear the fit and the fades by hand
        SHRINK_KEYS.forEach((key) => updateFit(fields[key]));
        fieldKeys.forEach((key) => updateClip(fields[key]));

        // the confirmation shows the address back so a typo is caught while Send Another is one click away
        successTitle.textContent = `Got it, ${firstName}.`;
        const address = document.createElement('span');
        address.className = 'success-email';
        address.textContent = email;
        successSubtitle.replaceChildren('I\'ll reply to ', address);

        showConfirmation(true);
      })
      // The confirmation is the payoff: a long expo tail so it lands, not snaps
      .fromTo(successTitle, { y: '-125%' }, { y: '0%', duration: 0.9, ease: 'expo.out' })
      .fromTo(successSubtitle, { clipPath: CLIP_BEFORE }, { clipPath: CLIP_SHOWN, duration: 0.6, ease: 'power4.out' }, '-=0.55')
      .fromTo(againFooter, { clipPath: CLIP_BEFORE }, { clipPath: CLIP_SHOWN, duration: 0.5, ease: 'power3.out' }, '-=0.35'));
  };

  // Send Another: the reverse swap, back to an empty sentence (reset on success)
  const playSendAnother = () => {
    if (isSwapping) return;
    isSwapping = true;
    settle(gsap.timeline({ onComplete: () => { isSwapping = false; } })
      .to(successTitle, { y: '-125%', duration: 0.4, ease: 'power3.in' })
      .to([successSubtitle, againFooter], { clipPath: CLIP_AFTER, duration: 0.3, ease: 'power2.in' }, 0)
      .add(() => showConfirmation(false))
      // Quicker and snappier than the scroll reveal: the visitor asked for it, so answer fast
      .to([sentence, ...promptLines], { y: '0%', duration: 0.7, ease: 'power4.out' })
      .fromTo(sendFooter, { clipPath: CLIP_BEFORE }, { clipPath: CLIP_SHOWN, duration: 0.5, ease: 'power3.out' }, '-=0.45')
      .add(() => fields.name.focus({ preventScroll: true })));
  };

  successState.querySelector('#contact-again-btn')?.addEventListener('click', playSendAnother);

  // ── Submit ────────────────────────────────────────────────────────────────
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSending || isSwapping) return;

    const invalidKeys = fieldKeys.filter(fieldIssue);
    if (invalidKeys.length) {
      flagFields(invalidKeys);
      showValidation(invalidKeys.map(fieldIssue));
      return;
    }

    fieldKeys.forEach((key) => setInvalid(key, false));
    hideNote();
    setSending(true);
    const outcome = await send();

    if (outcome.ok) {
      playSuccess();
      return;
    }

    setSending(false);
    if (outcome.fieldErrors.length) {
      // Formspree disagreed with a field our check passed (e.g. an email domain)
      resetLabel();
      flagFields(outcome.fieldErrors);
      showValidation(outcome.fieldErrors.map((key) => FIELD_NOTES[key].rejected));
    } else {
      setLabel('Retry Take');
      showSignalLost();
    }
  });
}
