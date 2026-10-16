// The liquid logo over the slate's portrait: an intro (the mark, then its two trails
// shooting out to the photo's corners) played once per visit, then the seamless loop.
// Najah renders both from one After Effects comp so the intro's last frame is the
// loop's first; swapping the two is therefore invisible, and needs no crossfade.
//
// About has two copies of the slate (the in-flow one and the wipe's fixed copy), so
// the logo is one state shared by every copy: only the copy on screen plays, and a
// copy taking over picks up the phase and the frame of the one it replaces.
//
// Markup per copy: .about-logo-frame[data-logo-phase] > video.about-logo-intro
// + video.about-logo-loop, each with a data-media-key. CSS shows the video matching
// data-logo-phase; until the intro starts, its poster (the bare mark) is what shows.
import { mediaUrl } from '../../shared/media/video-playback.js';

export function createLiquidLogo({ reduceMotion = false } = {}) {
  // waiting → intro → loop. Reduced motion skips straight to the loop, which then
  // never plays: its poster is the finished logo.
  let phase = reduceMotion ? 'loop' : 'waiting';
  const copies = [];
  let active = null; // the copy on screen and playing
  let last = null;   // the copy that played most recently, to hand its frame over
  let paused = false; // About's pause control: hold the current frame

  const videoOf = (copy) => (phase === 'loop' ? copy.loop : copy.intro);

  function paint() {
    const shown = phase === 'loop' ? 'loop' : 'intro';
    copies.forEach(({ frame }) => { frame.dataset.logoPhase = shown; });
  }

  function play(copy) {
    if (reduceMotion || paused || phase === 'waiting') return;
    videoOf(copy).play().catch(() => {});
  }

  function pauseAll() {
    copies.forEach(({ intro, loop }) => { intro.pause(); loop.pause(); });
  }

  // Ended holds the intro's last frame, which the loop's poster and first frame
  // repeat exactly, so the loop can take over before it has decoded anything
  function onIntroEnded(copy) {
    if (copy !== active || phase !== 'intro') return;
    phase = 'loop';
    paint();
    copy.loop.currentTime = 0;
    play(copy);
  }

  return {
    // A frame's src is set as an attribute, so a later cloneNode carries it
    // (LEARNED: cloneNode copies attributes, not properties)
    add(frame) {
      const copy = {
        frame,
        intro: frame.querySelector('.about-logo-intro'),
        loop: frame.querySelector('.about-logo-loop'),
      };
      [copy.intro, copy.loop].forEach((video) => {
        if (!video.getAttribute('src')) video.setAttribute('src', mediaUrl(video.dataset.mediaKey));
      });
      copy.intro.addEventListener('ended', () => onIntroEnded(copy));
      copies.push(copy);
      paint();
    },

    // This copy is on screen: it plays, everything else stops
    show(frame) {
      const copy = copies.find((c) => c.frame === frame);
      if (!copy || copy === active) return;
      const from = active || last;
      pauseAll();
      if (from && from !== copy && phase !== 'waiting' && videoOf(from).readyState > 0) {
        videoOf(copy).currentTime = videoOf(from).currentTime;
      }
      active = copy;
      play(copy);
    },

    hide(frame) {
      const copy = copies.find((c) => c.frame === frame);
      if (!copy) return;
      copy.intro.pause();
      copy.loop.pause();
      if (copy === active) {
        last = copy;
        active = null;
      }
    },

    // The mark is on screen: run the intro, once. The loop is fetched now so it's
    // ready when the intro (about a second) ends.
    reveal() {
      if (phase !== 'waiting') return;
      phase = 'intro';
      copies.forEach(({ loop }) => loop.setAttribute('preload', 'auto'));
      if (active) play(active);
    },

    // Paused holds whichever frame is showing; resuming plays on from it. A reveal
    // while paused still moves to the intro, which then waits on its first frame.
    setPaused(on) {
      paused = on;
      if (on) pauseAll();
      else if (active) play(active);
    },
  };
}
