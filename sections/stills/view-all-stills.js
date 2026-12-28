import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { openStill } from './still-viewer.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import { decoratePill, syncPillsToCategories } from '../../shared/components/filter-pill.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { watchFailedStills } from '../../shared/components/media-offline.js';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';
import { createWrappingCanvas } from '../../shared/components/wrapping-canvas.js';
import { createFullscreenShader } from '../../shared/effects/fullscreen-shader.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { createBackStep } from '../../shared/layout/back-button.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// --- Tile scatter ---
// Which still sits on each cell of the cols × rows board, as indices into
// `data`. Cycling the list (i % n) repeats it with a fixed period, so any n
// that isn't far from a multiple of the column count lines its copies up in
// columns or diagonal stripes. Instead each cell, in reading order, takes the
// still that clashes least with copies already placed within SCATTER_REACH
// cells (a near copy costs more than a far one, and edge to edge more than
// corner to corner, so a filter too small to keep copies apart at least
// avoids side-by-side and stacked pairs), plus a small cost for being
// used more than the least-used still, which keeps the counts even. Ties are
// broken at random, so there is no period to see. The board wraps when
// panned, so distances wrap too: the last row is checked against the first.
const SCATTER_REACH = 2;
const CLASH_SIDE = 10;   // copy directly beside, above or below
const CLASH_CORNER = 6;  // copy touching at a corner
const CLASH_NEAR = 2;    // copy one tile away
const OVERUSE_COST = 1.5;     // per use above the least-used still

function scatterTiles(n, cols, rows) {
  const cells = new Array(cols * rows);
  const uses = new Array(n).fill(0);
  const wrap = (v, size) => (v + size) % size;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cost = uses.map(u => u * OVERUSE_COST);
      for (let dr = -SCATTER_REACH; dr <= SCATTER_REACH; dr++) {
        for (let dc = -SCATTER_REACH; dc <= SCATTER_REACH; dc++) {
          const k = cells[wrap(r + dr, rows) * cols + wrap(c + dc, cols)];
          if (k === undefined) continue;
          const reach = Math.max(Math.abs(dr), Math.abs(dc));
          cost[k] += reach === 2 ? CLASH_NEAR : (dr && dc ? CLASH_CORNER : CLASH_SIDE);
        }
      }
      const lowest = Math.min(...cost);
      const best = [];
      cost.forEach((v, k) => { if (v <= lowest + 1e-6) best.push(k); });
      const pick = best[Math.floor(Math.random() * best.length)];
      cells[r * cols + c] = pick;
      uses[pick]++;
    }
  }
  return cells;
}

// --- Background Grid Shader ---
// Created on first open: a WebGL context at page load costs GPU memory for an
// overlay most visitors may never open.
function createGridBackground(canvas) {
  // The shader anti-aliases its own lines with smoothstep (no MSAA needed);
  // vUv and precision come from createFullscreenShader
  const mouse = [0.5, 0.5];
  const shader = createFullscreenShader(canvas, {
    uniforms: { uMouse: mouse, uResolution: [0, 0] },
    fragment: `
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
        
        // Interpolate crosshair color from base to hover (Brown Red)
        vec3 currentCrosshairColor = mix(crosshairBaseColor, crosshairHoverColor, influence);
        
        // Blend crosshair over the grid
        finalColor = mix(finalColor, currentCrosshairColor, crosshair);
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  });

  const targetMouse = [0.5, 0.5];
  let needsRender = true;

  return {
    resize() {
      shader.resize();
      shader.set('uResolution', [window.innerWidth, window.innerHeight]);
      needsRender = true;
    },
    setMouse(x, y) {
      targetMouse[0] = x / window.innerWidth;
      targetMouse[1] = 1.0 - y / window.innerHeight;
    },
    // The grid is static except for the crosshairs easing toward the mouse,
    // so it draws only while that ease is moving (or after a resize).
    // Tuned at 60fps; deltaRatio keeps the trail the same at 120Hz.
    tick(dr) {
      const dx = targetMouse[0] - mouse[0];
      const dy = targetMouse[1] - mouse[1];
      if (dx * dx + dy * dy < 1e-8) {
        if (dx || dy) { mouse[0] = targetMouse[0]; mouse[1] = targetMouse[1]; needsRender = true; }
      } else {
        const follow = 1 - Math.pow(1 - 0.1, dr);
        mouse[0] += dx * follow;
        mouse[1] += dy * follow;
        needsRender = true;
      }
      if (!needsRender) return;
      shader.set('uMouse', mouse);
      shader.render();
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
  // Closing: the wipe is still playing (isActive stays true so the board keeps
  // drawing under it), but the page already scrolls, a second close is
  // ignored and opening again reverses the wipe from where it is
  let isClosing = false;

  window.addEventListener('resize', () => gridBg?.resize());
  window.addEventListener('mousemove', (e) => {
    if (isActive) gridBg.setMouse(e.clientX, e.clientY);
  });

  // --- Infinite Moodboard Logic ---
  const moodboard = overlay.querySelector('.stills-moodboard-canvas');
  watchFailedStills(moodboard, '.moodboard-frame');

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

  // Make the grid large enough (15x12) so it wraps flawlessly even on 4K ultrawide monitors
  const cols = 15;
  const rows = 12;

  // Tile size reaches the CSS through these, set once rather than on 180 inline styles
  moodboard.style.setProperty('--tile-w', `${baseWidth}px`);
  moodboard.style.setProperty('--tile-h', `${baseHeight}px`);

  let items = [];
  let oldItemsForPan = [];

  // Drag-to-pan (shared/components/wrapping-canvas.js). The board moves 1.5×
  // the hand, glides after it, and a released drag coasts on, losing 8% speed
  // a frame. It keeps its place between opens. Drawing the background grid
  // rides the same frame.
  const board = createWrappingCanvas(moodboard, {
    root: overlay,
    cols, rows,
    tiles: () => items,
    leaving: () => oldItemsForPan,
    isLive: () => isActive,
    // Mobile: the board stays under the finger (1:1, a quick glide); 1.5× a
    // thumb's travel threw the photo out from under it
    lerp: isMobileLayout() ? 0.35 : 0.1,
    friction: 0.92,
    dragScale: isMobileLayout() ? 1 : 1.5,
    endDragOnLeave: true,
    onFrame: (dr) => gridBg.tick(dr),
    onOpen: (item) => openFrame(item.frame),
  });
  board.setTileSize(baseWidth, baseHeight, gap);
  board.centre();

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
    const layout = scatterTiles(dataToUse.length, cols, rows);
    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const still = dataToUse[layout[index]];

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

        items.push(board.tile(item, c, r, { frame }));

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

  // Only tiles on screen are worth animating; the rest of the 15×12 canvas is
  // out of frame.
  const isOnScreen = board.isOnScreen;
  const framesOf = (list) => board.inScreenOrder(list).map(item => item.frame);

  // Row-by-row stagger over the on-screen tiles: `perRow` seconds a row, or
  // `amount` spread across all visible rows; fromEnd starts at the bottom row.
  function rowStagger(list, { amount, perRow, fromEnd = false }) {
    const rowOf = new Map(list.map(item => [item.frame, board.screenRow(item)]));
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
  syncPillsToCategories(overlay.querySelector('.filter-pills'), stills);
  const filterPills = overlay.querySelectorAll('.filter-pill');
  let activeFilters = new Set(['all']);

  filterPills.forEach(pill => {
    // How many photos each pill shows; All counts every still, uncategorised ones included
    const filter = pill.dataset.filter;
    decoratePill(pill, {
      count: filter === 'all' ? stills.length : stills.filter((s) => s.categories.includes(filter)).length,
    });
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
        board.render();
        board.rove({ focus: hadFocus });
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
      board.render(); // Apply current wrap math to new items
      board.rove({ focus: hadFocus });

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

  const openFrame = (frame) => openStill(frame, { ids: currentData.map(still => still.id), scope: moodboard });

  moodboard.addEventListener('click', (e) => {
    if (board.wasDragged()) return;

    const frame = e.target.closest('.moodboard-frame');
    if (frame) openFrame(frame);
  });

  // Keyboard: the roving tab stop and arrow keys live in the board; focus
  // shows the hover lift plus a red ring (view-all-stills.css).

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
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || !isActive || isClosing || stillOpen) return;
    e.preventDefault();
    window.closeViewAllStills();
  });

  // --- Open / Close Logic ---
  const dialog = createDialogFocus(overlay, {
    label: 'All stills',
    initial: () => overlay.querySelector('.view-all-stills-close'),
  });
  const backStep = createBackStep(() => window.closeViewAllStills());

  function openViewAllStills(e) {
    if (e) e.preventDefault();
    if (isActive && !isClosing) return;
    // Opened again mid-close: the wipe turns round from where it is, as All
    // Works does, instead of snapping back to the bottom and starting over
    const reopening = isClosing;
    isClosing = false;

    if (!gridBg) gridBg = createGridBackground(canvas);
    gridBg.resize();
    ensureGrid();
    isActive = true;

    if (lenis) lenis.stop();
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true, id: 'stills' } }));

    overlay.classList.add('active');
    dialog.open();
    backStep.open();
    board.render();
    board.rove();

    // Only the visible tiles get the entrance; the rest are simply in place
    const shown = items.filter(isOnScreen);
    const frames = framesOf(shown);
    // The close's tweens stop here, so its finish never runs
    if (reopening) gsap.killTweensOf([overlay, ...items.map(i => i.frame)]);

    // Reduced motion: the board fades in whole, tiles already in place
    if (reduceMotion.matches) {
      gsap.set(frames, { clearProps: 'y,clipPath,opacity' });
      gsap.fromTo(overlay, { opacity: 0, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      return;
    }

    if (!reopening) {
      gsap.set(overlay, {
        opacity: 1,
        y: "100%",
        clipPath: "inset(100% 0% 0% 0%)"
      });

      gsap.set(frames, {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 80
      });
    }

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
    if (!isActive || isClosing) return;
    isClosing = true;
    board.endDrag();
    dialog.close();
    backStep.close();
    // The page scrolls again now, not after the 1.5 s wipe
    if (lenis) lenis.start();
    // The overlay wipes away under a still pointer, so no mouseout clears the label
    resetCursorHover();

    const allFrames = items.map(i => i.frame);
    const shown = items.filter(isOnScreen);
    gsap.killTweensOf(allFrames);
    gsap.killTweensOf(overlay);

    const finish = () => {
      isClosing = false;
      overlay.classList.remove('active');
      isActive = false;
      gsap.set(overlay, { clearProps: "y,clipPath,opacity" });
      gsap.set(allFrames, { clearProps: "y,clipPath" });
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
