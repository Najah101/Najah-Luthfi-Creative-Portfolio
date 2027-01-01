// A see-through video for browsers that can't play one (Safari has no VP9 alpha): the
// file carries colour in its top half and its alpha as grey below, and a shader puts
// the two back together on a canvas. The technique is the hero intro's
// (sections/hero/hero-intro.js); files come from `npm run media:logo`.
import gsap from 'gsap';
import { createFullscreenShader } from '../../shared/effects/fullscreen-shader.js';

// 960×720 per half, the alpha starting 16 rows under the colour so the two never share
// a compression block (scripts/media.mjs STACKED_LOGO, which these must match)
const WIDTH = 960;
const HEIGHT = 720;
const ALPHA_TOP = 736;
const FILE_HEIGHT = 1456;

const FRAGMENT = `
uniform sampler2D uVideo;
void main() {
  // Rows from the top of the half, kept half a texel inside it so the gap never bleeds in
  float row = clamp((1.0 - vUv.y) * ${HEIGHT}.0, 0.5, ${HEIGHT}.0 - 0.5);
  vec3 colour = texture2D(uVideo, vec2(vUv.x, 1.0 - row / ${FILE_HEIGHT}.0)).rgb;
  float alpha = texture2D(uVideo, vec2(vUv.x, 1.0 - (${ALPHA_TOP}.0 + row) / ${FILE_HEIGHT}.0)).r;
  gl_FragColor = vec4(colour * alpha, alpha); // the context is premultiplied
}
`;

// Whether the frame just drawn is a logo: something solid in a mostly see-through
// picture. Empty or filled edge to edge, the browser gave the shader the wrong pixels
// (both seen in WebKit, below). Read once, on the first frame.
function looksRight(canvas) {
  const gl = canvas.getContext('webgl');
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  gl.readPixels(0, 0, WIDTH, HEIGHT, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let solid = 0;
  let clear = 0;
  for (let i = 3; i < pixels.length; i += 64) { // every 16th pixel's alpha
    if (pixels[i] > 128) solid++;
    else if (pixels[i] < 16) clear++;
  }
  return solid > 0 && clear > solid;
}

// `poster` shows on the canvas until the first frame is drawn. `video` goes in
// the page (not in the canvas's parent). onWrong: the shader didn't get the picture.
// Returns null without WebGL.
export function createStackedVideo({ src, poster, className, loop = false, onFirstFrame, onWrong }) {
  const canvas = document.createElement('canvas');
  const video = document.createElement('video');
  const fx = createFullscreenShader(canvas, { fragment: FRAGMENT, textures: { uVideo: video } });
  if (!fx.supported) return null;

  // Sized once to the file; CSS fits it to the photo. fx.resize() is for full-screen canvases
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.background = `url("${poster}") center / 100% 100% no-repeat`;

  // WebKit can hand the shader only what the page shows of the video, so it's laid out
  // whole and unclipped, at opacity 0 (about.css): in a 1px box it gave one pixel
  video.className = 'about-logo-source';
  video.width = WIDTH;
  video.height = FILE_HEIGHT;
  video.setAttribute('aria-hidden', 'true');
  video.muted = true;
  video.playsInline = true;
  video.loop = loop;
  video.preload = 'none';
  video.src = src;

  let drawn = false;
  function draw() {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    fx.render();
    if (drawn) return;
    drawn = true;
    if (!looksRight(canvas)) {
      onWrong?.();
      return;
    }
    canvas.style.background = 'none'; // see-through, or the poster would show behind the frame
    onFirstFrame?.();
  }

  // Once per new video frame; browsers without the callback draw on the ticker
  if ('requestVideoFrameCallback' in video) {
    const onFrame = () => {
      draw();
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  } else {
    gsap.ticker.add(() => { if (!video.paused) draw(); });
  }

  return { canvas, video };
}
