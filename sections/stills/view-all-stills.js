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
  
  const stillsData = [
    { src: '/stills/Generated Image (10).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (11).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (12).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (13).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (4).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (5).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (6).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (7).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (8).jpg', categories: ['Cafe'] },
    { src: '/stills/Generated Image (9).jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (1) - Copy.jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (1).jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (2) - Copy.jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (2).jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (3) - Copy.jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (3).jpg', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (4) - Copy.png', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (4).png', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (5) - Copy.png', categories: ['Cafe'] },
    { src: '/stills/Pixel Stretch (5).png', categories: ['Cafe'] },
    { src: '/stills/clothing/IQ Poster (1).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (10).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (2).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (3).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (4).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (5).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (6).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (7).jpg', categories: ['Clothing'] },
    { src: '/stills/clothing/IQ Poster (8).jpg', categories: ['Clothing'] },
    { src: '/stills/travel/IMG_9527.jpeg', categories: ['Travel'] },
    { src: '/stills/travel/IMG_9529.jpeg', categories: ['Travel'] },
    { src: '/stills/travel/IMG_9531.jpeg', categories: ['Travel'] },
    { src: '/stills/travel/IMG_9532.jpeg', categories: ['Travel'] },
    { src: '/stills/travel/IMG_9533.jpeg', categories: ['Travel'] },
    { src: '/stills/travel/IMG_9534.jpeg', categories: ['Travel'] }
  ];
  
  // Shuffle the data once on load to mix categories naturally
  for (let i = stillsData.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [stillsData[i], stillsData[j]] = [stillsData[j], stillsData[i]];
  }
  
  const baseWidth = 169; // 25% smaller than 225
  const baseHeight = baseWidth * (4/3); // 3:4 aspect ratio
  const gap = 24; // Equal padding between items

  const colWidth = baseWidth + gap;
  const rowHeight = baseHeight + gap;

  // Make the grid large enough (15x12) so it wraps flawlessly even on 4K ultrawide monitors
  const cols = 15;
  const rows = 12;
  
  const canvasWidth = cols * colWidth;
  const canvasHeight = rows * rowHeight;
  
  let items = [];
  let oldItemsForPan = [];

  function buildGrid(activeFiltersArray = ['all'], clearDOM = false) {
    if (clearDOM) moodboard.innerHTML = '';
    items = [];
    
    const filteredData = stillsData.filter(item => {
      if (activeFiltersArray.includes('all')) return true;
      return item.categories.some(cat => activeFiltersArray.includes(cat));
    });
    
    // Fallback to all if somehow empty
    const dataToUse = filteredData.length > 0 ? filteredData : stillsData;
    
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
        img.src = dataToUse[index % dataToUse.length].src;
        
        item.appendChild(img);
        moodboard.appendChild(item);
        
        items.push({
          el: item,
          x: x,
          y: y
        });
        
        index++;
      }
    }
  }

  // Initial build
  buildGrid(['all']);

  // Filter Logic
  const filterPills = overlay.querySelectorAll('.filter-pill');
  let activeFilters = new Set(['all']);
  let isAnimatingGrid = false;

  filterPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isAnimatingGrid) return;
      
      const filter = pill.getAttribute('data-filter');
      
      if (filter === 'all') {
        if (activeFilters.has('all')) return;
        activeFilters.clear();
        activeFilters.add('all');
        filterPills.forEach(p => {
          if (p.getAttribute('data-filter') === 'all') p.classList.add('active');
          else p.classList.remove('active');
        });
      } else {
        if (activeFilters.has(filter)) {
          activeFilters.delete(filter);
          pill.classList.remove('active');
          if (activeFilters.size === 0) {
            activeFilters.add('all');
            filterPills.forEach(p => {
              if (p.getAttribute('data-filter') === 'all') p.classList.add('active');
            });
          }
        } else {
          activeFilters.add(filter);
          pill.classList.add('active');
          if (activeFilters.has('all')) {
            activeFilters.delete('all');
            filterPills.forEach(p => {
              if (p.getAttribute('data-filter') === 'all') p.classList.remove('active');
            });
          }
        }
      }
      
      isAnimatingGrid = true;
      const filtersArray = Array.from(activeFilters);
      
      const oldEls = getSortedItemEls();
      oldItemsForPan = [...items]; // Keep tracking old items for panning
      
      // Animate out from top to bottom
      gsap.to(oldEls, {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 40,
        duration: 0.6,
        stagger: (index) => Math.floor(index / cols) * 0.08, // Increased delay between rows
        ease: 'power3.inOut',
        onComplete: () => {
          oldEls.forEach(el => el.remove());
          oldItemsForPan = [];
        }
      });
      
      // Build new grid immediately to overlap the animation
      buildGrid(filtersArray, false);
      updatePositions(); // Apply current wrap math to new items
      
      const newEls = getSortedItemEls();
      gsap.fromTo(newEls, 
        { clipPath: "inset(100% 0% 0% 0%)", y: -40 },
        { 
          clipPath: "inset(0% 0% 0% 0%)", 
          y: 0, 
          duration: 0.8, 
          stagger: (index) => Math.floor(index / cols) * 0.08, // Increased delay between rows
          ease: 'power3.out',
          delay: 0.25, // Decreased delay between out and in animations
          onComplete: () => {
            isAnimatingGrid = false;
          }
        }
      );
    });
  });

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
  let dragStartPanX = targetPanX;
  let dragStartPanY = targetPanY;

  const updatePositions = () => {
    // Apply panning to the container
    moodboard.style.transform = `translate3d(${panX}px, ${panY}px, 0)`;
    
    const applyWrap = (item) => {
      let nx = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, item.x);
      let ny = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, item.y);
      item.el.style.left = `${nx}px`;
      item.el.style.top = `${ny}px`;
    };
    
    items.forEach(applyWrap);
    oldItemsForPan.forEach(applyWrap);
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
    dragStartPanX = targetPanX;
    dragStartPanY = targetPanY;
    velocityX = 0;
    velocityY = 0;
  });

  moodboard.addEventListener('click', (e) => {
    if (Math.abs(targetPanX - dragStartPanX) > 5 || Math.abs(targetPanY - dragStartPanY) > 5) return;
    
    const item = e.target.closest('.moodboard-item');
    if (item) {
      if (!item.dataset.title) item.dataset.title = 'STILL';
      if (!item.dataset.duration) item.dataset.duration = 'N/A';
      if (!item.dataset.categories) item.dataset.categories = 'Stills';

      window.dispatchEvent(new CustomEvent('open-video-detail', { 
        detail: { item: item } 
      }));
    }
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

  window.addEventListener('pointerup', () => { 
    isDragging = false; 
    if (isHovering && !isHoveringPill && cursorText) {
      cursorText.textContent = 'VIEW';
    }
  });
  window.addEventListener('pointercancel', () => { 
    isDragging = false; 
    if (isHovering && !isHoveringPill && cursorText) {
      cursorText.textContent = 'VIEW';
    }
  });

  // Custom Cursor Logic for Grid Hover
  const cursor = document.getElementById('custom-cursor');
  const cursorText = cursor ? cursor.querySelector('.cursor-text') : null;
  let isHovering = false;
  let isHoveringPill = false;
  let moveTimeout = null;

  filterPills.forEach(pill => {
    pill.addEventListener('mouseenter', () => {
      isHoveringPill = true;
      if (cursor) cursor.classList.add('is-hovering-btn');
      if (cursorText) cursorText.textContent = 'FILTER';
    });
    pill.addEventListener('mouseleave', () => {
      isHoveringPill = false;
      if (cursorText) cursorText.textContent = isDragging ? 'DRAG' : 'VIEW';
    });
  });

  overlay.addEventListener('mouseenter', () => {
    isHovering = true;
    if (cursor) {
      cursor.classList.add('is-hovering-btn');
      if (cursorText && !isHoveringPill) cursorText.textContent = 'VIEW';
    }
  });

  overlay.addEventListener('mousemove', () => {
    if (!isHovering || isHoveringPill) return;
    
    if (cursor) cursor.classList.add('is-hovering-btn');
    if (cursorText) cursorText.textContent = 'DRAG';
    
    clearTimeout(moveTimeout);
    moveTimeout = setTimeout(() => {
      if (isHovering && !isDragging && !isHoveringPill && cursorText) {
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
    isHovering = false;
    isHoveringPill = false;
    isDragging = false;
    if (cursor) {
      cursor.classList.remove('is-hovering-btn');
      if (cursorText) cursorText.textContent = '';
    }
    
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
