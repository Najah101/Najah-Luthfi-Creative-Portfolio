// All Works on phones and tablets (PLAN.md 13.5): a page that scrolls, every video once,
// in its own shape with its name under it. Desktop has the draggable wall (view-all.js).
//   out:  open-video-detail, viewAllStateChange (through gallery-page.js)
import gsap from 'gsap';
import { projects } from '../../shared/content/projects.js';
import { observeProjectVideos } from '../../shared/media/video-playback.js';
import { createGalleryPage } from '../../shared/components/gallery-page.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { bindFilterPills } from '../../shared/components/filter-pill.js';
import { createBackStep } from '../../shared/layout/back-button.js';
import { arrangeWorks } from './arrange-works.js';
import { createVideoTile, onTileSelect, openVideoDetail } from './video-tile.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const REEL = 9 / 16;
const ratioOf = (project) => (project.aspect === '9:16' ? REEL : 16 / 9);
const REEL_WIDTH = 270;   // px a reel is happiest at; decides how many share a row
const REEL_HEIGHT = 0.85; // of the screen, at most: a reel is always seen whole

const ORDERS = [
  { label: 'Default', key: 'none', dir: 'none' },
  { label: 'Newest', key: 'year', dir: 'desc' },
  { label: 'Oldest', key: 'year', dir: 'asc' },
  { label: 'Shortest', key: 'duration', dir: 'asc' },
  { label: 'Longest', key: 'duration', dir: 'desc' },
];
const ORIENTATIONS = [
  { label: 'All', aspect: 'default' },
  { label: 'Horizontal', aspect: '16:9' },
  { label: 'Vertical', aspect: '9:16' },
];

// At least two reels to a row, on any phone
function reelsPerRow() {
  const tallest = window.innerHeight * REEL_HEIGHT * REEL;
  return Math.max(2, Math.round(window.innerWidth / REEL_WIDTH), Math.ceil(window.innerWidth / tallest));
}

// Rows of one height each, films and reels side by side in their own shapes: a row is
// full once its shapes add up to `perRow` reels. With only two to a row (a phone held
// upright) a reel beside a film would be a sliver, so there each shape keeps to its own
// rows. A row sits where its first video falls in the order, so a reel keeps its place
// and the next reel moves up beside it.
function packRows(list, perRow) {
  const full = perRow * REEL;
  const rows = [];
  const filling = new Map();
  list.forEach((project) => {
    const key = perRow > 2 ? 'mixed' : project.aspect;
    let row = filling.get(key);
    if (!row) {
      row = { items: [], sum: 0 };
      rows.push(row);
      filling.set(key, row);
    }
    row.items.push(project);
    row.sum += ratioOf(project);
    if (row.sum >= full - 0.001) filling.delete(key);
  });
  // One that never filled goes last, where its gap reads as the end of the list, at the
  // size it would have in a full row
  const short = [...filling.values()];
  return [...rows.filter((row) => !short.includes(row)), ...short.map((row) => ({ ...row, sum: full }))];
}

export function initViewAllMobile(lenis) {
  const root = document.getElementById('view-all-works');
  const opener = document.getElementById('view-all-btn');
  if (!root || !opener) return;

  const list = document.createElement('div');
  list.className = 'works-list';
  const end = document.createElement('p');
  end.className = 'gallery-end';
  end.setAttribute('role', 'status');
  const scroller = document.createElement('div');
  scroller.append(list, end);

  // ── Tiles: one per project, made on the first open, then reordered ──
  const tiles = new Map();
  function tileFor(project) {
    let tile = tiles.get(project.id);
    if (tile) return tile;
    tile = createVideoTile(project, { lazy: true, strip: false });
    tile.tabIndex = 0;
    // Inside the tile, hung below its box: a closing detail view flies to the tile's
    // own box, and looks for it among the opening tile's siblings (detail-overlay.js)
    const name = document.createElement('span');
    name.className = 'work-name';
    name.setAttribute('aria-hidden', 'true'); // the tile's label already says it
    name.textContent = project.title;
    tile.append(name);
    observeProjectVideos(tile, { prime: 'hover' });
    tiles.set(project.id, tile);
    return tile;
  }

  let categories = new Set();
  let order = ORDERS[0];
  let orientation = ORIENTATIONS[0];
  let shownIds = [];
  let perRow = 0; // 0 = nothing built yet

  function build() {
    perRow = reelsPerRow();
    const rows = packRows(arrangeWorks(projects, { categories, aspect: orientation.aspect, sort: order }), perRow);
    const placed = rows.flatMap(({ items, sum }) => items.map((project) => {
      const tile = tileFor(project);
      tile.style.setProperty('--share', ratioOf(project) / sum);
      tile.style.setProperty('--gaps', items.length - 1);
      return tile;
    }));
    // The order on screen, which pairing reels can shift from the sort's
    shownIds = placed.map((tile) => tile.dataset.projectId);
    list.replaceChildren(...placed);
    end.textContent = placed.length === projects.length
      ? `All ${projects.length} works` : `${placed.length} of ${projects.length} works`;
    end.hidden = !placed.length;
    if (placed.length) emptyNote.hide();
    else emptyNote.show();
  }

  onTileSelect(list, (tile) => {
    page.settle();
    openVideoDetail(tile, shownIds);
  });

  // ── Header: the pills, and one Sort button for order and orientation ──
  const pillRow = root.querySelector('.filter-pills');
  pillRow.className = 'filter-pills';
  pillRow.querySelector('.filter-clear').remove(); // the All pill does its job here
  const allPill = document.createElement('button');
  allPill.className = 'filter-pill active';
  allPill.dataset.filter = 'all';
  allPill.textContent = 'All';
  pillRow.prepend(allPill);

  const sortBtn = document.createElement('button');
  sortBtn.type = 'button';
  sortBtn.className = 'works-sort';
  sortBtn.textContent = 'Sort';

  const panel = document.createElement('div');
  panel.className = 'works-sort-panel';
  panel.id = 'works-sort-panel';
  panel.hidden = true;
  sortBtn.setAttribute('aria-controls', panel.id);

  const page = createGalleryPage(root, {
    id: 'works',
    label: 'All works',
    lenis,
    opener,
    header: [root.querySelector('.view-all-title'), pillRow, sortBtn],
    scroller,
    // The picture wipes in; its name, below the box, would be cut off by a clip on the tile
    reveals: () => [...list.querySelectorAll('.video-placeholder')],
  });
  root.querySelector('.gallery-header').append(panel);

  const refresh = () => page.swap(build);
  const filters = bindFilterPills(pillRow, {
    items: projects,
    onChange: (active) => { categories = active; refresh(); },
  });

  // One row of choices, one of them on
  function choiceRow(title, choices, pick) {
    const row = document.createElement('div');
    row.className = 'works-sort-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', title);
    const label = document.createElement('span');
    label.className = 'works-sort-label';
    label.textContent = title;
    const buttons = choices.map((choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'works-sort-choice';
      button.textContent = choice.label;
      button.addEventListener('click', () => {
        closePanel();
        if (button.getAttribute('aria-pressed') === 'true') return;
        show(choice);
        pick(choice);
        syncSortBtn();
        refresh();
      });
      return button;
    });
    const show = (choice) => buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', choices[i] === choice);
    });
    show(choices[0]);
    row.append(label, ...buttons);
    panel.append(row);
    return show;
  }
  const showOrder = choiceRow('Order', ORDERS, (choice) => { order = choice; });
  const showOrientation = choiceRow('Orientation', ORIENTATIONS, (choice) => { orientation = choice; });

  // A red dot on Sort while it's changing what the list shows
  function syncSortBtn() {
    const set = [order !== ORDERS[0] && order.label, orientation !== ORIENTATIONS[0] && orientation.label].filter(Boolean);
    sortBtn.classList.toggle('is-set', set.length > 0);
    sortBtn.setAttribute('aria-label', ['Sort', ...set].join(', '));
  }

  const panelBack = createBackStep(() => closePanel());
  function openPanel() {
    panel.hidden = false;
    sortBtn.setAttribute('aria-expanded', 'true');
    panelBack.open();
    gsap.killTweensOf(panel);
    // Drops out from under the header: quick, it's a tool, not a scene
    if (reduceMotion.matches) gsap.set(panel, { clipPath: 'inset(0% 0% 0% 0%)' });
    else gsap.fromTo(panel, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'power4.out' });
  }
  function closePanel() {
    if (sortBtn.getAttribute('aria-expanded') !== 'true') return;
    sortBtn.setAttribute('aria-expanded', 'false');
    panelBack.close();
    if (panel.contains(document.activeElement)) sortBtn.focus({ preventScroll: true });
    gsap.killTweensOf(panel);
    const hide = () => { panel.hidden = true; };
    if (reduceMotion.matches) hide();
    else gsap.to(panel, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.2, ease: 'power2.in', onComplete: hide });
  }
  sortBtn.setAttribute('aria-expanded', 'false');
  syncSortBtn();
  sortBtn.addEventListener('click', () => (sortBtn.getAttribute('aria-expanded') === 'true' ? closePanel() : openPanel()));
  // A tap anywhere else puts the panel away and does nothing more, so it can't open a video
  root.addEventListener('click', (e) => {
    if (sortBtn.getAttribute('aria-expanded') !== 'true' || e.target === sortBtn || panel.contains(e.target)) return;
    closePanel();
    if (scroller.contains(e.target)) e.stopPropagation();
  }, true);
  // Before the page's own Escape (capture), which skips a press already handled
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || sortBtn.getAttribute('aria-expanded') !== 'true') return;
    e.preventDefault();
    closePanel();
  }, true);

  const emptyNote = createEmptyNote(root, {
    text: 'No takes match',
    action: 'Show all',
    onAction: () => {
      order = ORDERS[0];
      orientation = ORIENTATIONS[0];
      showOrder(order);
      showOrientation(orientation);
      syncSortBtn();
      filters.reset();
      categories = new Set();
      refresh();
    },
  });

  // ── Built as it first opens, not at page load ──
  window.addEventListener('viewAllStateChange', ({ detail }) => {
    if (detail.id !== 'works') return;
    if (!detail.isOpen) closePanel();
    else if (!perRow) build();
  });
  // A turned phone fits another number to a row
  window.addEventListener('resize', () => {
    if (perRow && reelsPerRow() !== perRow) { page.settle(); build(); }
  });

  // The scroll rail's closer (GEMINI.md contract): an open video goes first
  let isVideoOpen = false;
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.id === 'video') isVideoOpen = e.detail.isOpen;
  });
  window.closeViewAll = () => (isVideoOpen ? window.closeDetailOverlay() : page.close());
}
