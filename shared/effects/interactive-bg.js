import * as THREE from 'three';
import gsap from 'gsap';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uTheme; // 0.0 = dark, 1.0 = light

  varying vec2 vUv;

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

export function initInteractiveBg() {
  const canvas = document.getElementById('global-interactive-bg');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  camera.position.z = 1;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  
  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (material) {
      material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    }
  }

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTheme: { value: 0.0 } // 0.0 = dark (videos), 1.0 = light (stills)
    }
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  window.addEventListener('resize', resize);
  resize();

  let targetMouse = new THREE.Vector2(0.5, 0.5);
  window.addEventListener('mousemove', (e) => {
    targetMouse.x = e.clientX / window.innerWidth;
    targetMouse.y = 1.0 - (e.clientY / window.innerHeight);
  });

  // The dark-to-light blend is anchored to where the stills stack starts (its pin start,
  // published by contact as the `stills` scroll mark), not to a fixed scroll depth, so
  // anything inserted above Stills can't drag the blend into the wrong section.
  // Fallback until the first mark arrives: stills right after the 400% hero pin.
  let stillsTop = null;
  // Past About's `about` mark (the wipe has landed) About's fixed backdrop covers
  // the whole screen in opaque black for the rest of the page, so drawing here is
  // wasted GPU that About's lights and dust could use. A few px of margin so the
  // last frame drawn is already fully covered.
  let coveredFrom = Infinity;
  const COVER_MARGIN_PX = 4;
  // Above the hero's `sky-clear` mark its opaque sky covers this canvas too. The
  // hero's fade is scrubbed (scrub: 1), so on the way back up the sky returns up
  // to a second behind the scroll: keep drawing for that long after crossing back,
  // or the fading-in sky would show a frozen frame through it.
  let clearFrom = 0;
  const SCRUB_LAG_S = 1.2;
  let lastNeeded = -Infinity;
  window.addEventListener('scrollMarks', (e) => {
    for (const mark of e.detail.marks) {
      if (mark.id === 'sky-clear') clearFrom = mark.y - COVER_MARGIN_PX;
      if (mark.id === 'stills') stillsTop = mark.y;
      if (mark.id === 'about') coveredFrom = mark.y + COVER_MARGIN_PX;
    }
  });

  // On gsap.ticker with the rest of the site's loops, so it shares one frame
  // with Lenis and the lerp can be made frame-rate independent
  function animate(time) {
    if (window.scrollY >= coveredFrom) return;
    if (window.scrollY >= clearFrom) lastNeeded = time;
    else if (time - lastNeeded > SCRUB_LAG_S) return;
    material.uniforms.uTime.value = time;

    // 0.05 per 60fps frame, normalised so the trail feels the same at 30 or 120fps
    material.uniforms.uMouse.value.lerp(targetMouse, 1 - Math.pow(0.95, gsap.ticker.deltaRatio()));

    // Scroll interpolation for Theme
    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const stillsY = stillsTop ?? vh * 5.0;
    // Begins as Stills' top edge enters from the bottom, lands when it is 80% up the screen
    const startScroll = stillsY - vh;
    const endScroll = stillsY - vh * 0.2;
    
    let progress = (scrollY - startScroll) / (endScroll - startScroll);
    progress = Math.max(0.0, Math.min(1.0, progress));

    const easeProgress = progress * progress * (3.0 - 2.0 * progress);

    material.uniforms.uTheme.value = easeProgress;

    renderer.render(scene, camera);
  }

  gsap.ticker.add(animate);
}
