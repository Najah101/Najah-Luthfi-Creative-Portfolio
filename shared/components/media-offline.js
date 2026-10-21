// Media offline (media-offline.css): what a frame shows when its file fails
// to load. Shared by the video detail view (video-playback.js) and the
// stills row, View All and viewer, so every failure reads the same.
import './media-offline.css';

const FRAME_CHILD = ':scope > .media-offline';

// `blank`: nothing under it is worth showing (a failed still); a video keeps
// its poster dimmed underneath
export function showMediaOffline(frame, { blank = false } = {}) {
  if (frame.querySelector(FRAME_CHILD)) return;
  const el = document.createElement('div');
  el.className = blank ? 'media-offline is-blank' : 'media-offline';
  el.innerHTML = '<span class="media-offline-label">Media offline</span>';
  frame.appendChild(el);
}

export function clearMediaOffline(frame) {
  frame.querySelector(FRAME_CHILD)?.remove();
}

// One capture listener for every img under `root` (error doesn't bubble), so
// tiles built or cloned later are covered too. The tile still opens: the
// viewer tries the larger file.
export function watchFailedStills(root, frameSelector) {
  root.addEventListener('error', (e) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    const frame = e.target.closest(frameSelector);
    if (frame && root.contains(frame)) showMediaOffline(frame, { blank: true });
  }, true);
}
