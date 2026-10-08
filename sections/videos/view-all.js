import gsap from 'gsap';
import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, releaseProjectVideos, bindHoverPreview } from '../../shared/media/video-playback.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import { decoratePill } from '../../shared/components/filter-pill.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Grid tiles are cloned from these templates on every rebuild, so media
// flags must be attributes: cloneNode copies attributes, not properties
// (a property-only `muted` would be lost on the clones).
function createGridTemplate(project, index) {
  const item = document.createElement('div');
  item.className = 'grid-item';
  Object.assign(item.dataset, projectDetailData(project));
  item.dataset.aspectRatio = project.aspect;
  item.dataset.originalIndex = String(index);
  item.dataset.cursor = 'VIEW';
  // Keyboard: attributes, so the clones keep them. One tile at a time takes
  // the tab stop (see Keyboard below).
  item.setAttribute('role', 'button');
  item.setAttribute('aria-label', `Open ${project.title}`);
  item.setAttribute('tabindex', '-1');

  if (project.videoUrl) {
    item.appendChild(createProjectMedia(project));
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'video-placeholder';
    placeholder.textContent = project.title;
    item.appendChild(placeholder);
  }
  return item;
}
export function initViewAll(lenis) {
  const viewAllBtn = document.getElementById('view-all-btn');
  const viewAllSection = document.getElementById('view-all-works');
  const gridContainer = document.querySelector('.view-all-grid');
  const gridWrapper = document.querySelector('.view-all-grid-wrapper');

  if (!viewAllBtn || !viewAllSection || !gridContainer) return;

  // ── Infinite Grid Setup ──────────────────────────────────────────
  let allTemplates = projects.map(createGridTemplate);

  let items = [];
  let oldItemsForPan = [];

  let itemWidth = 0;
  let itemHeight = 0;
  const gap = 4;
  let colWidth = 0;
  let rowHeight = 0;

  // 8x8 grid ensures enough items to wrap completely around any screen size
  const cols = 8;
  const rows = 8;
  let canvasWidth = 0;
  let canvasHeight = 0;

  // ── Drag-to-Pan State ────────────────────────────────────────────
  let isPanActive = false;
  let isDragging = false;
  let panX = 0, panY = 0;
  let targetPanX = 0, targetPanY = 0;
  let dragStartPanX = 0, dragStartPanY = 0;
  let lastPointerX = 0, lastPointerY = 0;
  // Last pan written to the DOM, so a resting grid costs nothing per frame
  let renderedPanX = NaN, renderedPanY = NaN;

  // The canvas follows the pointer 1:1 in distance, eased by this lerp so it
  // glides after the hand; no momentum, so it stops where the drag ends.
  // Tuned at 60fps and scaled by deltaRatio so it feels the same at 120Hz.
  const PAN_LERP = 0.12;

  // The canvas moves as one composited layer (transform only); tiles are
  // placed with GSAP x/y so the entrance and filter scale tweens compose
  // with their position instead of overwriting it.
  const setPanX = gsap.quickSetter(gridContainer, 'x', 'px');
  const setPanY = gsap.quickSetter(gridContainer, 'y', 'px');

  function resizeGrid() {
    itemWidth = window.innerWidth * 0.24; // 24vw
    itemHeight = window.innerWidth * 0.135; // 13.5vw
    colWidth = itemWidth + gap;
    rowHeight = itemHeight + gap;
    canvasWidth = cols * colWidth;
    canvasHeight = rows * rowHeight;

    // Tiles are sized in vw by CSS, so their slots must follow
    [...items, ...oldItemsForPan].forEach(placeInSlot);

    // Center on init if closed
    if (!isPanActive) {
      targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
      targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
      panX = targetPanX;
      panY = targetPanY;
    }
    renderPan();
  }

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(resizeGrid);
  });
  resizeGrid();

  let activeFilters = new Set();
  let activeAspect = 'default';
  let sortState = { key: 'none', dir: 'none' };
  let shownIds = [];

  function buildGrid(clearDOM = true) {
    if (clearDOM) {
      releaseProjectVideos(gridContainer);
      gridContainer.innerHTML = '';
    }
    items = [];

    // Filter
    let filteredData = allTemplates.filter(item => {
      const cats = item.getAttribute('data-categories')
        ? item.getAttribute('data-categories').split(',')
        : [];
      const aspect = item.getAttribute('data-aspect-ratio');

      const catMatch = activeFilters.size === 0 || cats.some(c => activeFilters.has(c));
      const aspMatch = activeAspect === 'default' || aspect === activeAspect;
      return catMatch && aspMatch;
    });

    // Sort
    filteredData.sort((a, b) => {
      if (sortState.key === 'duration') {
        const durA = parseInt(a.getAttribute('data-duration'), 10) || 0;
        const durB = parseInt(b.getAttribute('data-duration'), 10) || 0;
        if (durA !== durB) {
          return sortState.dir === 'asc' ? durA - durB : durB - durA;
        }
      } else if (sortState.key === 'year') {
        const yearA = parseInt(a.getAttribute('data-year'), 10);
        const yearB = parseInt(b.getAttribute('data-year'), 10);
        const isNaNA = Number.isNaN(yearA);
        const isNaNB = Number.isNaN(yearB);

        // Projects without a year sit at the end in both directions
        // so real dated work always anchors the top of the grid.
        if (isNaNA && !isNaNB) return 1;
        if (!isNaNA && isNaNB) return -1;
        if (!isNaNA && !isNaNB && yearA !== yearB) {
          return sortState.dir === 'desc' ? yearB - yearA : yearA - yearB;
        }
      }
      return parseInt(a.getAttribute('data-original-index'), 10) - parseInt(b.getAttribute('data-original-index'), 10);
    });

    if (filteredData.length === 0) {
      shownIds = [];
      emptyNote.show();
      return;
    }
    emptyNote.hide();
    // What the detail view's arrows page through: this filter and sort
    shownIds = filteredData.map(template => template.dataset.projectId);

    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const itemClone = filteredData[index % filteredData.length].cloneNode(true);
        itemClone.style.display = ''; // clear any hidden states

        gridContainer.appendChild(itemClone);
        observeProjectVideos(itemClone, { prime: 'hover' });

        const item = {
          el: itemClone,
          col: c,
          row: r,
          setX: gsap.quickSetter(itemClone, 'x', 'px'),
          setY: gsap.quickSetter(itemClone, 'y', 'px'),
        };
        placeInSlot(item);
        items.push(item);
        index++;
      }
    }
  }

  // Built on first open, not at page load: 64 tiles of posters and video
  // elements would otherwise sit in memory through the hero and Works.
  let isGridBuilt = false;
  function ensureGrid() {
    if (isGridBuilt) return;
    buildGrid(true);
    isGridBuilt = true;
  }

  bindHoverPreview(gridContainer, '.grid-item');

  const openTile = (item) => {
    window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item, ids: shownIds } }));
  };

  // One delegated listener survives every rebuild. A drag that moved the
  // canvas more than a few px is a pan, not a click.
  gridContainer.addEventListener('click', (e) => {
    const item = e.target.closest('.grid-item');
    if (!item) return;
    if (Math.abs(targetPanX - dragStartPanX) > 5 || Math.abs(targetPanY - dragStartPanY) > 5) return;
    openTile(item);
  });

  // ── Open / Close ─────────────────────────────────────────────────
  let isOpen = false;
  const dialog = createDialogFocus(viewAllSection, {
    label: 'All works',
    initial: () => viewAllSection.querySelector('.view-all-close'),
  });

  function openViewAll(e) {
    if (e) e.preventDefault();

    ensureGrid();
    isOpen = true;
    viewAllSection.classList.add('is-open');
    dialog.open();

    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();

    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true, id: 'works' } }));

    // Reset pan to center
    targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
    targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
    panX = targetPanX;
    panY = targetPanY;
    renderPan(); // Apply wrap instantly
    setRoving(nearestCentreItem());

    // Reduced motion: the overlay fades in over the page, tiles already in place
    if (reduceMotion.matches) {
      gsap.killTweensOf(viewAllSection);
      gsap.set(viewAllSection, { y: 0 });
      gsap.set(items.map(item => item.el), { opacity: 1, scale: 1 });
      gsap.fromTo(viewAllSection, { opacity: 0 }, {
        opacity: 1,
        duration: 0.3,
        ease: 'power1.out',
        onComplete: () => { isPanActive = true; }
      });
      return;
    }

    // Wipe overlay up from bottom
    gsap.to(viewAllSection, {
      y: 0,
      duration: 1.2,
      ease: 'expo.inOut',
      onComplete: () => { isPanActive = true; }
    });

    // Entrance stagger — on-screen items burst from center outward
    const els = sortedEls(items.filter(isOnScreen));
    gsap.fromTo(els,
      { opacity: 0, scale: 0.8 },
      {
        opacity: 1, scale: 1,
        duration: 1.2,
        stagger: { from: 'center', amount: 0.7 },
        ease: 'expo.out',
        delay: 0.55
      }
    );
  }

  window.closeViewAll = function (e) {
    if (e) e.preventDefault();

    const detailOverlay = document.querySelector('.project-detail-overlay');
    if (detailOverlay && detailOverlay.classList.contains('is-active')) {
      if (window.closeDetailOverlay) window.closeDetailOverlay();
      return;
    }

    isPanActive = false;
    isDragging = false;
    isOpen = false;
    dialog.close();

    // LEARNED: clear cursor state on every overlay close
    resetCursorHover();

    document.body.style.overflow = '';
    if (lenis) lenis.start();

    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false, id: 'works' } }));

    // Reduced motion: fades out, then parks off screen for the next open
    if (reduceMotion.matches) {
      gsap.to(viewAllSection, {
        opacity: 0,
        duration: 0.25,
        ease: 'power1.in',
        onComplete: () => {
          if (isOpen) return;
          gsap.set(viewAllSection, { y: '100%', opacity: 1 });
          viewAllSection.classList.remove('is-open');
        }
      });
      return;
    }

    gsap.to(viewAllSection, {
      y: '100%',
      duration: 1.2,
      ease: 'expo.inOut',
      // Hidden once off screen so the browser stops painting and compositing
      // it; skipped if it was reopened mid-close.
      onComplete: () => { if (!isOpen) viewAllSection.classList.remove('is-open'); }
    });
  };

  viewAllBtn.addEventListener('click', openViewAll);
  viewAllSection.querySelector('.view-all-close')?.addEventListener('click', () => window.closeViewAll());
  // Escape, like the X: closeViewAll() closes an open project first, so a
  // project over this overlay takes the first press either way. A press the
  // detail overlay already handled is skipped.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || !isOpen) return;
    e.preventDefault();
    window.closeViewAll();
  });
  // The scroll rail's ALL WORKS item (GEMINI.md contract)
  window.addEventListener('open-view-all', (e) => { if (e.detail.id === 'works') openViewAll(); });

  // ── Grid Update Animation (Out/In) ───────────────────────────────
  // Only tiles on screen (plus one tile of margin for a coasting pan) are
  // worth animating; the rest of the 8×8 canvas sits behind the vignette or
  // off screen. Reads the wrap cache, so call after updatePositions().
  const isOnScreen = (item) => {
    const sx = panX + item.wrappedX;
    const sy = panY + item.wrappedY;
    return sx < window.innerWidth + colWidth && sx > -2 * colWidth &&
      sy < window.innerHeight + rowHeight && sy > -2 * rowHeight;
  };

  // Top-to-bottom, left-to-right by on-screen position, so staggers read
  // across the visible grid (LEARNED: never stagger a wrapping grid by DOM order)
  const sortedEls = (list) => [...list]
    .sort((a, b) => Math.abs(a.wrappedY - b.wrappedY) < 10
      ? a.wrappedX - b.wrappedX
      : a.wrappedY - b.wrappedY)
    .map(i => i.el);

  const removeTile = (item) => {
    releaseProjectVideos(item.el);
    item.el.remove();
  };

  // Interruptible: a click mid-transition takes over from wherever the grid
  // is. The current set (perhaps still fading in) fades out from its current
  // opacity and scale; sets already fading out finish on their own.
  function updateGridAnimated() {
    // The focused tile is about to fade out; focus moves to the new set
    const hadFocus = gridContainer.contains(document.activeElement);
    gsap.killTweensOf(items.map(item => item.el));

    const oldShown = items.filter(isOnScreen);
    items.filter(item => !isOnScreen(item)).forEach(removeTile);
    oldItemsForPan.push(...oldShown); // Keep panning old items while animating

    // Reduced motion: the old set fades as one and the new one fades in, no
    // scale and no cascade. Otherwise 0.02 per tile keeps the old cadence of
    // ~0.08s per visible row.
    const calm = reduceMotion.matches;
    gsap.to(sortedEls(oldShown), {
      opacity: 0,
      ...(calm
        ? { duration: 0.2, ease: 'power1.in' }
        : { scale: 0.8, duration: 0.6, stagger: 0.02, ease: 'power3.inOut' }),
      onComplete: () => {
        oldShown.forEach(removeTile);
        oldItemsForPan = oldItemsForPan.filter(item => !oldShown.includes(item));
      }
    });

    buildGrid(false);
    updatePositions();
    setRoving(nearestCentreItem());
    if (hadFocus && rovingItem) rovingItem.el.focus({ preventScroll: true });

    // Fresh clones start fully visible, so off-screen ones need nothing
    gsap.fromTo(sortedEls(items.filter(isOnScreen)),
      { opacity: 0, scale: calm ? 1 : 0.8 },
      calm
        ? { opacity: 1, duration: 0.3, ease: 'power1.out', delay: 0.15 }
        : { opacity: 1, scale: 1, duration: 0.8, stagger: 0.02, ease: 'power3.out', delay: 0.3 }
    );
  }

  // ── 1. Category Filtering ────────────────────────────────────────
  // Scoped to this overlay: Stills View All has its own .filter-pill set
  const filterPills = viewAllSection.querySelectorAll('.filter-pill');
  const clearBtn = viewAllSection.querySelector('.filter-clear');
  const clearCountSpan = clearBtn ? clearBtn.querySelector('.clear-count') : null;

  // A category + aspect mix with no videos shows this, not every video. Its
  // action is a copy of the header's CLEAR ALL (n), count kept in step by
  // updateClearButton(). Only used once the grid is built, on first open.
  const noteClear = clearBtn.cloneNode(true);
  noteClear.classList.add('is-visible');
  const noteClearCount = noteClear.querySelector('.clear-count');
  const emptyNote = createEmptyNote(viewAllSection, {
    text: 'No takes match',
    action: noteClear,
    onAction: () => resetControls(),
  });

  function hasActiveState() {
    return activeFilters.size > 0 || activeAspect !== 'default' || sortState.key !== 'none';
  }

  function getActiveCount() {
    let count = activeFilters.size;
    if (activeAspect !== 'default') count++;
    if (sortState.key !== 'none') count++;
    return count;
  }

  function updateClearButton() {
    if (!clearBtn) return;
    const count = getActiveCount();
    if (count > 0) {
      if (clearCountSpan) clearCountSpan.textContent = `(${count})`;
      if (noteClearCount) noteClearCount.textContent = `(${count})`;
      clearBtn.classList.add('is-visible');
    } else {
      clearBtn.classList.remove('is-visible');
    }
  }

  function resetControls() {

    // Reset state
    activeFilters.clear();
    activeAspect = 'default';
    sortState = { key: 'none', dir: 'none' };

    // Reset DOM toggles
    if (aspectToggle) aspectToggle.setAttribute('data-aspect-state', 'default');
    if (durationToggle) durationToggle.setAttribute('data-sort-state', 'none');
    if (yearToggle) yearToggle.setAttribute('data-sort-state', 'none');

    // Reset active pills with left-to-right stagger
    const activePillEls = Array.from(viewAllSection.querySelectorAll('.filter-pill.active'));
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || activePillEls.length === 0) {
      activePillEls.forEach(pill => pill.classList.remove('active'));
    } else {
      // Stagger removing .active from left to right
      // so ripples contract sequentially across the row
      activePillEls.forEach((pill, idx) => {
        gsap.delayedCall(idx * 0.04, () => {
          pill.classList.remove('active');
        });
      });
    }

    // Hide clear button
    updateClearButton();

    // Single grid re-render at the end
    updateGridAnimated();
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', resetControls);
    updateClearButton();
  }

  if (filterPills.length > 0) {
    filterPills.forEach(pill => {
      decoratePill(pill);

      pill.addEventListener('click', () => {
        const filter = pill.getAttribute('data-filter');
        if (activeFilters.has(filter)) {
          activeFilters.delete(filter);
          pill.classList.remove('active');
        } else {
          activeFilters.add(filter);
          pill.classList.add('active');
        }
        updateClearButton();
        updateGridAnimated();
      });
    });
  }

  // ── 2. Aspect Ratio Filtering ────────────────────────────────────
  const aspectToggle = document.querySelector('.aspect-toggle');
  if (aspectToggle) {
    aspectToggle.addEventListener('click', () => {
      const cur = aspectToggle.getAttribute('data-aspect-state');
      const next = cur === 'default' ? '16:9' : cur === '16:9' ? '9:16' : 'default';

      aspectToggle.setAttribute('data-aspect-state', next);
      activeAspect = next;
      updateClearButton();
      updateGridAnimated();
    });
  }

  // ── 3. Duration & Year Sorting ────────────────────────────────────
  const durationToggle = document.querySelector('.duration-toggle');
  const yearToggle = document.querySelector('.year-toggle');

  if (durationToggle) {
    durationToggle.addEventListener('click', () => {
      let nextDir = 'none';
      if (sortState.key === 'duration') {
        nextDir = sortState.dir === 'asc' ? 'desc' : sortState.dir === 'desc' ? 'none' : 'asc';
      } else {
        nextDir = 'asc';
      }

      if (nextDir === 'none') {
        sortState = { key: 'none', dir: 'none' };
        durationToggle.setAttribute('data-sort-state', 'none');
      } else {
        sortState = { key: 'duration', dir: nextDir };
        durationToggle.setAttribute('data-sort-state', nextDir);
      }
      if (yearToggle) yearToggle.setAttribute('data-sort-state', 'none');

      updateClearButton();
      updateGridAnimated();
    });
  }

  if (yearToggle) {
    yearToggle.addEventListener('click', () => {
      let nextDir = 'none';
      if (sortState.key === 'year') {
        nextDir = sortState.dir === 'desc' ? 'asc' : sortState.dir === 'asc' ? 'none' : 'desc';
      } else {
        nextDir = 'desc'; // Newest first
      }

      if (nextDir === 'none') {
        sortState = { key: 'none', dir: 'none' };
        yearToggle.setAttribute('data-sort-state', 'none');
      } else {
        sortState = { key: 'year', dir: nextDir };
        yearToggle.setAttribute('data-sort-state', nextDir);
      }
      if (durationToggle) durationToggle.setAttribute('data-sort-state', 'none');

      updateClearButton();
      updateGridAnimated();
    });
  }

  // The toggles show their state only through the arrow and the aspect box,
  // so each one's name carries it for screen readers. Follows the state
  // attribute, which both the clicks and CLEAR ALL write.
  const TOGGLE_LABELS = [
    [aspectToggle, 'data-aspect-state', {
      default: 'Aspect ratio: all', '16:9': 'Aspect ratio: horizontal only', '9:16': 'Aspect ratio: vertical only',
    }],
    [yearToggle, 'data-sort-state', {
      none: 'Sort by year', desc: 'Year, newest first', asc: 'Year, oldest first',
    }],
    [durationToggle, 'data-sort-state', {
      none: 'Sort by duration', asc: 'Duration, shortest first', desc: 'Duration, longest first',
    }],
  ];
  TOGGLE_LABELS.forEach(([toggle, attr, labels]) => {
    if (!toggle) return;
    const sync = () => toggle.setAttribute('aria-label', labels[toggle.getAttribute(attr)]);
    sync();
    new MutationObserver(sync).observe(toggle, { attributes: true, attributeFilter: [attr] });
  });

  // ── 4. Drag-to-Pan Mechanics ─────────────────────────────────────
  if (gridWrapper) {
    gridWrapper.addEventListener('pointerdown', (e) => {
      if (!isPanActive) return;
      if (e.target.closest('.view-all-header') || e.target.closest('.sort-controls')) return;

      isDragging = true;
      gridContainer.classList.add('is-dragging');
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      dragStartPanX = targetPanX;
      dragStartPanY = targetPanY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !isPanActive) return;
      targetPanX += e.clientX - lastPointerX;
      targetPanY += e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      gridContainer.classList.remove('is-dragging');
    });

    window.addEventListener('pointercancel', () => {
      isDragging = false;
      gridContainer.classList.remove('is-dragging');
    });
  }

  // ── 5. Keyboard ──────────────────────────────────────────────────
  // One tab stop in the grid (roving tabindex): the tile nearest the screen
  // centre. Arrows step to the neighbouring tile, wrapping like the canvas
  // does, and the pan glides to centre it; Enter or Space opens it. Focus
  // shows the hover hairline (videos.css).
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
        panX + item.wrappedX + itemWidth / 2 - window.innerWidth / 2,
        panY + item.wrappedY + itemHeight / 2 - window.innerHeight / 2,
      );
      if (dist < bestDist) { best = item; bestDist = dist; }
    }
    return best;
  }

  // From the tile's on-screen spot now, so a pan still gliding is overtaken.
  // Reduced motion: the canvas jumps there instead of gliding.
  function centreOn(item) {
    targetPanX = window.innerWidth / 2 - item.wrappedX - itemWidth / 2;
    targetPanY = window.innerHeight / 2 - item.wrappedY - itemHeight / 2;
    if (reduceMotion.matches) { panX = targetPanX; panY = targetPanY; }
  }

  const KEY_STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  // The detail view leaves focus on the tile it opened from, so its ←/→
  // would reach this grid too
  let isDetailOpen = false;
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.id === 'video') isDetailOpen = e.detail.isOpen;
  });

  gridContainer.addEventListener('keydown', (e) => {
    if (isDetailOpen) return;
    const item = items.find(i => i.el === e.target);
    if (!item) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openTile(item.el);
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

  // Tab into the grid lands on whichever tile held the tab stop, which a drag
  // may since have carried off screen, and focusing it scrolls the clipped
  // wrapper. Undo that, and hand focus to the tile nearest the centre,
  // centred. Keyboard focus only: a click focuses its tile too, and must not
  // move the canvas.
  gridContainer.addEventListener('focusin', (e) => {
    if (gridWrapper) gridWrapper.scrollLeft = gridWrapper.scrollTop = 0;
    viewAllSection.scrollLeft = viewAllSection.scrollTop = 0;
    if (gridContainer.contains(e.relatedTarget) || !e.target.matches(':focus-visible')) return;
    const centre = nearestCentreItem();
    if (!centre) return;
    setRoving(centre);
    if (centre.el !== e.target) centre.el.focus({ preventScroll: true });
    centreOn(centre);
  });

  // A tile's home slot on the unwrapped canvas. Clearing the cached wrap
  // forces the next updatePositions() to write it.
  function placeInSlot(item) {
    item.x = item.col * colWidth;
    item.y = item.row * rowHeight;
    item.wrappedX = NaN;
    item.wrappedY = NaN;
  }

  // wrap() only ever shifts a tile by whole canvas widths, so its wrapped
  // position changes on the few frames it crosses an edge. Writing only then
  // keeps per-frame work to the canvas transform: no layout, no tile restyle.
  function applyWrap(item) {
    const nx = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, item.x);
    const ny = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, item.y);
    if (nx !== item.wrappedX) { item.setX(nx); item.wrappedX = nx; }
    if (ny !== item.wrappedY) { item.setY(ny); item.wrappedY = ny; }
  }

  function updatePositions() {
    items.forEach(applyWrap);
    oldItemsForPan.forEach(applyWrap);
  }

  function renderPan() {
    setPanX(panX);
    setPanY(panY);
    renderedPanX = panX;
    renderedPanY = panY;
    updatePositions();
  }

  gsap.ticker.add(() => {
    if (!isPanActive) return;

    const dr = gsap.ticker.deltaRatio(60);

    // Smooth lerp, snapped once it's within a twentieth of a px
    const lerp = 1 - Math.pow(1 - PAN_LERP, dr);
    panX = Math.abs(targetPanX - panX) < 0.05 ? targetPanX : panX + (targetPanX - panX) * lerp;
    panY = Math.abs(targetPanY - panY) < 0.05 ? targetPanY : panY + (targetPanY - panY) * lerp;

    if (panX === renderedPanX && panY === renderedPanY) return;
    renderPan();
  });
}
