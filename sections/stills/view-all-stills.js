import * as THREE from 'three';
import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { openStill } from './still-viewer.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import { decoratePill } from '../../shared/components/filter-pill.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// --- Background Grid Shader ---
// Created on first open: a WebGL context at page load costs GPU memory for an
// overlay most visitors may never open.
function createGridBackground(canvas) {
  // No MSAA: one full-screen quad has no geometry edges, and the shader
  // anti-aliases its own lines with smoothstep.
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const geometry = new THREE.PlaneGeometry(2, 2);
  const uniforms = {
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
        vec3 crosshairHoverColor = vec3(0.639, 0.176, 0.161); // #A32D29 (Brown Red)
        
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

  scene.add(new THREE.Mesh(geometry, material));

  const targetMouse = new THREE.Vector2(0.5, 0.5);
  let needsRender = true;

  return {
    resize() {
      renderer.setSize(window.innerWidth, window.innerHeight);
      uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
      needsRender = true;
    },
    setMouse(x, y) {
      targetMouse.set(x / window.innerWidth, 1.0 - y / window.innerHeight);
    },
    // The grid is static except for the crosshairs easing toward the mouse,
    // so it draws only while that ease is moving (or after a resize).
    // Tuned at 60fps; deltaRatio keeps the trail the same at 120Hz.
    tick(dr) {
      const mouse = uniforms.uMouse.value;
      if (mouse.distanceToSquared(targetMouse) < 1e-8) {
        if (!mouse.equals(targetMouse)) { mouse.copy(targetMouse); needsRender = true; }
      } else {
        mouse.lerp(targetMouse, 1 - Math.pow(1 - 0.1, dr));
        needsRender = true;
      }
      if (!needsRender) return;
      renderer.render(scene, camera);
      needsRender = false;
    },
  };
}

export function initViewAllStills(lenis) {
  const openBtn = document.getElementById('view-all-stills-btn');
  const overlay = document.getElementById('view-all-stills');

  if (!openBtn || !overlay) return;

  const canvas = document.getElementById('stills-grid-bg');
  let gridBg = null;
  let isActive = false;

  window.addEventListener('resize', () => gridBg?.resize());
  window.addEventListener('mousemove', (e) => {
    if (isActive) gridBg.setMouse(e.clientX, e.clientY);
  });

  // --- Infinite Moodboard Logic ---
  const moodboard = overlay.querySelector('.stills-moodboard-canvas');

  // A filter with no stills shows this, not every still. Its action is the
  // All pill, so the pills' own logic does the reset.
  const emptyNote = createEmptyNote(overlay, {
    text: 'No frames match',
    action: 'Show all',
    onAction: () => overlay.querySelector('.filter-pill[data-filter="all"]')?.click(),
  });

  // Copy: the shuffle below is in place and must not reorder the shared array.
  const stillsData = [...stills];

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

  // Tile size reaches the CSS through these, set once rather than on 180 inline styles
  moodboard.style.setProperty('--tile-w', `${baseWidth}px`);
  moodboard.style.setProperty('--tile-h', `${baseHeight}px`);

  let items = [];
  let oldItemsForPan = [];
  // The stills the current grid repeats, in grid order: the viewer pages through these
  let currentData = stillsData;

  // Each tile: .moodboard-item (placed by GSAP x/y as the canvas wraps) >
  // .moodboard-lift (the CSS hover grow) > .moodboard-frame (owns the
  // clip-path + y reveals, so they never fight the placement) > img.
  function buildGrid(activeFiltersArray = ['all']) {
    items = [];

    const filteredData = stillsData.filter(item => {
      if (activeFiltersArray.includes('all')) return true;
      return item.categories.some(cat => activeFiltersArray.includes(cat));
    });

    const dataToUse = filteredData;
    currentData = dataToUse;
    if (!dataToUse.length) {
      emptyNote.show();
      return;
    }
    emptyNote.hide();

    const fragment = document.createDocumentFragment();
    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const still = dataToUse[index % dataToUse.length];

        const item = document.createElement('div');
        item.className = 'moodboard-item';
        // Keyboard: one tile at a time takes the tab stop (see Keyboard below)
        item.setAttribute('role', 'button');
        item.setAttribute('aria-label', `Open ${still.alt || 'still'}`);
        item.tabIndex = -1;

        // The frame carries the id the stills viewer opens it by
        const frame = document.createElement('div');
        frame.className = 'moodboard-frame';
        frame.dataset.stillId = still.id;

        const img = document.createElement('img');
        img.src = stillUrl(still, 'sm');
        img.alt = still.alt || 'STILL';
        img.decoding = 'async';
        img.draggable = false;

        // Takes the hover grow (CSS only). GSAP moves the item and the frame,
        // and the first GSAP transform on an element sets its CSS `scale` to
        // none inline, which would cancel a hover scale on either of them.
        const lift = document.createElement('div');
        lift.className = 'moodboard-lift';

        frame.appendChild(img);
        lift.appendChild(frame);
        item.appendChild(lift);
        fragment.appendChild(item);

        items.push({
          el: item,
          frame,
          col: c,
          row: r,
          x: c * colWidth,
          y: r * rowHeight,
          wrappedX: NaN,
          wrappedY: NaN,
          setX: gsap.quickSetter(item, 'x', 'px'),
          setY: gsap.quickSetter(item, 'y', 'px'),
        });

        index++;
      }
    }
    moodboard.appendChild(fragment);
  }

  // Built on first open, not at page load: 180 tiles would otherwise download
  // and decode alongside the hero.
  let isGridBuilt = false;
  function ensureGrid() {
    if (isGridBuilt) return;
    buildGrid(['all']);
    isGridBuilt = true;
  }

  // Panning State
  let targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
  let targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
  let panX = targetPanX;
  let panY = targetPanY;
  // Last pan written to the DOM, so a resting moodboard costs nothing per frame
  let renderedPanX = NaN;
  let renderedPanY = NaN;

  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let velocityX = 0;
  let velocityY = 0;
  let lastTargetPanX = targetPanX;
  let lastTargetPanY = targetPanY;
  let dragStartPanX = targetPanX;
  let dragStartPanY = targetPanY;

  // Tuned at 60fps, scaled by deltaRatio: the canvas glides after the hand
  // (PAN_LERP) and a released drag coasts on, losing 8% speed a frame (FRICTION).
  const PAN_LERP = 0.1;
  const FRICTION = 0.92;

  const setPanX = gsap.quickSetter(moodboard, 'x', 'px');
  const setPanY = gsap.quickSetter(moodboard, 'y', 'px');

  // wrap() only shifts a tile by whole canvas widths, so its wrapped position
  // changes on the few frames it crosses an edge. Writing only then keeps the
  // per-frame work to the canvas transform: no layout, no tile restyle
  // (LEARNED: View All panned by writing left/top every frame).
  const applyWrap = (item) => {
    const nx = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, item.x);
    const ny = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, item.y);
    if (nx !== item.wrappedX) { item.setX(nx); item.wrappedX = nx; }
    if (ny !== item.wrappedY) { item.setY(ny); item.wrappedY = ny; }
  };

  const updatePositions = () => {
    setPanX(panX);
    setPanY(panY);
    renderedPanX = panX;
    renderedPanY = panY;
    items.forEach(applyWrap);
    oldItemsForPan.forEach(applyWrap);
  };

  // Only tiles on screen are worth animating; the rest of the 15×12 canvas is
  // out of frame. Reads the wrap cache, so call after updatePositions().
  const isOnScreen = (item) => {
    const sx = panX + item.wrappedX;
    const sy = panY + item.wrappedY;
    return sx < window.innerWidth && sx > -colWidth &&
      sy < window.innerHeight && sy > -rowHeight;
  };

  // Top to bottom, left to right by on-screen position (LEARNED: never stagger
  // a wrapping grid by DOM order)
  const framesOf = (list) => [...list]
    .sort((a, b) => Math.abs(a.wrappedY - b.wrappedY) < 10
      ? a.wrappedX - b.wrappedX
      : a.wrappedY - b.wrappedY)
    .map(item => item.frame);

  // Row-by-row stagger over the on-screen tiles: `perRow` seconds a row, or
  // `amount` spread across all visible rows; fromEnd starts at the bottom row.
  function rowStagger(list, { amount, perRow, fromEnd = false }) {
    const rowOf = new Map(list.map(item => [item.frame, Math.round((panY + item.wrappedY) / rowHeight)]));
    const rowIndexes = [...rowOf.values()];
    const first = Math.min(...rowIndexes);
    const last = Math.max(...rowIndexes);
    const span = Math.max(1, last - first);
    return (i, frame) => {
      const step = fromEnd ? last - rowOf.get(frame) : rowOf.get(frame) - first;
      return perRow !== undefined ? step * perRow : (step / span) * amount;
    };
  }

  // Filter Logic
  const filterPills = overlay.querySelectorAll('.filter-pill');
  let activeFilters = new Set(['all']);

  filterPills.forEach(pill => {
    decoratePill(pill);
    pill.addEventListener('click', (e) => {
      e.stopPropagation();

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

      const filtersArray = Array.from(activeFilters);
      // The focused tile is about to wipe out; focus moves to the new set
      const hadFocus = moodboard.contains(document.activeElement);

      // Interruptible, like Works View All: a click mid-transition takes over
      // from wherever the grid is. The current set (perhaps still revealing)
      // wipes out from where it is; sets already wiping out finish on their own.
      gsap.killTweensOf(items.map(item => item.frame));

      // Off-screen tiles go at once; on-screen ones keep panning while they animate out
      const oldShown = items.filter(isOnScreen);
      items.filter(item => !isOnScreen(item)).forEach(item => item.el.remove());
      oldItemsForPan.push(...oldShown);

      // Reduced motion: the old set fades as one, the new one fades in
      if (reduceMotion.matches) {
        gsap.to(framesOf(oldShown), {
          opacity: 0,
          duration: 0.2,
          ease: 'power1.in',
          onComplete: () => {
            oldShown.forEach(item => item.el.remove());
            oldItemsForPan = oldItemsForPan.filter(item => !oldShown.includes(item));
          }
        });
        buildGrid(filtersArray);
        updatePositions();
        setRoving(nearestCentreItem());
        if (hadFocus && rovingItem) rovingItem.el.focus({ preventScroll: true });
        gsap.fromTo(framesOf(items.filter(isOnScreen)), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out', delay: 0.15 });
        return;
      }

      // Animate out from top to bottom
      gsap.to(framesOf(oldShown), {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 40,
        duration: 0.6,
        stagger: rowStagger(oldShown, { perRow: 0.08 }),
        ease: 'power3.inOut',
        onComplete: () => {
          oldShown.forEach(item => item.el.remove());
          oldItemsForPan = oldItemsForPan.filter(item => !oldShown.includes(item));
        }
      });

      // Build new grid immediately to overlap the animation
      buildGrid(filtersArray);
      updatePositions(); // Apply current wrap math to new items
      setRoving(nearestCentreItem());
      if (hadFocus && rovingItem) rovingItem.el.focus({ preventScroll: true });

      // Fresh tiles start fully visible, so off-screen ones need nothing
      const newShown = items.filter(isOnScreen);
      gsap.fromTo(framesOf(newShown),
        { clipPath: "inset(100% 0% 0% 0%)", y: -40 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          y: 0,
          duration: 0.8,
          stagger: rowStagger(newShown, { perRow: 0.08 }),
          ease: 'power3.out',
          delay: 0.25 // Decreased delay between out and in animations
        }
      );
    });
  });

  overlay.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragStartPanX = targetPanX;
    dragStartPanY = targetPanY;
    velocityX = 0;
    velocityY = 0;
  });

  const openFrame = (frame) => openStill(frame, { ids: currentData.map(still => still.id), scope: moodboard });

  moodboard.addEventListener('click', (e) => {
    if (Math.abs(targetPanX - dragStartPanX) > 5 || Math.abs(targetPanY - dragStartPanY) > 5) return;

    const frame = e.target.closest('.moodboard-frame');
    if (frame) openFrame(frame);
  });

  // ── Keyboard ──
  // One tab stop on the board (roving tabindex): the tile nearest the screen
  // centre. Arrows step to the neighbouring tile, wrapping like the canvas,
  // and the pan glides to centre it (any coast is dropped); Enter or Space
  // opens it. Focus shows the hover lift plus a red ring (view-all-stills.css).
  let rovingItem = null;
  function setRoving(item) {
    if (rovingItem && rovingItem !== item) rovingItem.el.tabIndex = -1;
    rovingItem = item;
    if (item) item.el.tabIndex = 0;
  }

  // Reads the wrap cache, so call after updatePositions()
  function nearestCentreItem() {
    let best = null;
    let bestDist = Infinity;
    for (const item of items) {
      const dist = Math.hypot(
        panX + item.wrappedX + baseWidth / 2 - window.innerWidth / 2,
        panY + item.wrappedY + baseHeight / 2 - window.innerHeight / 2,
      );
      if (dist < bestDist) { best = item; bestDist = dist; }
    }
    return best;
  }

  const KEY_STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  moodboard.addEventListener('keydown', (e) => {
    const item = items.find(i => i.el === e.target);
    if (!item) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFrame(item.frame);
      return;
    }
    const step = KEY_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const col = (item.col + step[0] + cols) % cols;
    const row = (item.row + step[1] + rows) % rows;
    const next = items.find(i => i.col === col && i.row === row);
    if (!next) return;
    setRoving(next);
    next.el.focus({ preventScroll: true });
    centreOn(next);
  });

  // From the tile's on-screen spot now, so a pan still gliding (or coasting)
  // is overtaken. Reduced motion: the board jumps there instead of gliding.
  function centreOn(item) {
    velocityX = velocityY = 0;
    targetPanX = window.innerWidth / 2 - item.wrappedX - baseWidth / 2;
    targetPanY = window.innerHeight / 2 - item.wrappedY - baseHeight / 2;
    if (reduceMotion.matches) { panX = targetPanX; panY = targetPanY; }
  }

  // Tab onto the board lands on whichever tile held the tab stop, which a
  // drag may since have carried off screen, and focusing it scrolls the
  // clipped container. Undo that, and hand focus to the tile nearest the
  // centre, centred. Keyboard focus only: a click focuses its tile too, and
  // must not move the board.
  moodboard.addEventListener('focusin', (e) => {
    const container = moodboard.parentElement;
    container.scrollLeft = container.scrollTop = 0;
    overlay.scrollLeft = overlay.scrollTop = 0;
    if (moodboard.contains(e.relatedTarget) || !e.target.matches(':focus-visible')) return;
    const centre = nearestCentreItem();
    if (!centre) return;
    setRoving(centre);
    if (centre.el !== e.target) centre.el.focus({ preventScroll: true });
    centreOn(centre);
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

  const endDrag = () => { isDragging = false; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  overlay.addEventListener('mouseleave', endDrag);

  // Cursor labels come from data-cursor (VIEW on the moodboard, FILTER on the
  // pills, CLOSE on the X) through shared/cursor; nothing to drive from here.
  overlay.querySelector('.view-all-stills-close')?.addEventListener('click', () => window.closeViewAllStills());

  // Escape, like the X, unless a still is open over the board: the viewer
  // takes that press. The viewer registers its keydown later (built on first
  // open), so this one runs first and must check the viewer's state itself.
  let stillOpen = false;
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.id === 'still') stillOpen = e.detail.isOpen;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || !isActive || stillOpen) return;
    e.preventDefault();
    window.closeViewAllStills();
  });

  // Render Loop: nothing while closed; at rest it only confirms that nothing
  // moved (pan settled, coast spent, crosshairs caught up) and returns.
  gsap.ticker.add(() => {
    if (!isActive) return;

    const dr = gsap.ticker.deltaRatio(60);

    // Physics / Momentum, as per-60fps-frame velocity
    if (isDragging) {
      velocityX = (targetPanX - lastTargetPanX) / dr;
      velocityY = (targetPanY - lastTargetPanY) / dr;
    } else if (velocityX || velocityY) {
      targetPanX += velocityX * dr;
      targetPanY += velocityY * dr;
      const friction = Math.pow(FRICTION, dr);
      velocityX *= friction;
      velocityY *= friction;
      if (Math.abs(velocityX) < 0.01 && Math.abs(velocityY) < 0.01) velocityX = velocityY = 0;
    }
    lastTargetPanX = targetPanX;
    lastTargetPanY = targetPanY;

    // Lerp towards target, snapped once it's within a twentieth of a px
    const lerp = 1 - Math.pow(1 - PAN_LERP, dr);
    panX = Math.abs(targetPanX - panX) < 0.05 ? targetPanX : panX + (targetPanX - panX) * lerp;
    panY = Math.abs(targetPanY - panY) < 0.05 ? targetPanY : panY + (targetPanY - panY) * lerp;

    if (panX !== renderedPanX || panY !== renderedPanY) updatePositions();

    gridBg.tick(dr);
  });

  // --- Open / Close Logic ---
  const dialog = createDialogFocus(overlay, {
    label: 'All stills',
    initial: () => overlay.querySelector('.view-all-stills-close'),
  });

  function openViewAllStills(e) {
    if (e) e.preventDefault();
    if (isActive) return;

    if (!gridBg) gridBg = createGridBackground(canvas);
    gridBg.resize();
    ensureGrid();
    isActive = true;

    if (lenis) lenis.stop();
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true, id: 'stills' } }));

    overlay.classList.add('active');
    dialog.open();
    updatePositions();
    setRoving(nearestCentreItem());

    // Only the visible tiles get the entrance; the rest are simply in place
    const shown = items.filter(isOnScreen);
    const frames = framesOf(shown);

    // Reduced motion: the board fades in whole, tiles already in place
    if (reduceMotion.matches) {
      gsap.set(frames, { clearProps: 'y,clipPath,opacity' });
      gsap.fromTo(overlay, { opacity: 0, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      return;
    }

    gsap.set(overlay, {
      opacity: 1,
      y: "100%",
      clipPath: "inset(100% 0% 0% 0%)"
    });

    gsap.set(frames, {
      clipPath: "inset(100% 0% 0% 0%)",
      y: 80
    });

    gsap.to(overlay, {
      y: "0%",
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 1.2,
      ease: 'expo.inOut'
    });

    gsap.to(frames, {
      clipPath: "inset(0% 0% 0% 0%)",
      y: 0,
      duration: 1.0,
      ease: 'expo.out',
      stagger: rowStagger(shown, { amount: 0.6, fromEnd: true }),
      delay: 0.3 // start earlier to overlap heavily with bg
    });
  }
  openBtn.addEventListener('click', openViewAllStills);
  // The scroll rail's ALL STILLS item (GEMINI.md contract)
  window.addEventListener('open-view-all', (e) => { if (e.detail.id === 'stills') openViewAllStills(); });

  window.closeViewAllStills = function() {
    if (!isActive) return;
    isDragging = false;
    dialog.close();
    // The overlay wipes away under a still pointer, so no mouseout clears the label
    resetCursorHover();

    const allFrames = items.map(i => i.frame);
    const shown = items.filter(isOnScreen);
    gsap.killTweensOf(allFrames);
    gsap.killTweensOf(overlay);

    const finish = () => {
      overlay.classList.remove('active');
      isActive = false;
      gsap.set(overlay, { clearProps: "y,clipPath,opacity" });
      gsap.set(allFrames, { clearProps: "y,clipPath" });
      if (lenis) lenis.start();
    };

    // Reduced motion: the board fades out whole
    if (reduceMotion.matches) {
      gsap.to(overlay, { opacity: 0, duration: 0.25, ease: 'power1.in', onComplete: finish });
      window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false, id: 'stills' } }));
      return;
    }

    // Close items sequentially from top to bottom
    gsap.to(framesOf(shown), {
      clipPath: "inset(100% 0% 0% 0%)",
      y: 80,
      duration: 1.0,
      ease: 'expo.inOut',
      stagger: rowStagger(shown, { amount: 0.6 })
    });

    // Wipe down bg simultaneously with a bit of delay
    gsap.to(overlay, {
      y: "100%",
      clipPath: "inset(100% 0% 0% 0%)",
      duration: 1.2,
      ease: 'expo.inOut',
      delay: 0.3,
      onComplete: finish
    });
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false, id: 'stills' } }));
  };
}
