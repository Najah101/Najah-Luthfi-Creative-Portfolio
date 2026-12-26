import gsap from 'gsap';
import { createFullscreenShader } from './fullscreen-shader.js';
import { perfTier } from '../perf/perf-tier.js';

// vUv and precision come from createFullscreenShader
const fragmentShader = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uTheme; // 0.0 = dark, 1.0 = light

  vec3 palette(float t, float theme) {
      // Pure monochrome sine wave
      float v = 0.5 + 0.5 * cos(6.28318 * t);
      // Sharpen the highlights to look like metal specular reflection
      v = pow(v, 6.0); 
      
      // Dark theme: deep charcoal to mid-silver
      vec3 darkColor = mix(vec3(0.04), vec3(0.4), v);
      
      // Light theme: light grey to pure white
      vec3 lightColor = mix(vec3(0.6), vec3(1.0), v);
      
      return mix(darkColor, lightColor, theme);
  }

  void main() {
    // Aspect ratio correction
    vec2 aspect = vec2(uResolution.x/uResolution.y, 1.0);
    vec2 uv = (vUv - 0.5) * aspect;
    vec2 mouse = (uMouse - 0.5) * aspect;
    
    // Mouse stir/drag
    vec2 dir = uv - mouse;
    float dist = length(dir);
    uv -= normalize(dir + 0.0001) * 0.15 * exp(-dist * 4.0);
    
    // Fluid distortion loop
    vec2 p = uv * 3.0;
    for(int i = 1; i < 6; i++) {
        vec2 newp = p + uTime * 0.05;
        newp.x += 0.5 / float(i) * sin(float(i) * p.y + uTime * 0.1 + 0.3);
        newp.y += 0.5 / float(i) * cos(float(i) * p.x + uTime * 0.1 + 0.3);
        p = newp;
    }
    
    // Map fluid coordinates to color
    float val = cos(p.x + p.y + 1.0) * 0.5 + 0.5;
    vec3 col = palette(val + uTime * 0.05, uTheme);
    
    // Dynamic vignette based on theme (darker edges in dark mode)
    float vignette = 1.0 - (length(vUv - 0.5) * mix(0.7, 0.3, uTheme));
    col *= vignette; 
    
    // Cinematic film grain
    float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
    col += (grain - 0.5) * 0.05;
    
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Draws per second. The liquid moves slowly (uTime * 0.05), so a cap only shows
// in the mouse stir, and Najah saw no difference at 60 or 30 (2026-11-03). On a
// high-refresh screen it otherwise drew every frame (165/s on a 165 Hz screen),
// each one a full-screen redraw. Lite (perf-tier.js) halves it again: on the
// 60 Hz screens weak laptops have, 60 saves nothing and 30 does. Half resolution
// was tried and dropped: the grain had to leave the shader for it, and the
// gradient looked worse without the shader's even light-and-dark grain.
const FPS = { full: 60, lite: 30 };

export function initInteractiveBg(lenis) {
  const canvas = document.getElementById('global-interactive-bg');
  if (!canvas) return;

  let fps = FPS[perfTier()];
  window.addEventListener('perfTierChange', (e) => { fps = FPS[e.detail.tier]; });

  const shader = createFullscreenShader(canvas, {
    fragment: fragmentShader,
    uniforms: {
      uTime: 0,
      uMouse: [0.5, 0.5],
      uResolution: [window.innerWidth, window.innerHeight],
      uTheme: 0.0 // 0.0 = dark (videos), 1.0 = light (stills)
    }
  });

  let nextDrawAt = 0;
  let lastDrawAt = null;

  function resize() {
    shader.resize();
    shader.set('uResolution', [window.innerWidth, window.innerHeight]);
    nextDrawAt = 0; // resizing cleared the canvas: draw on the next frame
  }

  window.addEventListener('resize', resize);
  resize();

  const mouse = [0.5, 0.5];
  const targetMouse = [0.5, 0.5];
  window.addEventListener('mousemove', (e) => {
    targetMouse[0] = e.clientX / window.innerWidth;
    targetMouse[1] = 1.0 - (e.clientY / window.innerHeight);
  });

  // The dark-to-light blend is anchored to where the stills stack starts (its pin start,
  // published by contact as the `stills` scroll mark), not to a fixed scroll depth, so
  // anything inserted above Stills can't drag the blend into the wrong section.
  // Fallback until the first mark arrives: a rough depth, a little past the real one
  // so the background errs dark.
  let stillsTop = null;
  // Past About's `about` mark (the wipe has landed) About's fixed backdrop covers
  // the whole screen in opaque black for the rest of the page, so drawing here is
  // wasted GPU that About's lights and dust could use. A few px of margin so the
  // last frame drawn is already fully covered.
  let coveredFrom = Infinity;
  const COVER_MARGIN_PX = 4;
  // Earlier still: from contact's `contact` mark (the stills fully out of frame)
  // the runway's and the contact panel's opaque Alabaster paper fill the screen,
  // and About's wipe slides over that paper, so nothing here shows again. Checked
  // by hiding this canvas over a magenta page and screenshotting the scroll both
  // ways (2026-11-01): last visible at 8214 px down / 8306 px up, mark at 8353.
  let paperFrom = Infinity;
  // Above the hero's `sky-clear` mark its opaque sky covers this canvas too. The
  // hero's fade is scrubbed (scrub: 1), so on the way back up the sky returns up
  // to a second behind the scroll: keep drawing for that long after crossing back,
  // or the fading-in sky would show a frozen frame through it. Contact's pan is
  // scrubbed too (scrub: 0.8), so the same lag covers its paper arriving late on
  // the way down.
  let clearFrom = 0;
  const SCRUB_LAG_S = 1.2;
  let lastNeeded = -Infinity;
  window.addEventListener('scrollMarks', (e) => {
    for (const mark of e.detail.marks) {
      if (mark.id === 'sky-clear') clearFrom = mark.y - COVER_MARGIN_PX;
      if (mark.id === 'stills') stillsTop = mark.y;
      if (mark.id === 'contact') paperFrom = mark.y + COVER_MARGIN_PX;
      if (mark.id === 'about') coveredFrom = mark.y + COVER_MARGIN_PX;
    }
  });

  // Lenis's own scroll value, not window.scrollY: reading scrollY here, after other
  // loops on the ticker have written styles, forced a full style recalc every frame
  // (the largest forced recalc on the page in the 2026-11-02 trace).
  const getScroll = () => (lenis ? lenis.scroll : window.scrollY);

  // On gsap.ticker with the rest of the site's loops, so it shares one frame
  // with Lenis and the lerp can be made frame-rate independent
  function animate(time) {
    const scrollY = getScroll();
    if (scrollY >= coveredFrom) return;
    if (scrollY >= clearFrom && scrollY < paperFrom) lastNeeded = time;
    else if (time - lastNeeded > SCRUB_LAG_S) {
      lastDrawAt = null;
      return;
    }

    // Frame cap: due times step by the interval, with a couple of ms of slack so
    // vsync jitter doesn't push a due frame to the next tick (a 30 fps cap on a
    // 60 Hz screen draws every second frame, not every third)
    if (time < nextDrawAt - 0.002) return;
    const interval = 1 / fps;
    nextDrawAt = Math.max(nextDrawAt + interval, time + interval * 0.5);

    shader.set('uTime', time);

    // 0.05 per 60fps frame, normalised by the time since the last draw, so the
    // trail feels the same at any refresh rate or cap. Capped so a resume after
    // a pause eases in rather than snapping.
    const dt = lastDrawAt === null ? 1 / 60 : Math.min(time - lastDrawAt, 0.1);
    lastDrawAt = time;
    const follow = 1 - Math.pow(0.95, dt * 60);
    mouse[0] += (targetMouse[0] - mouse[0]) * follow;
    mouse[1] += (targetMouse[1] - mouse[1]) * follow;
    shader.set('uMouse', mouse);

    // Scroll interpolation for Theme
    const vh = window.innerHeight;
    const stillsY = stillsTop ?? vh * 5.0;
    // Begins as Stills' top edge enters from the bottom, lands when it is 80% up the screen
    const startScroll = stillsY - vh;
    const endScroll = stillsY - vh * 0.2;
    
    let progress = (scrollY - startScroll) / (endScroll - startScroll);
    progress = Math.max(0.0, Math.min(1.0, progress));

    const easeProgress = progress * progress * (3.0 - 2.0 * progress);

    shader.set('uTheme', easeProgress);

    shader.render();
  }

  gsap.ticker.add(animate);
}
