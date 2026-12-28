// Works on phones and tablets (PLAN.md 13.4): the featured videos run down the page,
// each with its credit; the one being looked at plays its silent loop. Then a row of
// vertical reels to swipe, and the button to All Works. Desktop has the carousel
// (videos.js) instead.
//   in:   heroFlight, scrollMarks (hero's), detailStateChange, viewAllStateChange
//   out:  open-video-detail, scrollMarks (owner `videos`: a stop per film and the reels)
import { projects, reelIds, formatDuration } from '../../shared/content/projects.js';
import { observeProjectVideos, playPreview, stopPreview } from '../../shared/media/video-playback.js';
import { createVideoTile, onTileSelect, openVideoDetail } from './video-tile.js';
import { buildWorksArrival } from './works-arrival.js';

// The height on screen, from the top, where a film counts as the one being looked at.
// Above the middle: where the first film lands under the title, and the eye reads.
const EYE_LINE = 0.4;
const SEEN = 0.6;      // share of a film that must be on screen before it plays
const LANDED = 0.999;  // of the flight: a scroll can come to rest a fraction of a pixel short of its end
const DWELL_MS = 200;  // a film flicked past never starts downloading

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Tiles and captions are siblings, not wrapped in pairs: a closing detail view looks for
// the video it paged to among the opening tile's siblings (detail-overlay.js, findTile)
function buildFilms(featured) {
  const list = el('div', 'film-list');
  const tiles = featured.map((project, i) => {
    const tile = createVideoTile(project, { lazy: i > 1 });
    tile.tabIndex = 0;
    const caption = el('div', 'film-caption');
    caption.append(
      el('h3', 'film-title', project.title),
      el('p', 'film-meta', [project.role, formatDuration(project.durationSec)].filter(Boolean).join(' · '))
    );
    list.append(tile, caption);
    return tile;
  });
  onTileSelect(list, (tile) => openVideoDetail(tile));
  return { list, tiles };
}

function buildReels(reels) {
  const block = el('div', 'reels');
  const row = el('div', 'reels-row');
  reels.forEach((project) => {
    // One tall frame, so the single poster: the three-frame strip is for 16:9 tiles
    const tile = createVideoTile(project, { lazy: true, strip: false });
    tile.tabIndex = 0;
    const name = el('span', 'reel-name', project.title);
    name.setAttribute('aria-hidden', 'true'); // the tile's label already says it
    row.append(tile, name);
  });
  const ids = reels.map(({ id }) => id);
  onTileSelect(row, (tile) => openVideoDetail(tile, ids));
  block.append(el('h3', 'reels-title', 'Reels'), row);
  return block;
}

export function initVideosMobile(lenis) {
  const section = document.getElementById('videos');
  const featured = projects.filter(p => p.featured).slice(0, 5);
  if (!section || !featured.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const { list, tiles } = buildFilms(featured);
  const reels = reelIds.map(id => projects.find(p => p.id === id)).filter(Boolean);
  const reelsBlock = reels.length ? buildReels(reels) : null;
  section.querySelector('.carousel-wrapper').replaceWith(list);
  section.querySelector('.carousel-caption').remove();
  if (reelsBlock) section.append(reelsBlock);

  // The same button the desktop keeps beside the title, under the thumb once the
  // videos have been seen. Moved, not copied: All Works listens on this element.
  const viewAll = document.getElementById('view-all-btn');
  viewAll.querySelector('.btn-text').textContent = `All ${projects.length} works`;
  section.append(viewAll);

  // Fetches nothing by itself; frees a film's loop once it has left the screen
  observeProjectVideos(section, { prime: 'hover' });

  // ── Arrival: the camera lands on the first film ─────────────────
  // Everything fades in from the top of the screen down (Najah, 2026-12-28): the title,
  // the film the camera lands on, its credit, then each film and credit below it.
  const header = section.querySelector('.video-header');
  const [firstTile, firstCaption, ...below] = list.children;
  let flight = 0;
  let arrival = null;
  function rebuildArrival() {
    arrival?.revert();
    arrival = buildWorksArrival({
      section,
      shot: firstTile,
      shotCentre: () => firstTile.offsetTop + firstTile.offsetHeight / 2,
      shotIn: 0.52,
      landed: 0.86, // early, so what sits under it has time to follow in turn
      settle: (tl) => {
        // As soon as the clouds are thin enough to read through
        tl.fromTo(header, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'sine.inOut' }, 0.45);
        tl.fromTo(firstCaption, { opacity: 0 }, { opacity: 1, duration: 0.08, ease: 'sine.inOut' }, 0.76);
        // The rest come up from below, where the page goes on. power2.out, like the
        // hero's leaving UI: they answer the scroll at once and ease into place.
        // Only what the screen shows on landing, plus room for a toolbar sliding away.
        const next = below.filter((item) => item.offsetTop < window.innerHeight * 1.2);
        if (next.length) {
          tl.fromTo(next, { y: () => window.innerHeight * 0.06, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.09, ease: 'power2.out', stagger: { amount: 0.09 } }, 0.82);
        }
      },
      calm: reduceMotion.matches
    });
    arrival.progress(flight);
  }
  rebuildArrival();
  reduceMotion.addEventListener('change', rebuildArrival);
  // Not for a toolbar showing or hiding, which only changes the height
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    rebuildArrival();
  });

  // ── The film being looked at plays, and only that one ───────────
  const layersOpen = new Set(); // viewers and View Alls: nothing plays underneath
  let rolling = null;
  let candidate = null;
  let dwell = null;

  function filmInView() {
    if (flight < LANDED || layersOpen.size) return null;
    const eye = window.innerHeight * EYE_LINE;
    let best = null;
    let bestDistance = Infinity;
    tiles.forEach((tile) => {
      const { top, bottom, height } = tile.getBoundingClientRect();
      const seen = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
      const distance = Math.abs((top + bottom) / 2 - eye);
      if (seen >= height * SEEN && distance < bestDistance) { best = tile; bestDistance = distance; }
    });
    return best;
  }

  function roll(tile) {
    if (tile === rolling) return;
    const video = rolling?.querySelector('video[data-preview-src]');
    if (video) stopPreview(video);
    rolling?.classList.remove('is-rolling');
    rolling = tile;
    const next = rolling?.querySelector('video[data-preview-src]');
    if (!next) return;
    rolling.classList.add('is-rolling');
    playPreview(next);
  }

  function syncRolling() {
    const next = filmInView();
    if (next === candidate) return;
    candidate = next;
    clearTimeout(dwell);
    // Leaving stops at once; arriving waits to see that the visitor stays
    if (!candidate) roll(null);
    else dwell = setTimeout(() => roll(candidate), DWELL_MS);
  }
  lenis.on('scroll', syncRolling);
  window.addEventListener('heroFlight', (e) => {
    flight = e.detail.progress;
    arrival.progress(flight);
    syncRolling();
  });

  const trackLayer = ({ type, detail: { isOpen, id } }) => {
    const key = `${type}:${id}`;
    if (isOpen) {
      layersOpen.add(key);
      syncRolling();
      return;
    }
    layersOpen.delete(key);
    // On close the video flies home first (0.8s) and is handed back to its tile
    setTimeout(syncRolling, 1000);
  };
  window.addEventListener('detailStateChange', trackLayer);
  window.addEventListener('viewAllStateChange', trackLayer);

  // ── Stops for the scroll cue ────────────────────────────────────
  // Works is several screens long here, so SCROLL goes film by film, then to the reels.
  // Counted from where the hero lets go of the page (the section's top is then at the
  // screen's top), not from rects: mid-flight the section is pinned and they'd be wrong.
  window.addEventListener('scrollMarks', ({ detail }) => {
    if (detail.owner !== 'hero') return;
    const top = detail.marks.find(({ id }) => id === 'works-hold-end').y;
    const eye = window.innerHeight * EYE_LINE;
    const marks = tiles.slice(1).map((tile, i) => ({
      id: `works-film-${i + 2}`,
      y: top + tile.offsetTop + tile.offsetHeight / 2 - eye
    }));
    if (reelsBlock) {
      // The whole block mid-screen, or its title at the top if it's taller than that
      const spare = Math.max(0, window.innerHeight - reelsBlock.offsetHeight) / 2;
      marks.push({ id: 'works-reels', y: top + reelsBlock.offsetTop - spare });
    }
    window.dispatchEvent(new CustomEvent('scrollMarks', { detail: { owner: 'videos', marks } }));
  });
}
