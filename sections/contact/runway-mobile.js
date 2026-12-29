import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createStillWindowLight } from './window-light.js';
import { drawUnderline, revealItem } from './reveal.js';
import './runway-mobile.css';

// ============================================================================
// The runway on the mobile layout: it runs down the page, under the thumb,
// instead of panning sideways (Najah picked it, PLAN.md 13.8). The stills hold
// still while the paper slides up over them, the four lines follow one another
// down it, each whole, and the red line weaves between them into the form.
// All of it is in the page's flow: nothing is pinned or scrubbed.
// ============================================================================

const TIP = 0.72;         // screens from the top: where the red line's tip is drawn to
const REVEAL_AT = 0.85;   // ...where a line of type rises out of its mask
const UNDERLINE_AT = 0.8; // ...where its foot has to be before its underline draws
const UNDERLINE_SLACK = 40; // px further down before it leaves again, so it can't flicker
// Handle length of each bend, as a share of its height: long handles keep the line
// upright beside the words and do the crossing in the gap between them
const BEND = 0.8;
// The part of each line's height the red line stands upright beside
const UPRIGHT_FROM = 0.1;
const UPRIGHT_TO = 0.8;
const EDGE_ROOM = 14;     // px the line keeps from the screen's edge
const LENGTH_SAMPLES = 160;
const KEYBOARD_CLOSE_MS = 250; // about what a phone takes to slide its keyboard away
const KEYBOARD_RETURN = 0.6;   // s, the glide back to the form after it
const KEYBOARD_MIN = 120;      // px: less than this off the screen is a toolbar

export function initRunwayDown({ stack, stills, contact, jumpTo }) {
  const runway = stack.querySelector('.typographic-runway');
  const curve = runway.querySelector('.runway-curve-path');
  const links = contact.querySelector('.contact-info-grid');

  // The stills stick inside this, and the paper is pulled up over its last screen
  const stillsHold = document.createElement('div');
  stillsHold.className = 'stills-hold';
  stills.before(stillsHold);
  stillsHold.append(stills);

  // The form follows in the page's own flow, not on the paper above it: a phone's
  // keyboard opening under a field scrolls the page to show it, and nothing here may
  // carry the form away mid-word when it does. The hold around it keeps it still on
  // screen before About wipes over it (contact.css).
  const formHold = document.createElement('div');
  formHold.className = 'contact-hold';
  stack.after(formHold);
  formHold.append(contact);

  const beats = [...runway.querySelectorAll('.runway-beat')].map((el) => ({
    el, underline: el.querySelector('.trim-line'), isUnderlined: false, top: 0, bottom: 0
  }));
  // 100svh in px, off the stills panel: innerHeight can't be trusted near a keyboard
  const screenHeight = () => stills.offsetHeight;
  const light = createStillWindowLight({ papers: [stack, formHold], runway, words: beats.map(({ el }) => el), screenHeight });

  // --------------------------------------------------------------------------
  // The red line
  // --------------------------------------------------------------------------
  let runwayHeight = 0;
  let curveLength = 0;
  // Length along the line at evenly spaced heights. The bends make length and height
  // drift apart, and the tip has to stay at TIP on screen or it runs ahead of the eye.
  let lengthAt = [];

  function layoutLine() {
    const box = runway.getBoundingClientRect();
    const width = box.width;
    runwayHeight = box.height;

    // Beside each line of type, in the middle of the room it leaves on its open side.
    // Beside the last one it stands over the links' left edge, to drop straight
    // onto the divider between the two.
    const landingX = links.getBoundingClientRect().left - box.left + 1;
    const points = beats.map((beat, i) => {
      const r = beat.el.getBoundingClientRect();
      beat.top = r.top - box.top;
      beat.bottom = r.bottom - box.top;
      const roomLeft = r.left - box.left;
      const roomRight = box.right - r.right;
      const x = roomRight > roomLeft ? width - roomRight / 2 : roomLeft / 2;
      const beside = i === beats.length - 1 ? landingX : gsap.utils.clamp(EDGE_ROOM, width - EDGE_ROOM, x);
      // Upright between these two, so a bend never cuts through the tag or the underline
      return [
        { x: beside, y: beat.top + r.height * UPRIGHT_FROM },
        { x: beside, y: beat.top + r.height * UPRIGHT_TO }
      ];
    }).flat();

    points.unshift({ x: width / 2, y: 0 });
    points.push({ x: landingX, y: runwayHeight });
    const d = points.map(({ x, y }, i) => {
      if (i === 0) return `M ${x},${y}`;
      const from = points[i - 1];
      const reach = (y - from.y) * BEND;
      return `C ${from.x},${from.y + reach} ${x},${y - reach} ${x},${y}`;
    });
    curve.setAttribute('d', d.join(' '));
    curveLength = curve.getTotalLength();
    curve.style.strokeDasharray = `${curveLength}`;

    // The line only ever goes down, so one walk along it fills every height in order
    lengthAt = [0];
    for (let i = 1; i <= LENGTH_SAMPLES * 2; i++) {
      const length = curveLength * i / (LENGTH_SAMPLES * 2);
      const slot = Math.floor(curve.getPointAtLength(length).y / runwayHeight * LENGTH_SAMPLES);
      while (lengthAt.length <= slot) lengthAt.push(length);
    }
    while (lengthAt.length <= LENGTH_SAMPLES) lengthAt.push(curveLength);
  }

  function drawLine(tipY) {
    const at = gsap.utils.clamp(0, 1, tipY / runwayHeight) * LENGTH_SAMPLES;
    const slot = Math.min(LENGTH_SAMPLES - 1, Math.floor(at));
    const drawn = gsap.utils.interpolate(lengthAt[slot], lengthAt[slot + 1], at - slot);
    curve.style.strokeDashoffset = `${(curveLength - drawn).toFixed(1)}`;
  }

  // --------------------------------------------------------------------------
  // Everything the scroll drives
  // --------------------------------------------------------------------------
  function update() {
    if (!runwayHeight) return;
    const H = window.innerHeight;
    const top = runway.getBoundingClientRect().top;
    beats.forEach((beat) => {
      if (top + beat.top < H * REVEAL_AT) revealItem(beat.el);
      if (!beat.underline) return;
      const foot = top + beat.bottom - H * UNDERLINE_AT;
      if (beat.isUnderlined ? foot <= UNDERLINE_SLACK : foot > 0) return;
      beat.isUnderlined = !beat.isUnderlined;
      drawUnderline(beat.underline, beat.isUnderlined);
    });
    drawLine(H * TIP - top);
  }

  // Stuck by its bottom edge when it's taller than the screen, so all of it gets seen.
  // In svh: innerHeight shrinks under an open keyboard in some browsers.
  const fitForm = () => contact.style.setProperty('--contact-top', `min(0px, 100svh - ${contact.offsetHeight}px)`);

  // The hold and a phone's keyboard fight: the browser scrolls to lift the field clear
  // of the keyboard, a stuck form doesn't move, so it scrolls again with every letter,
  // on into About's wipe. So the form comes unstuck while a field is in use, with the
  // page moved by what it had stuck, so nothing jumps.
  const isTyping = () => contact.contains(document.activeElement) && document.activeElement.matches('input');
  contact.addEventListener('focusin', (e) => {
    if (!e.target.matches('input') || formHold.classList.contains('is-typing')) return;
    const before = contact.getBoundingClientRect().top;
    formHold.classList.add('is-typing');
    const slipped = contact.getBoundingClientRect().top - before;
    if (Math.abs(slipped) >= 1) window.scrollTo({ top: window.scrollY + slipped, behavior: 'instant' });
  });
  // Stuck again only where that moves nothing: scrolled back to before the hold, or
  // with the form off the screen
  const holdAgain = () => {
    if (!formHold.classList.contains('is-typing') || isTyping()) return;
    const free = contact.getBoundingClientRect();
    formHold.classList.remove('is-typing');
    const isSeen = free.bottom > 0 && free.top < window.innerHeight;
    if (isSeen && Math.abs(contact.getBoundingClientRect().top - free.top) >= 1) formHold.classList.add('is-typing');
  };
  window.addEventListener('scroll', holdAgain, { passive: true });

  // The keyboard closes: back to where the form rests, or the scrolling that cleared the
  // keyboard stays behind as a gap under it. The wait lets the keyboard get out of the
  // way, and lets the next field, if that's where the focus went, call it off.
  contact.addEventListener('focusout', (e) => {
    if (!e.target.matches('input')) return;
    setTimeout(() => {
      const { top, bottom } = contact.getBoundingClientRect();
      const hasLeft = bottom <= 0 || top > screenHeight() / 2;
      if (!isTyping() && !hasLeft) jumpTo(restY(), KEYBOARD_RETURN);
    }, KEYBOARD_CLOSE_MS);
  });
  // Android's Back closes the keyboard but leaves the field focused: end the typing there
  let isKeyboardUp = false;
  window.visualViewport?.addEventListener('resize', ({ target: view }) => {
    const wasUp = isKeyboardUp;
    isKeyboardUp = view.height * view.scale < screenHeight() - KEYBOARD_MIN;
    if (wasUp && !isKeyboardUp && isTyping()) document.activeElement.blur();
  });

  const pageY = (el) => el.getBoundingClientRect().top + window.scrollY;
  const stillsY = () => pageY(stillsHold);
  const formY = () => pageY(formHold);
  // Where the hold catches the form: its foot, with Send, on screen
  const restY = () => formY() + Math.max(0, contact.offsetHeight - screenHeight());

  function layout() {
    fitForm();
    layoutLine();
    light.layout();
    update();
  }
  layout();
  new ResizeObserver(fitForm).observe(contact);

  ScrollTrigger.create({
    trigger: runway,
    start: 'top bottom',
    endTrigger: formHold,
    end: 'top top',
    onUpdate: update,
    onToggle: update // a jump clean past it still has to finish the line
  });
  ScrollTrigger.create({ trigger: formHold, start: 'top 70%', once: true, onEnter: () => revealItem(contact) });

  // Scroll marks (GEMINI.md contract). The paper comes up from below here: `runway` is
  // its edge at the middle of the screen, `contact` its edge at the top, the stills gone.
  ScrollTrigger.addEventListener('refresh', () => {
    layout();
    const H = window.innerHeight;
    const paperTop = pageY(runway);
    const form = formY();
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'contact',
        marks: [
          { id: 'stills', y: stillsY() },
          { id: 'stills-hold-end', y: paperTop - H },
          { id: 'runway', y: paperTop - H / 2 },
          { id: 'contact', y: paperTop },
          { id: 'contact-form-hold', y: form },
          { id: 'contact-form', y: form }
        ]
      }
    }));
  });

  // Keyboard focus back onto the stills while the paper covers them: they are on screen
  // as far as the browser knows, so it wouldn't scroll to them itself
  stills.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible') && window.scrollY > pageY(runway) - window.innerHeight) jumpTo(stillsY(), 0.9);
  });

  return { stillsY, formY };
}
