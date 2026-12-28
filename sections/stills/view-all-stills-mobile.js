// All Stills on phones and tablets (PLAN.md 13.5): a page that scrolls, every still once,
// cropped to 3:4; a tap opens the whole photo. Desktop has the wall (view-all-stills.js).
//   out:  viewAllStateChange (through gallery-page.js), and the stills viewer
import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { createGalleryPage } from '../../shared/components/gallery-page.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { bindFilterPills } from '../../shared/components/filter-pill.js';
import { watchFailedStills } from '../../shared/components/media-offline.js';
import { openStill } from './still-viewer.js';

function createTile(still) {
  // A real button: the phone's own tap, focus and Enter
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'stills-page-tile';
  tile.dataset.stillId = still.id; // the viewer opens it by this
  tile.setAttribute('aria-label', `Open ${still.alt || 'still'}`);
  const img = document.createElement('img');
  img.loading = 'lazy'; // before src, or it fetches at once
  img.decoding = 'async';
  img.alt = still.alt || 'STILL';
  img.draggable = false;
  img.src = stillUrl(still, 'sm');
  tile.append(img);
  return tile;
}

export function initViewAllStillsMobile(lenis) {
  const root = document.getElementById('view-all-stills');
  const opener = document.getElementById('view-all-stills-btn');
  if (!root || !opener) return;

  const list = document.createElement('div');
  list.className = 'stills-page-list';
  const end = document.createElement('p');
  end.className = 'gallery-end';
  end.setAttribute('role', 'status');
  const scroller = document.createElement('div');
  scroller.append(list, end);
  watchFailedStills(list, '.stills-page-tile');

  // Shuffled once a visit, as on the wall: the categories mix (GEMINI.md contract)
  const shuffled = gsap.utils.shuffle([...stills]);
  const tiles = new Map();
  let shown = [];
  let categories = new Set();

  function build() {
    shown = shuffled.filter((still) => !categories.size || still.categories.some((c) => categories.has(c)));
    list.replaceChildren(...shown.map((still) => {
      if (!tiles.has(still.id)) tiles.set(still.id, createTile(still));
      return tiles.get(still.id);
    }));
    end.textContent = shown.length === stills.length
      ? `All ${stills.length} stills` : `${shown.length} of ${stills.length} stills`;
    end.hidden = !shown.length;
    if (shown.length) emptyNote.hide();
    else emptyNote.show();
  }

  const pillRow = root.querySelector('.filter-pills');
  pillRow.className = 'filter-pills';

  const page = createGalleryPage(root, {
    id: 'stills',
    label: 'All stills',
    lenis,
    opener,
    header: [root.querySelector('.view-all-title'), pillRow],
    scroller,
    reveals: () => [...list.children],
  });

  const filters = bindFilterPills(pillRow, {
    items: stills,
    onChange: (active) => { categories = active; page.swap(build); },
  });
  const emptyNote = createEmptyNote(root, {
    text: 'No frames match',
    action: 'Show all',
    onAction: () => { filters.reset(); categories = new Set(); page.swap(build); },
  });

  list.addEventListener('click', (e) => {
    const tile = e.target.closest('.stills-page-tile');
    if (!tile) return;
    page.settle();
    openStill(tile, { ids: shown.map(({ id }) => id), scope: list });
  });

  // Built as it first opens, not at page load
  window.addEventListener('viewAllStateChange', ({ detail }) => {
    if (detail.id === 'stills' && detail.isOpen && !tiles.size) build();
  });

  // The scroll rail's closer (GEMINI.md contract)
  window.closeViewAllStills = page.close;
}
