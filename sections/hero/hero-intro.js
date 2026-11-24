import gsap from 'gsap';
import { createFullscreenShader } from '../../shared/effects/fullscreen-shader.js';

// --------------------------------------------------------------------------
// Najah's logo intro, the first visit of each session (PLAN.md Phase 9)
// --------------------------------------------------------------------------
// A 2 s After Effects comp: solid until frame 41, then the logo's stroke opens
// into a band that grows until the hero shows through the whole frame. Browsers
// have no see-through video that plays everywhere, so the file carries its
// alpha as a grey picture under the colour (scripts/media.mjs encodeIntro) and
// a fragment shader puts the two back together.
//
// The inline script in index.html's <head> decides whether it plays (no
// sessionStorage mark, no reduced motion; ?intro forces it) and sets
// html[data-intro], whose black cover (hero.css) hides everything, the nav
// included, from the first paint. Removing the attribute lifts the cover.
//
// The <video> is in the markup (#hero), so the browser loads and decodes it
// while the page parses. Created from here, it waited on the bundle, and at 6×
// CPU the page's init then held the main thread for seconds before the video
// could get ready. Its file ships with the site (fingerprinted, cached for
// good), not from R2: WebGL can't read a cross-origin video's pixels without
// CORS headers, which the media domain doesn't send.

const FPS = 30;
// Najah's transition start, 0:00:01:11: the first frame with any transparency.
// The intro holds on the frame before it until the hero has decoded, so the
// hole never opens onto a half-loaded sky.
const TRANSITION_FRAME = 41;
const HOLD_TIME = (TRANSITION_FRAME - 1) / FPS;
const TRANSITION_TIME = TRANSITION_FRAME / FPS;
// A video that still can't play this long after the hero is ready is skipped,
// and the hero's own fade from black takes over: the intro may delay the
// reveal by its own length, not by a slow load on top
const LATE_GRACE_MS = 1000;
// Once playing, a stalled decode must not hold the page behind the cover
const STALL_TIMEOUT_MS = 2500;
// The last frame still has a sliver of glow on the right edge: faded out over
// about two frames rather than cut, so it doesn't blink off
const EXIT_FADE = 0.08;

// index.html's head script reads the same key
const INTRO_SEEN_KEY = 'intro-seen';

// The video is 1920×2176: colour in rows 0–1079, alpha (as grey) in rows
// 1088–2167. uCover crops it like object-fit: cover. A row is sampled half a
// texel inside its band, so linear filtering never mixes in the gap's black.
const FRAGMENT = `
uniform sampler2D uVideo;
uniform vec2 uCover;

const float H = 2176.0;
const float BAND = 1080.0;
const float ALPHA_TOP = 1088.0;

void main() {
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  // Rows counted from the top of the band (vUv.y = 1 is the top of the screen)
  float row = clamp((1.0 - uv.y) * BAND, 0.5, BAND - 0.5);
  vec3 colour = texture2D(uVideo, vec2(uv.x, 1.0 - row / H)).rgb;
  float alpha = texture2D(uVideo, vec2(uv.x, 1.0 - (ALPHA_TOP + row) / H)).r;
  // The context is premultiplied; the file's colour is straight
  gl_FragColor = vec4(colour * alpha, alpha);
}
`;

const VIDEO_ASPECT = 16 / 9;
function coverScale() {
  const screen = window.innerWidth / window.innerHeight;
  return screen > VIDEO_ASPECT ? [1, VIDEO_ASPECT / screen] : [screen / VIDEO_ASPECT, 1];
}

function rememberSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Storage blocked: it plays again on the next load, which is all that's lost
  }
}

// Stops the download (if still going) and frees the decoder
function discard(video) {
  video.removeAttribute('src');
  video.load();
  video.remove();
}

// Plays the intro over the hero. Resolves true at the moment the transition
// starts (the hero's curtain can go, the intro now reveals it), or false if it
// isn't playing this time, so the hero runs its own fade from black once
// `heroReady` settles. Scroll is locked while the intro covers the page.
export function playIntro(heroReady, lenis) {
  const root = document.documentElement;
  const video = document.querySelector('.hero-intro-source');
  if (!video) return Promise.resolve(false);
  if (!root.hasAttribute('data-intro')) {
    discard(video);
    return Promise.resolve(false);
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-intro';
  canvas.setAttribute('aria-hidden', 'true');
  // 1×: the video is 1080p, so a sharper backing store would only upscale it twice
  const fx = createFullscreenShader(canvas, {
    fragment: FRAGMENT,
    uniforms: { uCover: coverScale() },
    textures: { uVideo: video },
    maxPixelRatio: 1,
  });

  return new Promise((resolve) => {
    let started = false;
    let settled = false;
    let heroIsReady = false;
    let tornDown = false;
    let stallTimer = null;
    let exitTimer = null;

    const onResize = () => {
      fx.resize();
      fx.set('uCover', coverScale());
      fx.render();
    };

    function lift() {
      root.removeAttribute('data-intro');
      lenis.start();
    }

    function finish(revealed) {
      if (settled) return;
      settled = true;
      clearTimeout(stallTimer);
      resolve(revealed);
    }

    function teardown() {
      if (tornDown) return;
      tornDown = true;
      clearTimeout(stallTimer);
      clearTimeout(exitTimer);
      window.removeEventListener('resize', onResize);
      canvas.remove();
      fx.destroy();
      discard(video); // out of the DOM, which also ends the frame loop below
    }

    function fadeOut() {
      if (!tornDown) gsap.to(canvas, { opacity: 0, duration: EXIT_FADE, ease: 'none', onComplete: teardown });
    }

    // Anything goes wrong before the reveal: back to the hero's fade from black
    function abort() {
      teardown();
      lift();
      finish(false);
    }

    // From here the hero is uncovered. If the rest of the video stalls, the
    // canvas fades anyway a second after it should have ended, rather than
    // leaving a frozen band over the page.
    function startTransition() {
      if (settled) return;
      lift();
      finish(true);
      exitTimer = setTimeout(fadeOut, ((video.duration || 2) - TRANSITION_TIME) * 1000 + 1000);
    }

    // The stall watch runs only while the video should be moving, not during
    // the hold, where it waits on the hero on purpose
    function watchStall() {
      clearTimeout(stallTimer);
      if (!settled) stallTimer = setTimeout(abort, STALL_TIMEOUT_MS);
    }

    function onFrame(mediaTime) {
      fx.render();
      if (settled) return;
      if (mediaTime >= TRANSITION_TIME - 0.5 / FPS) startTransition();
      else if (mediaTime >= HOLD_TIME - 0.5 / FPS && !heroIsReady) {
        video.pause();
        clearTimeout(stallTimer);
      } else watchStall();
    }

    function start() {
      if (started || settled) return;
      started = true;
      video.play().then(() => {
        rememberSeen();
        watchStall();
      }, abort);
    }

    if (!fx.supported) {
      abort();
      return;
    }

    lenis.stop();
    document.body.append(canvas);
    window.addEventListener('resize', onResize);
    fx.resize();

    // requestVideoFrameCallback runs once per new video frame with its exact
    // time; without it (older Firefox), the ticker draws every display frame
    // and reads currentTime, which can lag a frame behind.
    // Both stop once teardown takes the video out of the DOM
    if ('requestVideoFrameCallback' in video) {
      const loop = (_now, meta) => {
        onFrame(meta.mediaTime);
        if (video.isConnected) video.requestVideoFrameCallback(loop);
      };
      video.requestVideoFrameCallback(loop);
    } else {
      const tick = () => {
        if (!video.isConnected) gsap.ticker.remove(tick);
        else onFrame(video.currentTime);
      };
      gsap.ticker.add(tick);
    }

    // It has been loading since the parser reached it, so it may be ready already
    if (video.error) {
      abort();
      return;
    }
    video.addEventListener('error', abort, { once: true });
    if (video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) start();
    else video.addEventListener('canplaythrough', start, { once: true });

    heroReady.then(() => {
      heroIsReady = true;
      if (!started) {
        setTimeout(() => { if (!started) abort(); }, LATE_GRACE_MS);
      } else if (!settled && video.paused) {
        // Held before the transition: go on
        video.play().catch(abort);
        watchStall();
      }
    });

    video.addEventListener('ended', () => {
      startTransition(); // in case a frame callback was skipped
      fadeOut();
    }, { once: true });
  });
}
