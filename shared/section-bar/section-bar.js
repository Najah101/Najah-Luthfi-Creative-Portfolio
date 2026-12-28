import gsap from 'gsap';

// ============================================================================
// Section bar: the mobile layout's navigation. Works, Stills, Contact and About
// along the bottom edge, one tap each, with a red block (the scroll rail's clip,
// laid on its side) under the section on screen. It slides away while the page is
// read downwards and returns on the first scroll up; at the very top and at the
// end it is always out. Desktop has the Directory instead: main.js picks one.
//
//   in:   scrollMarks, viewAllStateChange, detailStateChange
//   uses: rail.goToSection(id)
//   returns what initDirectory() returns, for the scroll cue, plus seat()
// ============================================================================

// In page order. `from` = the scroll mark the section starts at. Contact starts where its runway does:
// those lines lead up to the form, so by then the visitor has left Stills.
const SECTIONS = [
  { id: 'works', label: 'Works', from: 'works' },
  { id: 'stills', label: 'Stills', from: 'stills' },
  { id: 'contact', label: 'Contact', from: 'runway' },
  { id: 'about', label: 'About', from: 'about' }
];

const LEAD = 0.5;        // screens: a section counts once it holds half the screen
const TOP = 8;           // px from the top that still count as the top
// px travelled one way before the bar answers. Up is short, so the first flick brings it
// back; down is longer, so a thumb settling on the screen doesn't send it off.
const UP_AFTER = 10;
const DOWN_AFTER = 28;
const FIELDS = 'input, textarea';

export function initSectionBar(lenis, rail) {
  const root = document.getElementById('section-bar');
  if (!root || !rail) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.innerHTML = `<span class="section-bar-clip" aria-hidden="true"></span>${SECTIONS.map(
    ({ id, label }) => `<button type="button" class="section-bar-item" data-go="${id}">${label}</button>`
  ).join('')}`;
  root.hidden = false;
  const clip = root.querySelector('.section-bar-clip');
  const items = [...root.querySelectorAll('.section-bar-item')];

  const marks = new Map();
  const layersOpen = new Set(); // View Alls and viewers: their own controls sit down here
  let isOut = true;
  let current = null;
  let jumpingTo = null; // the section a tap is on its way to
  let turnY = 0;        // where the scroll last changed direction
  let lastY = 0;
  let wantsOut = true;  // what the scroll direction asks for, before anything covers it

  // --------------------------------------------------------------------------
  // The red block. Its two edges travel on different curves, the leading one first, so
  // it stretches across to the next section and gathers itself there.
  // --------------------------------------------------------------------------
  const edge = { left: 0, right: 100 }; // % clipped off each side of the full-width block
  const drawClip = () => { clip.style.clipPath = `inset(0 ${edge.right}% 0 ${edge.left}%)`; };
  drawClip();

  function setCurrent(id) {
    if (id === current) return;
    const from = SECTIONS.findIndex((s) => s.id === current);
    const to = SECTIONS.findIndex((s) => s.id === id);
    current = id;
    items.forEach((item, i) => {
      if (i === to) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    });

    const share = 100 / SECTIONS.length;
    gsap.killTweensOf(edge);
    if (to < 0) {
      // Back in the hero: it folds up where it stands
      gsap.to(edge, { right: 100 - from * share, duration: reduceMotion ? 0 : 0.3, ease: 'power2.in', onUpdate: drawClip });
      return;
    }
    const left = to * share;
    const right = 100 - left - share;
    if (from < 0) Object.assign(edge, { left, right: 100 - left }); // opens from its own left edge
    const goesRight = to > from;
    const lead = { duration: reduceMotion ? 0 : 0.4, ease: 'expo.out' };
    const trail = { duration: reduceMotion ? 0 : 0.6, ease: 'power3.inOut' };
    gsap.to(edge, { left, ...(goesRight ? trail : lead), onUpdate: drawClip });
    gsap.to(edge, { right, ...(goesRight ? lead : trail), onUpdate: drawClip });
  }

  function sectionAt(y) {
    const line = y + window.innerHeight * LEAD;
    let found = null;
    let foundY = -Infinity;
    SECTIONS.forEach(({ id, from }) => {
      const start = marks.get(from);
      if (start <= line && start > foundY) { found = id; foundY = start; }
    });
    return found;
  }

  // --------------------------------------------------------------------------
  // In and out
  // --------------------------------------------------------------------------
  function sync() {
    // The keyboard would push the bar up over the form
    const isTyping = document.activeElement?.matches(FIELDS);
    const next = wantsOut && !layersOpen.size && !isTyping;
    if (next === isOut) return;
    isOut = next;
    root.classList.toggle('is-away', !isOut);
    root.inert = !isOut;
  }

  function onScroll() {
    // iOS bounces past both ends, which would read as a change of direction
    const y = gsap.utils.clamp(0, lenis.limit, lenis.scroll);
    // A tap's own glide: the bar stays under the thumb and the block goes straight to
    // where the page is heading, not through every section on the way
    if (jumpingTo && lenis.isScrolling !== 'smooth') jumpingTo = null;
    if (jumpingTo) {
      turnY = lastY = y;
      return;
    }

    if ((y - lastY) * (lastY - turnY) < 0) turnY = lastY;
    lastY = y;
    const travelled = y - turnY;
    if (y <= TOP || y >= (marks.get('end') ?? Infinity)) wantsOut = true;
    else if (travelled > DOWN_AFTER) wantsOut = false;
    else if (travelled < -UP_AFTER) wantsOut = true;
    setCurrent(sectionAt(y));
    sync();
  }
  lenis.on('scroll', onScroll);

  window.addEventListener('scrollMarks', ({ detail }) => {
    detail.marks.forEach(({ id, y }) => marks.set(id, y));
    if (!jumpingTo) setCurrent(sectionAt(lenis.scroll));
  });

  const trackLayer = ({ type, detail: { isOpen, id } }) => {
    const key = `${type}:${id}`;
    if (isOpen) layersOpen.add(key);
    else layersOpen.delete(key);
    sync();
  };
  window.addEventListener('viewAllStateChange', trackLayer);
  window.addEventListener('detailStateChange', trackLayer);

  document.addEventListener('focusin', sync);
  // activeElement is still the body between two fields, hence the wait
  document.addEventListener('focusout', () => setTimeout(sync));

  root.addEventListener('click', (e) => {
    const item = e.target.closest('.section-bar-item');
    if (!item) return;
    rail.goToSection(item.dataset.go);
    // Already there, or reduced motion: there is no glide to wait for
    jumpingTo = lenis.isScrolling === 'smooth' ? item.dataset.go : null;
    if (jumpingTo) setCurrent(jumpingTo);
  });

  return {
    // The cue comes to the bar (seat), so the bar never moves for it
    setRaised() {},
    isInUse: () => false,
    box: () => null,
    // px the bar covers at the bottom of the screen: the cue's line rests on its top edge
    seat: () => (isOut ? root.offsetHeight : 0)
  };
}
