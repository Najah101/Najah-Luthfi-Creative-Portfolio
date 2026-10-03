import gsap from 'gsap';
import { resetCursorHover } from '../cursor/cursor.js';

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
//   uses: rail.goToSection(id), rail.openViewAll(id)
// ============================================================================

// Share of the fly-through scrolled before the bar arrives. By 0.8 the cloud
// layers have scaled off screen and the hero is most of the way through its fade.
const SHOW_AT = 0.8;

const GLYPHS = {
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.9"/><circle cx="17.1" cy="6.9" r="0.4"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M8.2 10.6V16.6M8.2 7.6v.01M11.6 16.6v-6M11.6 13.1c0-1.6 1-2.6 2.4-2.6s2.2.9 2.2 2.6v3.5"/>'
};

// Array order is reading order: two wide tiles, then two rows of three
const TILES = [
  { label: 'Works', go: 'works', wide: true },
  { label: 'Stills', go: 'stills', wide: true },
  { label: 'All Works', viewAll: 'works' },
  { label: 'All Stills', viewAll: 'stills' },
  { label: 'Contact', go: 'contact' },
  { label: 'About', go: 'about' },
  { label: 'Instagram', href: 'https://www.instagram.com/najaahluthfi/', glyph: 'instagram' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/najahluthfi', glyph: 'linkedin' }
];

const ARROW = '<svg class="directory-tile-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 10.5l9-9M3.5 1.5h7v7"/></svg>';

// The shared line wipe: the same content twice, default and hover layer
const wipe = (content) => {
  const layer = (cls) => `<span class="text-layer ${cls}">${content}</span>`;
  return `<span class="wipe-stage"><span class="scale-wrap">${layer('layer-default')}${layer('layer-hover')}</span></span>`;
};

function tileMarkup(t) {
  const cls = `directory-cell directory-tile wipe-host${t.wide ? ' is-wide' : ''}${t.glyph ? ' is-icon' : ''}`;
  if (t.href) {
    const glyph = `<svg class="directory-glyph" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[t.glyph]}</svg>`;
    return `<a class="${cls}" href="${t.href}" target="_blank" rel="noopener noreferrer" aria-label="${t.label}" data-cursor="OPEN">${wipe(glyph)}</a>`;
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
        ${wipe('<span class="directory-logo"></span>')}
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
  const RULE_GAP = 3; // px from the centre line to each rule
  gsap.set(ruleA, { y: -RULE_GAP });
  gsap.set(ruleB, { y: RULE_GAP });
  root.inert = true;
  grid.inert = true;
  gsap.set(root, { autoAlpha: 0, yPercent: reduceMotion ? 0 : 160 });

  // --------------------------------------------------------------------------
  // Show / hide with scroll
  // --------------------------------------------------------------------------
  let showY = Infinity;

  function setVisible(next) {
    if (next === visible) return;
    visible = next;
    root.inert = !next;
    if (!next) closeGrid();
    gsap.killTweensOf(root);
    // Rises with a long settle; drops away quicker so it never lingers over the hero
    if (next) gsap.to(root, { autoAlpha: 1, yPercent: 0, duration: reduceMotion ? 0.3 : 0.9, ease: 'power4.out' });
    else gsap.to(root, { autoAlpha: 0, yPercent: reduceMotion ? 0 : 160, duration: reduceMotion ? 0.2 : 0.38, ease: 'power2.in' });
  }

  const update = () => setVisible(lenis.scroll >= showY);
  lenis.on('scroll', update);
  window.addEventListener('scrollMarks', (e) => {
    if (e.detail.owner !== 'hero') return;
    const works = e.detail.marks.find(m => m.id === 'works');
    if (!works) return;
    showY = works.y * SHOW_AT;
    update();
  });

  // --------------------------------------------------------------------------
  // Grid
  // --------------------------------------------------------------------------
  // Stagger by distance from the bar's centre, so the grid grows out of it:
  // the bottom row's middle first, the top corners last.
  function staggerFromBar(each, reverse) {
    const bar = root.getBoundingClientRect();
    const ox = bar.left + bar.width / 2;
    const oy = bar.top;
    const dist = tiles.map(t => {
      const r = t.getBoundingClientRect();
      return Math.hypot(r.left + r.width / 2 - ox, r.top + r.height / 2 - oy);
    });
    const order = [...dist].sort((a, b) => (reverse ? b - a : a - b));
    return (i) => order.indexOf(dist[i]) * each;
  }

  function openGrid() {
    if (open || !visible) return;
    open = true;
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
    // Each tile is uncovered bottom-up, as if pushed out of the bar
    gsap.fromTo(tiles,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.out', stagger: staggerFromBar(0.045) });
    // Contents ride up a touch behind their tile's edge, so the label settles last
    gsap.fromTo(tiles.map(t => t.firstElementChild),
      { yPercent: 70 },
      { yPercent: 0, duration: 0.7, ease: 'power3.out', delay: 0.06, stagger: staggerFromBar(0.045) });
  }

  function closeGrid() {
    if (!open) return;
    open = false;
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
    // Back down into the bar, far tiles first and faster than the open
    gsap.to(tiles, {
      clipPath: 'inset(100% 0% 0% 0%)', duration: 0.3, ease: 'power2.in',
      stagger: staggerFromBar(0.025, true), onComplete: hide
    });
  }

  toggle.addEventListener('click', () => (open ? closeGrid() : openGrid()));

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
}
