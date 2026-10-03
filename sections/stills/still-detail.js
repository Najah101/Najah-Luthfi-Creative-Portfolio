import { stills, stillUrl } from '../../shared/content/stills.js';

const byId = new Map(stills.map(still => [still.id, still]));

// Opens a stills tile (row or moodboard) in the shared detail overlay. Tiles
// show small files; the overlay flies the same <img> up to ~720px wide, so the
// lg file is fetched and decoded off-DOM first and swapped in only once it is
// ready: the tile's own pixels stay on screen until then, never a blank frame.
export function openStillDetail(item) {
  const still = byId.get(item.dataset.stillId);
  const img = item.querySelector('img');

  if (!item.dataset.title) item.dataset.title = still?.alt || 'STILL';
  if (!item.dataset.duration) item.dataset.duration = 'N/A';
  if (!item.dataset.categories) item.dataset.categories = still?.categories.join(',') || 'Stills';

  if (still && img && !img.dataset.sharp) {
    img.dataset.sharp = 'true';
    const large = new Image();
    large.src = stillUrl(still, 'lg');
    large.decode().then(() => { img.src = large.src; }, () => { delete img.dataset.sharp; });
  }

  window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item } }));
}
