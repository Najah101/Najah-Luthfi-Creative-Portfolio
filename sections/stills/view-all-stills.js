import * as THREE from 'three';
import gsap from 'gsap';

export function initViewAllStills(lenis) {
  const openBtn = document.getElementById('view-all-stills-btn');
  const overlay = document.getElementById('view-all-stills');
  
  if (!openBtn || !overlay) return;

  // --- Background Grid Shader ---
  const canvas = document.getElementById('stills-grid-bg');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  
  const geometry = new THREE.PlaneGeometry(2, 2);
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uResolution: { value: new THREE.Vector2() }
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
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec2 uResolution;

      void main() {
        vec2 uv = vUv;
        uv.x *= uResolution.x / uResolution.y;
        
        vec2 mouse = uMouse;
        mouse.x *= uResolution.x / uResolution.y;
        
        // Magnetic distortion
        float dist = distance(uv, mouse);
        float influence = smoothstep(0.4, 0.0, dist); // radius of distortion
        vec2 distortedUV = uv - (mouse - uv) * influence * 0.15;
        
        // Grid Scale
        float gridSize = 20.0;
        vec2 gridUV = fract(distortedUV * gridSize);
        
        // Grid Lines
        float thickness = 0.02;
        float lineX = smoothstep(thickness, 0.0, min(gridUV.x, 1.0 - gridUV.x));
        float lineY = smoothstep(thickness, 0.0, min(gridUV.y, 1.0 - gridUV.y));
        float gridLine = max(lineX, lineY);
        
        // Major Grid Intersections (Crosshairs)
        vec2 majorUV = fract(distortedUV * (gridSize / 5.0));
        float majorDist = length(majorUV - 0.5); // distance from center of major cell
        // We can just keep it simple with the fine grid for the drafted look
        
        vec3 bgColor = vec3(0.96, 0.96, 0.96); // #f4f5f4
        vec3 lineColor = vec3(0.80, 0.80, 0.80); // dark enough to see
        
        vec3 finalColor = mix(bgColor, lineColor, gridLine * 0.6);
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  });
  
  const plane = new THREE.Mesh(geometry, material);
  scene.add(plane);
  
  const resizeGrid = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', resizeGrid);
  resizeGrid();

  // Mouse tracking for shader
  let targetMouse = new THREE.Vector2(0.5, 0.5);
  window.addEventListener('mousemove', (e) => {
    targetMouse.x = e.clientX / window.innerWidth;
    targetMouse.y = 1.0 - (e.clientY / window.innerHeight);
  });

  // --- Infinite Moodboard Logic ---
  const moodboard = overlay.querySelector('.stills-moodboard-canvas');
  
  const imagePaths = [
    '/stills/Pixel Stretch (1).jpg',
    '/stills/Pixel Stretch (2).jpg',
    '/stills/Pixel Stretch (3).jpg',
    '/stills/Pixel Stretch (4).png',
    '/stills/Pixel Stretch (5).png'
  ];
  
  const baseWidth = 225;
  const baseHeight = baseWidth * (4/3); // 3:4 aspect ratio
  const gap = 24; // Equal padding between items

  const colWidth = baseWidth + gap;
  const rowHeight = baseHeight + gap;

  // Make the grid large enough (15x12) so it wraps flawlessly even on 4K ultrawide monitors
  const cols = 15;
  const rows = 12;
  
  const canvasWidth = cols * colWidth;
  const canvasHeight = rows * rowHeight;
  
  const numItems = cols * rows;
  const items = [];

  // Generate grid items
  let index = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const item = document.createElement('div');
      item.className = 'moodboard-item';
      
      item.style.width = `${baseWidth}px`;
      item.style.height = `${baseHeight}px`;
      
      const x = c * colWidth;
      const y = r * rowHeight;
      
      item.style.left = `${x}px`;
      item.style.top = `${y}px`;
      
      const img = document.createElement('img');
      img.src = imagePaths[index % imagePaths.length];
      
      item.appendChild(img);
      moodboard.appendChild(item);
      
      // Store data for wrapping
      items.push({
        el: item,
        x: x,
        y: y
      });
      
      index++;
    }
  }

  // Panning State
  let targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
  let targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
  let panX = targetPanX;
  let panY = targetPanY;
  
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let velocityX = 0;
  let velocityY = 0;
  let lastTargetPanX = targetPanX;
  let lastTargetPanY = targetPanY;

  const updatePositions = () => {
    // Apply panning to the container
    moodboard.style.transform = `translate3d(${panX}px, ${panY}px, 0)`;
    
    items.forEach(item => {
      let nx = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, item.x);
      let ny = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, item.y);
      item.el.style.left = `${nx}px`;
      item.el.style.top = `${ny}px`;
    });
  };

  const getSortedItemEls = () => {
    // Sort items visually from top to bottom, left to right
    const sorted = [...items].sort((a, b) => {
      let nyA = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, a.y);
      let nyB = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, b.y);
      if (Math.abs(nyA - nyB) < 10) {
        let nxA = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, a.x);
        let nxB = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, b.x);
        return nxA - nxB;
      }
      return nyA - nyB;
    });
    return sorted.map(i => i.el);
  };

  overlay.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    velocityX = 0;
    velocityY = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    
    targetPanX += dx * 1.5;
    targetPanY += dy * 1.5;
    
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  });

  window.addEventListener('pointerup', () => { isDragging = false; });
  window.addEventListener('pointercancel', () => { isDragging = false; });

  // Custom Cursor Logic for Grid Hover
  const cursor = document.getElementById('custom-cursor');
  const cursorText = cursor ? cursor.querySelector('.cursor-text') : null;
  let isHovering = false;
  let moveTimeout = null;

  overlay.addEventListener('mouseenter', () => {
    isHovering = true;
    if (cursor) {
      cursor.classList.add('is-hovering-btn');
      if (cursorText) cursorText.textContent = 'VIEW';
    }
  });

  overlay.addEventListener('mousemove', () => {
    if (!isHovering) return;
    
    if (cursorText) cursorText.textContent = 'DRAG';
    
    clearTimeout(moveTimeout);
    moveTimeout = setTimeout(() => {
      if (isHovering && !isDragging && cursorText) {
        cursorText.textContent = 'VIEW';
      }
    }, 150);
  });

  overlay.addEventListener('mouseleave', () => {
    isHovering = false;
    clearTimeout(moveTimeout);
    if (cursor) {
      cursor.classList.remove('is-hovering-btn');
      if (cursorText) cursorText.textContent = '';
    }
    isDragging = false;
  });

  // Render Loop
  let isActive = false;
  gsap.ticker.add(() => {
    if (!isActive) return;
    
    // Physics / Momentum
    if (isDragging) {
      velocityX = targetPanX - lastTargetPanX;
      velocityY = targetPanY - lastTargetPanY;
      lastTargetPanX = targetPanX;
      lastTargetPanY = targetPanY;
    } else {
      targetPanX += velocityX;
      targetPanY += velocityY;
      velocityX *= 0.92; // Friction
      velocityY *= 0.92;
      lastTargetPanX = targetPanX;
      lastTargetPanY = targetPanY;
    }
    
    let velX = targetPanX - panX;
    let velY = targetPanY - panY;
    
    // Lerp towards target
    panX += velX * 0.1;
    panY += velY * 0.1;
    
    updatePositions();
    
    // Smooth mouse interpolation
    uniforms.uMouse.value.lerp(targetMouse, 0.1);
    uniforms.uTime.value += 0.01;
    
    renderer.render(scene, camera);
  });

  // --- Open / Close Logic ---
  openBtn.addEventListener('click', (e) => {
    e.preventDefault();
    isActive = true;
    
    if (lenis) lenis.stop();
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true } }));
    
    overlay.classList.add('active');
    resizeGrid();
    updatePositions();
    
    // Get visually ordered items so stagger animations remain consistent regardless of pan wrap
    const itemEls = getSortedItemEls();
    
    gsap.set(overlay, { 
      opacity: 1, 
      y: "100%", 
      clipPath: "inset(100% 0% 0% 0%)" 
    });
    
    gsap.set(itemEls, { 
      clipPath: "inset(100% 0% 0% 0%)", 
      y: 80 
    });
    
    gsap.to(overlay, {
      y: "0%",
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 1.2,
      ease: 'expo.inOut'
    });
    
    gsap.to(itemEls, {
      clipPath: "inset(0% 0% 0% 0%)",
      y: 0,
      duration: 1.0,
      ease: 'expo.out',
      stagger: {
        amount: 0.6,
        grid: [12, 15],
        axis: "y",
        from: "end"
      },
      delay: 0.3 // start earlier to overlap heavily with bg
    });
  });

  window.closeViewAllStills = function() {
    const itemEls = getSortedItemEls();
    gsap.killTweensOf(items.map(i => i.el));
    gsap.killTweensOf(overlay);
    
    // Close items sequentially from top to bottom
    gsap.to(itemEls, {
      clipPath: "inset(100% 0% 0% 0%)",
      y: 80,
      duration: 1.0, 
      ease: 'expo.inOut',
      stagger: {
        amount: 0.6,
        grid: [12, 15],
        axis: "y",
        from: "start" 
      }
    });
    
    // Wipe down bg simultaneously with a bit of delay
    gsap.to(overlay, {
      y: "100%",
      clipPath: "inset(100% 0% 0% 0%)",
      duration: 1.2, 
      ease: 'expo.inOut',
      delay: 0.3,
      onComplete: () => {
        overlay.classList.remove('active');
        isActive = false;
        gsap.set(overlay, { clearProps: "y,clipPath,opacity" });
        gsap.set(items.map(i => i.el), { clearProps: "y,clipPath" });
        if (lenis) lenis.start();
      }
    });
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false } }));
  };
}
