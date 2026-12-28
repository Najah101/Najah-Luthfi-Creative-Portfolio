import gsap from 'gsap';
import { resetCursorHover } from '../cursor/cursor.js';
import { isMobileLayout } from '../layout/layout-mode.js';
import { createBackStep } from '../layout/back-button.js';
import { contactLinks } from '../content/contact-links.js';

// ============================================================================
// Directory: a floating logo | Directory bar at the bottom centre. It arrives
// once the hero fly-through has cleared the clouds (the top nav has left by
// then) and leaves again in the hero. Directory unfolds a tile grid upward out
// of the bar.
//
// Every jump goes through the scroll rail, so a section or View All opened here
// lands exactly where the rail would put it (overlays closed first, parent
// section before its View All).
//   in:   scrollMarks { owner: 'hero', marks: [works] }  (the show point)
//         scrollMarks { owner: 'about', marks: [end] }   (the hide point: the end has the top nav)
//   uses: rail.goToSection(id), rail.openViewAll(id)
//   returns { setRaised, isInUse, box } for the scroll cue, which it makes room for
// ============================================================================

// Share of the fly-through scrolled before the bar arrives. By 0.8 the cloud
// layers have scaled off screen and the hero is most of the way through its fade.
const SHOW_AT = 0.8;

// px the bar lifts while the scroll cue's line and word are under it. Enough for
// the word and the blob to pass below; much more would reach the Works caption (1440×810)
// and the Experience table (1280×650).
const RAISE = 32;

const GLYPHS = {
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.9"/><circle cx="17.1" cy="6.9" r="0.4"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M8.2 10.6V16.6M8.2 7.6v.01M11.6 16.6v-6M11.6 13.1c0-1.6 1-2.6 2.4-2.6s2.2.9 2.2 2.6v3.5"/>'
};

// Array order is reading order: two wide tiles, then two rows of three
// Social addresses come from contact-links.js, written once for Contact,
// About's sign-off and here
const linkHref = (id) => contactLinks.find(link => link.id === id)?.href;

const TILES = [
  { label: 'Works', go: 'works', wide: true },
  { label: 'Stills', go: 'stills', wide: true },
  { label: 'All Works', viewAll: 'works' },
  { label: 'All Stills', viewAll: 'stills' },
  { label: 'Contact', go: 'contact' },
  { label: 'About', go: 'about' },
  { label: 'Instagram', href: linkHref('instagram'), glyph: 'instagram' },
  { label: 'LinkedIn', href: linkHref('linkedin'), glyph: 'linkedin' }
];

const ARROW = '<svg class="directory-tile-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 10.5l9-9M3.5 1.5h7v7"/></svg>';

// The shared line wipe: the same content twice, default and hover layer
// `still` keeps one layer: the bounce on hover without the wipe (the social icons)
const wipe = (content, { still = false } = {}) => {
  const layer = (cls) => `<span class="text-layer ${cls}">${content}</span>`;
  const layers = still ? layer('') : layer('layer-default') + layer('layer-hover');
  return `<span class="wipe-stage"><span class="scale-wrap">${layers}</span></span>`;
};

function tileMarkup(t) {
  const cls = `directory-cell directory-tile wipe-host${t.wide ? ' is-wide' : ''}${t.glyph ? ' is-icon' : ''}`;
  if (t.href) {
    const glyph = `<svg class="directory-glyph" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[t.glyph]}</svg>`;
    return `<a class="${cls}" href="${t.href}" target="_blank" rel="noopener noreferrer" aria-label="${t.label}" data-cursor="OPEN">${wipe(glyph, { still: true })}</a>`;
  }
  const action = t.go ? `data-go="${t.go}" data-cursor="GO"` : `data-view-all="${t.viewAll}" data-cursor="VIEW ALL"`;
  return `<button type="button" class="${cls}" ${action}>${wipe(`<span class="directory-tile-name">${t.label}</span>`)}${ARROW}</button>`;
}

export function initDirectory(lenis, rail) {
  const root = document.getElementById('directory');
  if (!root || !rail) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.innerHTML = `
    <div class="directory-grid" id="directory-grid">${TILES.map(tileMarkup).join('')}</div>
    <div class="directory-bar">
      <button type="button" class="directory-cell directory-home wipe-host" aria-label="Back to the top" data-cursor="HOME">
        ${wipe('<span class="directory-logo"></span>', { still: true })}
      </button>
      <button type="button" class="directory-cell directory-toggle wipe-host" aria-expanded="false" aria-controls="directory-grid" data-cursor="OPEN">
        ${wipe('<span class="directory-label">Directory</span>')}
        <span class="directory-icon" aria-hidden="true"><i></i><i></i></span>
      </button>
    </div>`;

  const grid = root.querySelector('.directory-grid');
  const tiles = [...grid.children];
  const toggle = root.querySelector('.directory-toggle');
  const [ruleA, ruleB] = root.querySelectorAll('.directory-icon i');

  let visible = false;
  let open = false;

  // Closed: two parallel rules. Open: they meet in the middle and cross.
  const RULE_GAP = 2; // px from the centre line to each rule (scaled with --directory-scale)
  gsap.set(ruleA, { y: -RULE_GAP });
  gsap.set(ruleB, { y: RULE_GAP });
  root.inert = true;
  grid.inert = true;
  // The root only holds the place; the two bar cells are what move. Parked below
  // the screen edge until shown.
  const cells = [...root.querySelectorAll('.directory-bar > .directory-cell')];
  const OFFSCREEN = 220; // yPercent: clears the cell plus its 1rem gap to the edge
  gsap.set(cells, { yPercent: reduceMotion ? 0 : OFFSCREEN, opacity: reduceMotion ? 0 : 1 });

  // --------------------------------------------------------------------------
  // Show / hide with scroll
  // --------------------------------------------------------------------------
  let showY = Infinity;
  let endY = Infinity;

  function setVisible(next) {
    if (next === visible) return;
    visible = next;
    root.inert = !next;
    if (!next) closeGrid();
    gsap.killTweensOf(cells);
    if (next) {
      gsap.set(root, { autoAlpha: 1 });
      // Logo first, Directory a beat behind: the duration is longer than the
      // stagger so the second is already rising as the first settles
      gsap.to(cells, reduceMotion
        ? { opacity: 1, duration: 0.3 }
        : { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.14 });
    } else {
      // Gone in the opposite order and quicker, so it never lingers over the hero
      const hide = () => gsap.set(root, { autoAlpha: 0 });
      gsap.to([...cells].reverse(), reduceMotion
        ? { opacity: 0, duration: 0.2, onComplete: hide }
        : { yPercent: OFFSCREEN, duration: 0.34, ease: 'power2.in', stagger: 0.07, onComplete: hide });
    }
  }

  // Phone: a viewer or a View All has its own controls along the bottom edge
  // (arrows, counter, drag hint), right where the bar floats, so the bar steps
  // out while one is open and comes back as it closes. Desktop keeps it: there
  // the overlays leave the bottom centre clear.
  const covering = new Set();
  const isCovered = () => isMobileLayout() && covering.size > 0;
  const onLayer = (e) => {
    const key = `${e.type}:${e.detail.id}`;
    if (e.detail.isOpen) covering.add(key);
    else covering.delete(key);
    update();
  };
  window.addEventListener('detailStateChange', onLayer);
  window.addEventListener('viewAllStateChange', onLayer);

  const update = () => setVisible(lenis.scroll >= showY && lenis.scroll < endY && !isCovered());
  lenis.on('scroll', update);
  window.addEventListener('scrollMarks', (e) => {
    const { owner, marks } = e.detail;
    if (owner === 'hero') {
      const works = marks.find(m => m.id === 'works');
      if (works) showY = works.y * SHOW_AT;
    } else if (owner === 'about') {
      const end = marks.find(m => m.id === 'end');
      if (end) endY = end.y;
    }
    update();
  });

  // --------------------------------------------------------------------------
  // Grid
  // --------------------------------------------------------------------------
  // Row by row from the bar up: a tile's delay is its row counted from the bottom
  function staggerByRow(each) {
    const tops = tiles.map(t => t.offsetTop);
    const rows = [...new Set(tops)].sort((a, b) => b - a);
    return (i) => rows.indexOf(tops[i]) * each;
  }

  const backStep = createBackStep(closeGrid);

  function openGrid() {
    if (open || !visible) return;
    open = true;
    backStep.open();
    toggle.setAttribute('aria-expanded', 'true');
    toggle.dataset.cursor = 'CLOSE';
    grid.inert = false;
    gsap.killTweensOf([grid, ...tiles]);
    gsap.set(grid, { visibility: 'visible' });

    gsap.to(ruleA, { y: 0, rotation: 45, duration: 0.45, ease: 'power3.inOut' });
    gsap.to(ruleB, { y: 0, rotation: -45, duration: 0.45, ease: 'power3.inOut' });

    if (reduceMotion) {
      gsap.fromTo(grid, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return;
    }
    // Each row is uncovered bottom-up, as if pushed out of the bar, the next
    // row starting while the one below is still settling
    const stagger = staggerByRow(0.09);
    gsap.fromTo(tiles,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.out', stagger });
    // Contents ride up a touch behind their tile's edge, so the label settles last
    gsap.fromTo(tiles.map(t => t.firstElementChild),
      { yPercent: 70 },
      { yPercent: 0, duration: 0.7, ease: 'power3.out', delay: 0.06, stagger });
  }

  function closeGrid() {
    if (!open) return;
    open = false;
    backStep.close();
    toggle.setAttribute('aria-expanded', 'false');
    toggle.dataset.cursor = 'OPEN';
    grid.inert = true;
    gsap.killTweensOf([grid, ...tiles]);

    gsap.to(ruleA, { y: -RULE_GAP, rotation: 0, duration: 0.35, ease: 'power2.inOut' });
    gsap.to(ruleB, { y: RULE_GAP, rotation: 0, duration: 0.35, ease: 'power2.inOut' });

    const hide = () => gsap.set(grid, { visibility: 'hidden' });
    if (reduceMotion) {
      gsap.to(grid, { opacity: 0, duration: 0.15, onComplete: hide });
      return;
    }
    // Every tile drops back into the bar at once, quicker than the open
    gsap.to(tiles, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.3, ease: 'power2.in', onComplete: hide });
  }

  toggle.addEventListener('click', () => (open ? closeGrid() : openGrid()));

  // Escape and a click outside close it, as every other overlay closes. A
  // viewer or View All opened over the grid (Enter on a page tile) keeps
  // Escape for itself, so one press closes only the top layer.
  const overlaysOpen = new Set();
  const trackOverlay = (e) => {
    if (e.detail.isOpen) overlaysOpen.add(e.detail.id);
    else overlaysOpen.delete(e.detail.id);
  };
  window.addEventListener('viewAllStateChange', trackOverlay);
  window.addEventListener('detailStateChange', trackOverlay);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open || overlaysOpen.size) return;
    const hadFocus = root.contains(document.activeElement);
    closeGrid();
    // The grid goes inert; focus inside it would drop to the body
    if (hadFocus) toggle.focus();
  });
  document.addEventListener('click', (e) => {
    if (open && !root.contains(e.target)) closeGrid();
  });

  root.querySelector('.directory-home').addEventListener('click', () => {
    closeGrid();
    rail.goToSection('home');
  });

  grid.addEventListener('click', (e) => {
    const tile = e.target.closest('.directory-tile');
    if (!tile) return;
    if (tile.dataset.go) rail.goToSection(tile.dataset.go);
    else if (tile.dataset.viewAll) rail.openViewAll(tile.dataset.viewAll);
    closeGrid();
    // The tile leaves from under a still pointer, so no mouseout clears the label
    resetCursorHover();
  });

  return {
    // Up with the line as it draws, on the bar's own arrival curve; down as quickly
    // as the line leaves (scroll-cue.css)
    setRaised(isUp) {
      gsap.to(root, {
        y: isUp ? -RAISE : 0,
        duration: reduceMotion ? 0 : isUp ? 0.8 : 0.3,
        ease: isUp ? 'expo.out' : 'power2.inOut',
        overwrite: 'auto'
      });
    },
    isInUse: () => open || (visible && root.matches(':hover')),
    // The bar's rect, or null while it's away
    box: () => (visible ? root.getBoundingClientRect() : null)
  };
}
