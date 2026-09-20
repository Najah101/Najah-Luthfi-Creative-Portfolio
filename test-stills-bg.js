import * as THREE from 'three';

export function initTestGrid() {
  const canvas = document.getElementById('stills-grid-bg');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  
  const geometry = new THREE.PlaneGeometry(2, 2);
  const uniforms = {
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
  };
  
  const material = new THREE.ShaderMaterial({
    uniforms: uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec2 uMouse;
      uniform vec2 uResolution;

      void main() {
        // Pixel coordinates from center
        vec2 px = (vUv - 0.5) * uResolution;
        
        // Grid sizes
        float smallGrid = 4.0; 
        float largeGrid = smallGrid * 10.0; // 40 pixels per large square (10x10 small squares)
        
        // Colors
        vec3 bgColor = vec3(0.902, 0.910, 0.902); // #E6E8E6 (Alabaster Grey)
        vec3 minorLineColor = vec3(0.808, 0.816, 0.808); // #CED0CE (Dust grey)
        vec3 majorLineColor = vec3(0.70, 0.71, 0.70); // Darker shade for large squares
        vec3 crosshairBaseColor = vec3(0.60, 0.60, 0.60); // Darker base for crosshairs
        vec3 crosshairHoverColor = vec3(0.733, 0.204, 0.184); // #BB342F (Tomato Jam)
        
        // Draw minor grid lines
        vec2 minorUV = fract(px / smallGrid);
        vec2 distToMinorEdge = min(minorUV, 1.0 - minorUV) * smallGrid;
        float minorLine = 1.0 - smoothstep(0.0, 1.2, min(distToMinorEdge.x, distToMinorEdge.y));
        
        // Draw major grid lines
        vec2 majorUV = fract(px / largeGrid);
        vec2 distToMajorEdge = min(majorUV, 1.0 - majorUV) * largeGrid;
        float majorLine = 1.0 - smoothstep(0.0, 1.5, min(distToMajorEdge.x, distToMajorEdge.y));
        
        // Combine grid lines (major overrides minor)
        vec3 finalColor = mix(bgColor, minorLineColor, minorLine * 0.4);
        finalColor = mix(finalColor, majorLineColor, majorLine * 0.5);
        
        // Nearest large intersection (for crosshairs)
        vec2 nearestLarge = floor((px + largeGrid * 0.5) / largeGrid) * largeGrid;
        
        // Distance from mouse to nearest large intersection
        vec2 mousePx = (uMouse - 0.5) * uResolution;
        float distToMouse = distance(mousePx, nearestLarge);
        
        // Interaction radius (how close the mouse needs to be to affect a crosshair)
        float interactRadius = 250.0;
        float influence = 1.0 - smoothstep(0.0, interactRadius, distToMouse);
        
        // Make the influence curve a bit sharper/exponential
        influence = pow(influence, 1.5);
        
        // Crosshair dimensions
        float crosshairThickness = 0.6; // Decreased stroke width
        float baseLength = 3.0;
        float maxLength = 10.0;
        float crosshairLength = mix(baseLength, maxLength, influence);
        
        // Distance from current pixel to the exact center of the nearest crosshair
        vec2 distToIntersect = abs(px - nearestLarge);
        
        // Anti-aliased crosshair shapes
        float hLine = (1.0 - smoothstep(crosshairThickness - 0.5, crosshairThickness + 0.5, distToIntersect.y)) * 
                      (1.0 - smoothstep(crosshairLength - 0.5, crosshairLength + 0.5, distToIntersect.x));
                      
        float vLine = (1.0 - smoothstep(crosshairThickness - 0.5, crosshairThickness + 0.5, distToIntersect.x)) * 
                      (1.0 - smoothstep(crosshairLength - 0.5, crosshairLength + 0.5, distToIntersect.y));
                      
        float crosshair = max(hLine, vLine);
        
        // Interpolate crosshair color from base to hover (Tomato Jam)
        vec3 currentCrosshairColor = mix(crosshairBaseColor, crosshairHoverColor, influence);
        
        // Blend crosshair over the grid
        finalColor = mix(finalColor, currentCrosshairColor, crosshair);
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  });
  
  const plane = new THREE.Mesh(geometry, material);
  scene.add(plane);
  
  const resizeGrid = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    renderer.render(scene, camera); // initial render
  };
  window.addEventListener('resize', resizeGrid);
  resizeGrid();

  // Mouse tracking
  let targetMouse = new THREE.Vector2(0.5, 0.5);
  window.addEventListener('mousemove', (e) => {
    targetMouse.x = e.clientX / window.innerWidth;
    targetMouse.y = 1.0 - (e.clientY / window.innerHeight);
  });

  // Render Loop
  const animate = () => {
    // Lerp mouse for smoothness
    uniforms.uMouse.value.lerp(targetMouse, 0.1);
    
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };
  
  animate();
}

initTestGrid();
