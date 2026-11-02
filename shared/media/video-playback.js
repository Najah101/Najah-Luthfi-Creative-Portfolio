// Project video tiles and the rules for when they load and play. Shared by the
// videos carousel, the View All grid and the detail overlay so all three behave
// the same.
//
// A tile is a poster until hovered, then plays its short muted preview loop.
// While on screen the loop is primed (metadata only) so a hover starts at once
// (unless the container opts into hover-only priming, see observeProjectVideos);
// off screen it drops its source after a grace period, freeing the decoder and
// buffer without refetching on a quick pan back. The detail overlay swaps the
// same element to the full cut with sound, then hands it back on close.
//
// Markup: div.video-placeholder.project-media > img.project-media-poster + video.
// The poster is an <img> under the video, not the video's poster attribute, so
// the loop can crossfade in (`.is-playing`, see the CSS beside each section).
import { showMediaOffline, clearMediaOffline } from '../components/media-offline.js';
import { mediaUrl } from './media-url.js';

// Long enough to cover the View All pan coasting a tile out and back, short
// enough that a closed overlay's videos are gone before the next section loads.
const UNLOAD_DELAY_MS = 4000;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const unloadTimers = new WeakMap();

// Tiles are cloned for the View All grid, so everything is set as attributes
// (LEARNED: cloneNode copies attributes, not properties). Listeners would be
// lost too, which is why every handler below is delegated.
export function createProjectMedia(project) {
  const media = document.createElement('div');
  media.className = 'video-placeholder project-media';

  if (project.posterUrl) {
    const poster = document.createElement('img');
    poster.className = 'project-media-poster';
    poster.setAttribute('src', project.posterUrl);
    poster.setAttribute('alt', '');
    poster.setAttribute('decoding', 'async');
    poster.setAttribute('draggable', 'false');
    media.appendChild(poster);
  }

  const video = document.createElement('video');
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'none');
  video.setAttribute('aria-label', project.title);
  // Only when supplied: dataset turns null into the string "null", which would be
  // fetched. Without data-preview-src the tile is never primed or hovered, so it
  // rests on its poster.
  const previewSrc = mediaUrl(project.previewUrl || project.videoUrl);
  const fullSrc = mediaUrl(project.videoUrl);
  if (previewSrc) video.dataset.previewSrc = previewSrc;
  if (fullSrc) video.dataset.fullSrc = fullSrc;
  media.appendChild(video);
  return media;
}

const isFull = (video) => video.dataset.playback === 'full';

function cancelUnload(video) {
  clearTimeout(unloadTimers.get(video));
  unloadTimers.delete(video);
}

function unload(video) {
  cancelUnload(video);
  if (!video.hasAttribute('src')) return;
  video.pause();
  // Removing src alone keeps the decoder and buffer; load() resets the
  // element to empty, which releases them ('emptied' brings the poster back).
  video.removeAttribute('src');
  video.load();
}

function setSource(video, src, preload) {
  if (!src) return; // nothing supplied yet; an empty src would fetch the page itself
  video.preload = preload;
  if (video.getAttribute('src') !== src) video.src = src;
}

// On screen: fetch only the header and first frames, so a hover plays at once.
// Under reduced motion hover never plays, so nothing is fetched.
function prime(video) {
  cancelUnload(video);
  if (!reduceMotion.matches) setSource(video, video.dataset.previewSrc, 'metadata');
}

function scheduleUnload(video) {
  video.pause();
  if (!unloadTimers.has(video)) {
    unloadTimers.set(video, setTimeout(() => {
      unloadTimers.delete(video);
      whenUnheld(video, () => unload(video));
    }, UNLOAD_DELAY_MS));
  }
}

// Setting or dropping a source builds or tears down a decoder on the main
// thread, tens of ms: a dropped frame if it lands mid-slide, which it does,
// since a slide is exactly what carries tiles across the screen edge. A
// container that moves its tiles holds that work for the move; each video's
// latest pending change runs once it's released.
const holds = new Set();
const pending = new Map(); // video → its latest held change

function whenUnheld(video, run) {
  for (const root of holds) {
    if (root.contains(video)) { pending.set(video, run); return; }
  }
  run();
}

export function holdVideoLoading(root) {
  holds.add(root);
}

export function resumeVideoLoading(root) {
  holds.delete(root);
  for (const [video, run] of pending) {
    if (!root.contains(video)) continue;
    pending.delete(video);
    run();
  }
}

function playMuted(video) {
  // The property, not just the attribute: a muted attribute added after
  // createElement doesn't mute, and unmuted autoplay is blocked.
  video.muted = true;
  // A refused play (battery saver, autoplay off) just leaves the poster up.
  video.play().catch(() => {});
}

// Root is the viewport with no margin: the closed View All sits just below
// the fold, so any bottom margin would prime its first row unseen.
// Transformed and overflow-clipped ancestors (carousel, pan canvas) are
// accounted for by the observer itself.
function applyVisibility(video, visible) {
  if (isFull(video)) return;
  if (!visible) scheduleUnload(video);
  else if (video.dataset.prime === 'hover') cancelUnload(video);
  else prime(video);
}

const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    whenUnheld(target, () => applyVisibility(target, isIntersecting));
  }
});

const projectVideosIn = (root) => root.querySelectorAll('video[data-preview-src]');

// prime 'hover': fetch nothing until the tile is hovered (bindHoverPreview
// loads it then), but still unload it once it leaves the screen. For the View
// All pan, where a fling sweeps dozens of tiles past that nobody hovers.
export function observeProjectVideos(root, { prime: primeOn = 'visible' } = {}) {
  projectVideosIn(root).forEach(video => {
    if (primeOn === 'hover') video.dataset.prime = 'hover';
    observer.observe(video);
  });
}

// For tiles leaving the DOM: stop watching them and free their media now.
export function releaseProjectVideos(root) {
  projectVideosIn(root).forEach(video => {
    observer.unobserve(video);
    unload(video);
  });
}

// One pair of delegated listeners per container covers every tile in it,
// including grid clones made later. pointerover/out bubble, and relatedTarget
// filters out moves between a tile's own children.
export function bindHoverPreview(container, itemSelector) {
  const videoOf = (e) => {
    const item = e.target.closest(itemSelector);
    if (!item || item.contains(e.relatedTarget)) return null;
    const video = item.querySelector('video[data-preview-src]');
    return video && !isFull(video) ? video : null;
  };

  container.addEventListener('pointerover', (e) => {
    const video = videoOf(e);
    if (!video || reduceMotion.matches) return;
    setSource(video, video.dataset.previewSrc, 'auto');
    playMuted(video);
  });

  container.addEventListener('pointerout', (e) => {
    const video = videoOf(e);
    if (video) stopPreview(video);
  });
}

// Back to the loop's first frame (the default poster frame) and fade the
// poster back over it, so the tile settles on its still. Also for a tile
// that moves out from under a still pointer (carousel slide), where no
// pointerout fires.
export function stopPreview(video) {
  if (isFull(video)) return;
  video.pause();
  video.currentTime = 0;
  video.parentElement.classList.remove('is-playing');
}

// Media events don't bubble but they do capture, so one document listener
// sees every tile, clones included. The poster stays up until a frame is
// actually moving, so a slow buffer never shows black.
document.addEventListener('playing', (e) => {
  if (e.target.dataset?.previewSrc) e.target.parentElement.classList.add('is-playing');
}, true);
document.addEventListener('emptied', (e) => {
  if (e.target.dataset?.previewSrc) e.target.parentElement.classList.remove('is-playing');
}, true);

// A full cut that fails to load (missing file, R2 unreachable) leaves the
// poster up, which reads as a frozen video, so the frame says MEDIA OFFLINE
// over it. A failed preview just stays on its poster, which is the tile's
// resting look anyway.
// A missing 720p cut isn't offline: the 1080p one takes over, and plays on if
// the overlay had already started it.
document.addEventListener('error', (e) => {
  const video = e.target;
  if (!(video instanceof HTMLVideoElement) || !isFull(video)) return;
  const fallback = video.dataset.fullFallback;
  if (fallback) {
    delete video.dataset.fullFallback;
    const started = video.controls;
    setSource(video, fallback, 'auto');
    if (started) video.play().catch(() => playMuted(video));
    return;
  }
  video.controls = false;
  showMediaOffline(video.parentElement);
}, true);

// The browser's own read of the connection (Chromium; elsewhere unknown, so
// 1080p): Save-Data, or a connection it rates 3G or worse. Not `downlink`: on a
// line that streams the 1080p cut smoothly Chrome estimated 1.7 Mbps (2026-11-02),
// so any Mbps threshold would serve 720p to most desktops. Not the perf tier
// either: that measures graphics, and any GPU decodes 1080p H.264.
const SLOW_CONNECTIONS = ['slow-2g', '2g', '3g'];
function wantsSlowCut() {
  const connection = navigator.connection;
  return Boolean(connection && (connection.saveData || SLOW_CONNECTIONS.includes(connection.effectiveType)));
}

// <id>-720.mp4 beside <id>.mp4 (GEMINI.md, Project): a naming convention, so
// projects.js needs no field for it
const slowCutOf = (src) => (/\.mp4$/.test(src) ? src.replace(/\.mp4$/, '-720.mp4') : null);

// Detail overlay, as the flight starts: switch to the full cut. The poster
// covers the frame while it buffers, so the source changes before the flight
// lands rather than after.
export function loadFullCut(video) {
  cancelUnload(video);
  clearMediaOffline(video.parentElement);
  video.dataset.playback = 'full';
  video.pause();
  video.loop = false;
  const full = video.dataset.fullSrc;
  const slow = full && wantsSlowCut() ? slowCutOf(full) : null;
  if (slow) video.dataset.fullFallback = full;
  else delete video.dataset.fullFallback;
  setSource(video, slow || full, 'auto');
}

// Detail overlay, once landed: sound on. The click that opened it counts as
// the user gesture; if the browser still refuses, play muted with controls up.
export function playFullCut(video) {
  if (video.error) return; // Already failed: no controls over a dead file
  video.controls = true;
  video.muted = false;
  video.play().catch(() => playMuted(video));
}

// Detail overlay, once the element is back in its tile.
export function returnToPreview(video) {
  video.controls = false;
  clearMediaOffline(video.parentElement);
  video.loop = true;
  delete video.dataset.playback;
  delete video.dataset.fullFallback;
  // By what's loaded, not by comparing the two URLs: a tile whose loop is its
  // full cut may have played the 720p one here
  if (video.getAttribute('src') !== video.dataset.previewSrc) unload(video);
  else {
    video.pause();
    video.currentTime = 0;
    video.parentElement.classList.remove('is-playing');
  }
  // Observing again fires a fresh entry, so the tile re-primes only if it's
  // actually on screen where it landed.
  observer.unobserve(video);
  observer.observe(video);
}

// Turning reduced motion on mid-visit stops every preview where it stands.
reduceMotion.addEventListener('change', () => {
  document.querySelectorAll('video[data-preview-src]').forEach(video => {
    if (isFull(video)) return;
    if (reduceMotion.matches) unload(video);
    else { observer.unobserve(video); observer.observe(video); }
  });
});
