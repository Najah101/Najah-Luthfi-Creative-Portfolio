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
// (WebP posters, and the video twice). Desktop Chromium and Firefox play a VP9 WebM with
// its own alpha. Safari can't, and every iOS browser is Safari underneath, so Safari and
// phones get the same frames as colour over alpha, put together on a canvas
// (stacked-video.js): there the two canvases stand where the two videos would.
// Never an SVG filter on a live video again: one keyed the black out here until
// 2026-12-29, when Najah's phone lost the portrait in Safari and the logo in Vivaldi.
// If the video can't load, draw or play (Low Power Mode refuses it), and under reduced
// motion there, the finished logo stands as a still.
import { mediaUrl } from '../../shared/media/media-url.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { createStackedVideo } from './stacked-video.js';
// With the site, not on R2: WebGL can only read a same-origin video (GEMINI.md, Stack)
import stackedIntro from '../../resources/logo/liquid-logo-intro-stacked.mp4';
import stackedLoop from '../../resources/logo/liquid-logo-stacked.mp4';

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
  let intro = null; // the two <video>s that play
  let loop = null;
  let layers = []; // what's painted for them, [loop, intro]: themselves, or their canvases
  let stillSrc = '';
  let loopReady = false; // it has a frame to show, so it can take the intro's place
  let paused = false; // About's pause control: hold the current frame
  const stacked = !playsAlphaWebm();
  let still = stacked && reduceMotion;

  function paint() {
    const shown = phase === 'loop' && (loopReady || still) ? 'loop' : 'intro';
    frames.forEach((frame) => { frame.dataset.logoPhase = shown; });
  }

  // Poster and src are set here, not in the markup, so a browser fetches only the pair
  // it will show. With preload="none" a src downloads nothing until needed.
  function useAlphaVideos() {
    [intro, loop].forEach((video) => {
      video.setAttribute('poster', video.dataset.poster);
      video.setAttribute('src', mediaUrl(video.dataset.mediaKey));
    });
    layers = [loop, intro];
    loopReady = true; // its poster is that frame
  }

  // The markup's videos give their place to two canvases. The videos behind those stay
  // out of the frames, unseen behind the page: only the canvases move between copies.
  function useStackedVideos(frame) {
    const introLayer = createStackedVideo({
      src: stackedIntro, poster: intro.dataset.poster, className: intro.className,
      onWrong: fallBackToStill,
    });
    const loopLayer = introLayer && createStackedVideo({
      src: stackedLoop, poster: loop.dataset.poster, className: loop.className, loop: true,
      onWrong: fallBackToStill,
      onFirstFrame: () => { loopReady = true; paint(); },
    });
    if (!loopLayer) {
      still = true;
      return;
    }
    intro = introLayer.video;
    loop = loopLayer.video;
    layers = [loopLayer.canvas, introLayer.canvas];
    frame.replaceChildren(...layers);
    document.body.append(intro, loop);
  }

  function placeStill(frame) {
    const img = document.createElement('img');
    img.className = 'about-logo';
    img.alt = ''; // the frame carries the label
    img.src = stillSrc;
    frame.replaceChildren(img);
  }

  function fallBackToStill() {
    if (still) return;
    still = true;
    [intro, loop].forEach((video) => video.pause());
    frames.forEach(placeStill);
    paint();
  }

  function update() {
    if (still) return;
    const host = frames.findLast((frame) => onScreen.has(frame));
    if (host && layers[0].parentNode !== host) host.append(...layers);
    const playing = host && !reduceMotion && !paused && phase !== 'waiting'
      ? (phase === 'loop' ? loop : intro)
      : null;
    [intro, loop].forEach((video) => {
      // A pause() during loading rejects too (AbortError); only a refusal matters
      if (video === playing) video.play().catch((e) => { if (stacked && e.name === 'NotAllowedError') fallBackToStill(); });
      else video.pause();
    });
  }

  // Ended holds the intro's last frame, which the loop's poster and first frame
  // repeat exactly, so the loop can take over before it has decoded anything. On a
  // canvas the intro's last frame holds until the loop has drawn one (loopReady): the
  // poster there is a CSS background, which may not be decoded yet.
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
        frame.replaceChildren();
      } else {
        intro = frame.querySelector('.about-logo-intro');
        loop = frame.querySelector('.about-logo-loop');
        stillSrc = loop.dataset.poster;
        if (stacked && !still) useStackedVideos(frame);
        else if (!stacked) useAlphaVideos();
        if (!still) {
          intro.addEventListener('ended', onIntroEnded);
          [intro, loop].forEach((video) => video.addEventListener('error', fallBackToStill));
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
