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
import { stripPosterUrl } from '../content/projects.js';

// Long enough to cover the View All pan coasting a tile out and back, short
// enough that a closed overlay's videos are gone before the next section loads.
const UNLOAD_DELAY_MS = 4000;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const unloadTimers = new WeakMap();

// Tiles are cloned for the View All grid, so everything is set as attributes
// (LEARNED: cloneNode copies attributes, not properties). Listeners would be
// lost too, which is why every handler below is delegated.
// `strip: false` for the detail view's own copies, which show the single frame.
// `lazy: true` for All Works, whose templates are made at load but shown only
// when it opens: the browser fetches a lazy image only near the viewport, and a
// detached template's never, so the hero isn't sharing the connection with ~70
// posters (PLAN 10.14). The attribute is cloned with the tile, so the grid's
// clones stay lazy too.
export function createProjectMedia(project, { strip = true, lazy = false } = {}) {
  const media = document.createElement('div');
  media.className = 'video-placeholder project-media';

  // A vertical project's three-frame strip sits under the poster, which hides
  // while it's there (project-media.css). The detail view parks it in the tile
  // when it flies the media out, so only the middle frame leaves (parkStrip).
  const stripUrl = strip ? stripPosterUrl(project) : null;
  if (stripUrl) {
    const wrap = document.createElement('div');
    wrap.className = 'project-strip';
    const img = document.createElement('img');
    if (lazy) img.setAttribute('loading', 'lazy');
    img.setAttribute('src', stripUrl);
    img.setAttribute('alt', '');
    img.setAttribute('decoding', 'async');
    img.setAttribute('draggable', 'false');
    wrap.appendChild(img);
    media.appendChild(wrap);
  }

  if (project.posterUrl) {
    const poster = document.createElement('img');
    poster.className = 'project-media-poster';
    if (lazy) poster.setAttribute('loading', 'lazy');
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

// While a vertical tile's media is in the detail view (or a copy is landing on
// it), its strip waits in the tile with the middle third emptied: the frame
// that flew out was the middle one. The tile must be a positioned box (every
// video tile is). Returns the strip, or null when the media has none.
export function parkStrip(media, tile) {
  const strip = media.querySelector(':scope > .project-strip');
  if (!strip) return null;
  strip.classList.add('is-parked');
  tile.prepend(strip);
  return strip;
}

// Back under the poster, so it hides the poster again
export function unparkStrip(strip, media) {
  if (!strip) return;
  strip.classList.remove('is-parked');
  media.prepend(strip);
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

  // A finger doesn't hover: a tap fires pointerover just before the click that
  // opens the detail view, which would start a loop download for nothing. On a
  // phone the carousel plays its centre tile instead (playPreview).
  container.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const video = videoOf(e);
    if (video) playPreview(video);
  });

  container.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch') return;
    const video = videoOf(e);
    if (video) stopPreview(video);
  });
}

// The tile's silent loop, from wherever it is primed. For hover, and for the
// mobile carousel, which plays whichever tile is centred.
export function playPreview(video) {
  if (reduceMotion.matches || isFull(video) || !video.dataset.previewSrc) return;
  cancelUnload(video);
  setSource(video, video.dataset.previewSrc, 'auto');
  playMuted(video);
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
// the overlay had already started it, from where a mid-play switch left off.
// It doesn't switch down again in this opening.
document.addEventListener('error', (e) => {
  const video = e.target;
  if (!(video instanceof HTMLVideoElement) || !isFull(video)) return;
  const fallback = video.dataset.fullFallback;
  if (fallback) {
    delete video.dataset.fullFallback;
    video.dataset.noSlowCut = '';
    const started = video.controls;
    const at = Number(video.dataset.resumeAt || 0);
    delete video.dataset.resumeAt;
    setSource(video, fallback, 'auto');
    resumeAt(video, at, started);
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

// Mid-play stalls. A connection Chrome doesn't rate as slow (weak hotel or café
// Wi-Fi) can still starve the 1080p cut, so once a full cut has played, a stall
// lasting STALL_SWITCH_MS, or a second stall within STALL_WINDOW_MS of one that
// lasted STALL_MIN_MS, moves it to the 720p cut at the same moment (Najah,
// 2026-11-03). The first buffer, the waits after a seek and blips too short to
// see don't count. Once per opening; the 720p cut never switches back up.
const STALL_SWITCH_MS = 2000;
const STALL_WINDOW_MS = 30000;
const STALL_MIN_MS = 500;
const stalls = new WeakMap(); // video → { timer, since, last }

function clearStall(video) {
  clearTimeout(stalls.get(video)?.timer);
  stalls.delete(video);
}

const onFullCut = (video) => isFull(video) && video.getAttribute('src') === video.dataset.fullSrc
  && !('noSlowCut' in video.dataset) && slowCutOf(video.dataset.fullSrc);

document.addEventListener('playing', (e) => {
  const video = e.target;
  if (!(video instanceof HTMLVideoElement) || !isFull(video)) return;
  video.dataset.fullPlayed = '';
  const stall = stalls.get(video);
  if (!stall?.since) return;
  clearTimeout(stall.timer);
  // A stall that ended: remembered for the second-stall rule only if it was long enough to notice
  if (performance.now() - stall.since >= STALL_MIN_MS) stall.last = stall.since;
  stall.since = null;
}, true);

document.addEventListener('waiting', (e) => {
  const video = e.target;
  if (!(video instanceof HTMLVideoElement) || video.seeking) return;
  if (!('fullPlayed' in video.dataset) || !onFullCut(video)) return;
  const stall = stalls.get(video) || {};
  const now = performance.now();
  if (stall.last && now - stall.last < STALL_WINDOW_MS) return switchToSlowCut(video);
  stall.since ??= now;
  clearTimeout(stall.timer);
  // Still short of data after the wait: a real stall, not a hiccup
  stall.timer = setTimeout(() => {
    if (onFullCut(video) && !video.paused && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) switchToSlowCut(video);
  }, STALL_SWITCH_MS);
  stalls.set(video, stall);
}, true);

function switchToSlowCut(video) {
  clearStall(video);
  const at = video.currentTime;
  const playing = !video.paused;
  video.dataset.fullFallback = video.dataset.fullSrc;
  video.dataset.resumeAt = at;
  setSource(video, slowCutOf(video.dataset.fullSrc), 'auto');
  resumeAt(video, at, playing);
}

// After a source swap: back to the same moment, playing if it was. The poster
// covers the frame until it moves again ('emptied' / 'playing' above).
function resumeAt(video, at, play) {
  if (at > 0) {
    video.addEventListener('loadedmetadata', () => { video.currentTime = at; }, { once: true });
  }
  // Only an autoplay refusal falls back to muted: a play() aborted by a failed
  // source (a missing 720p cut, which the error listener replaces) must not mute
  if (play) video.play().catch((err) => { if (err.name === 'NotAllowedError') playMuted(video); });
}

// Detail overlay, as the flight starts: switch to the full cut. The poster
// covers the frame while it buffers, so the source changes before the flight
// lands rather than after.
export function loadFullCut(video) {
  cancelUnload(video);
  clearMediaOffline(video.parentElement);
  video.dataset.playback = 'full';
  video.pause();
  video.loop = false;
  clearStall(video);
  delete video.dataset.fullPlayed;
  delete video.dataset.noSlowCut;
  delete video.dataset.resumeAt;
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
  delete video.dataset.fullPlayed;
  delete video.dataset.noSlowCut;
  delete video.dataset.resumeAt;
  clearStall(video);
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
