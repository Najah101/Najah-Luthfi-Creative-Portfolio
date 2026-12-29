// The liquid logo over the slate's portrait: an intro (the mark, then its two trails
// shooting out to the photo's corners) played once per visit, then the seamless loop.
// Najah renders both from one After Effects comp so the intro's last frame is the
// loop's first; swapping the two is therefore invisible, and needs no crossfade.
//
// About has two copies of the slate (the in-flow one and the wipe's fixed copy), but
// only one pair of videos: they move into whichever copy is on screen. A second pair
// would have to load and seek to catch up at every handover, showing its poster or a
// stale frame meanwhile (the cut Najah saw when the wipe landed). Moving a playing
// video within one task keeps it playing, on the same frame, with its buffer.
//
// Markup per copy: .about-logo-frame[data-logo-phase] > video.about-logo-intro
// + video.about-logo-loop, each with a data-media-key and data-poster. The first copy
// added keeps its videos; later copies (clones) have theirs removed. CSS shows the
// video matching data-logo-phase; until the intro starts, its poster (the bare mark)
// is what shows.
//
// Najah renders the logo on black; `npm run media:logo` turns the black into alpha
// (VP9 WebMs and WebP posters). Safari can't decode VP9 alpha, and every iOS browser is
// Safari underneath. It used to get an MP4 on black with an SVG filter keying the black
// out live, but on Najah's phone that hid the portrait in Safari and the logo in Vivaldi
// (2026-12-29), so Safari and phones get the finished logo as a still, with its alpha
// in the picture and nothing live to fail.
import { mediaUrl } from '../../shared/media/media-url.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';

const playsAlphaWebm = () => !isMobileLayout()
  && navigator.vendor !== 'Apple Computer, Inc.'
  && document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';

export function createLiquidLogo({ reduceMotion = false } = {}) {
  // waiting → intro → loop. Reduced motion skips straight to the loop, which then
  // never plays: its poster is the finished logo.
  let phase = reduceMotion ? 'loop' : 'waiting';
  // In add order, which is stacking order: the wipe's copy is added after the in-flow
  // slate and covers it, so while both are on screen the later one hosts the videos
  const frames = [];
  const onScreen = new Set();
  let intro = null;
  let loop = null;
  let paused = false; // About's pause control: hold the current frame
  let still = !playsAlphaWebm();

  function paint() {
    const shown = phase === 'loop' ? 'loop' : 'intro';
    frames.forEach((frame) => { frame.dataset.logoPhase = shown; });
  }

  // Poster and src are set here, not in the markup, so a browser that gets the still
  // fetches neither video. With preload="none" a src downloads nothing until needed.
  function applySource() {
    [intro, loop].forEach((video) => {
      video.setAttribute('poster', video.dataset.poster);
      video.setAttribute('src', mediaUrl(video.dataset.mediaKey));
    });
  }

  // The loop's first frame, in place of the videos
  function placeStill(frame) {
    const img = document.createElement('img');
    img.className = 'about-logo';
    img.alt = ''; // the frame carries the label
    img.src = loop.dataset.poster;
    frame.replaceChildren(img);
  }

  function update() {
    if (still) return;
    const host = frames.findLast((frame) => onScreen.has(frame));
    if (host && intro.parentNode !== host) host.append(loop, intro);
    const playing = host && !reduceMotion && !paused && phase !== 'waiting'
      ? (phase === 'loop' ? loop : intro)
      : null;
    [intro, loop].forEach((video) => {
      if (video === playing) video.play().catch(() => {});
      else video.pause();
    });
  }

  // Ended holds the intro's last frame, which the loop's poster and first frame
  // repeat exactly, so the loop can take over before it has decoded anything
  function onIntroEnded() {
    if (phase !== 'intro') return;
    phase = 'loop';
    paint();
    loop.currentTime = 0;
    update();
  }

  return {
    add(frame) {
      frames.push(frame);
      if (intro) {
        frame.querySelectorAll('video').forEach((video) => video.remove());
      } else {
        intro = frame.querySelector('.about-logo-intro');
        loop = frame.querySelector('.about-logo-loop');
        if (!still) {
          applySource();
          intro.addEventListener('ended', onIntroEnded);
          // A WebM that won't load leaves the still rather than a hole
          [intro, loop].forEach((video) => video.addEventListener('error', () => {
            if (still) return;
            still = true;
            frames.forEach(placeStill);
          }));
        }
      }
      if (still) placeStill(frame);
      paint();
    },

    // The intro is fetched as soon as a copy is seen, so it's ready by the reveal
    show(frame) {
      onScreen.add(frame);
      if (phase === 'waiting' && !still) intro.setAttribute('preload', 'auto');
      update();
    },

    hide(frame) {
      onScreen.delete(frame);
      update();
    },

    // The mark is on screen: run the intro, once. The loop is fetched now so it's
    // ready when the intro (about a second) ends.
    reveal() {
      if (phase !== 'waiting') return;
      phase = 'intro';
      if (!still) loop.setAttribute('preload', 'auto');
      update();
    },

    // Paused holds whichever frame is showing; resuming plays on from it. A reveal
    // while paused still moves to the intro, which then waits on its first frame.
    setPaused(on) {
      paused = on;
      update();
    },
  };
}
