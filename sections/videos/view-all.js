import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, releaseProjectVideos, bindHoverPreview } from '../../shared/media/video-playback.js';
import { resetCursorHover } from '../../shared/cursor/cursor.js';
import { decoratePill, syncPillsToCategories } from '../../shared/components/filter-pill.js';
import { createEmptyNote } from '../../shared/components/empty-note.js';
import { createDialogFocus } from '../../shared/components/dialog-focus.js';
import { createWrappingCanvas } from '../../shared/components/wrapping-canvas.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { createBackStep } from '../../shared/layout/back-button.js';

gsap.registerPlugin(Flip);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = isMobileLayout();
// A tile's width as a share of the screen's (view-all.css sizes it the same).
// A phone gets a tile big enough to tell one film from another and to tap.
const TILE_VW = mobile ? 0.62 : 0.24;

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
    item.appendChild(createProjectMedia(project, { lazy: true }));
    // The name, shown on hover and focus (view-all.css). Hidden from screen
    // readers: the aria-label already says it. A placeholder tile already
    // prints its title, so it gets none.
    const name = document.createElement('span');
    name.className = 'grid-item-title';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = project.title;
    item.appendChild(name);
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'video-placeholder';
    placeholder.textContent = project.title;
    item.appendChild(placeholder);
  }
  return item;
}

// Rect tests against the list's scroll box. A flight only starts or lands
// below its top edge: the box clips there, under the header.
const below = (r, box) => r.top >= box.top - 1;
const overlaps = (r, box) => r.bottom > box.top && r.top < box.bottom;

export function initViewAll(lenis) {
  const viewAllBtn = document.getElementById('view-all-btn');
  const viewAllSection = document.getElementById('view-all-works');
  const gridContainer = document.querySelector('.view-all-grid');
  const gridWrapper = document.querySelector('.view-all-grid-wrapper');
  const listScroller = viewAllSection?.querySelector('.view-all-list');
  const listGrid = viewAllSection?.querySelector('.view-all-list-grid');
  const hint = viewAllSection?.querySelector('.view-all-drag-hint');

  if (!viewAllBtn || !viewAllSection || !gridContainer || !listScroller || !listGrid) return;

  // ── Two layouts ──────────────────────────────────────────────────
  // At rest (no filter, no sort) All Works is the infinite canvas: every
  // video, repeating as it wraps. Any filter or sort swaps it for the
  // finite list: each match once, in reading order, so a short filter shows
  // no repeats and a sort has a first tile. CLEAR ALL brings the canvas back.
  let mode = 'canvas';
  // List → canvas: tiles are still landing on the canvas, which holds still
  let isLanding = false;

  // ── Infinite Grid Setup ──────────────────────────────────────────
  let allTemplates = projects.map(createGridTemplate);

  let items = [];

  // 8x8 grid ensures enough items to wrap completely around any screen size
  const cols = 8;
  const rows = 8;

  // Drag-to-pan (shared/components/wrapping-canvas.js). The canvas follows
  // the pointer 1:1, gliding after the hand; no momentum, so it stops where
  // the drag ends. Tiles count as on screen one tile past each edge, so a
  // pan still gliding animates the tiles it brings in.
  // Mobile: a finger pans it, so the board stays under the finger (a quick
  // glide, not the mouse's lazy one) and coasts on release like any native
  // scroll; stopping dead where a flick lets go reads as a broken scroll.
  let isPanActive = false;
  const board = createWrappingCanvas(gridContainer, {
    root: viewAllSection,
    cols, rows,
    tiles: () => items,
    isLive: () => isPanActive && mode === 'canvas' && !isLanding,
    lerp: mobile ? 0.35 : 0.12,
    friction: mobile ? 0.94 : 0,
    margin: 1,
    dragSurface: gridWrapper,
    ignoreDrag: (target) => !!target.closest('.view-all-header, .sort-controls'),
    onOpen: (item) => openTile(item.el),
    // The detail view leaves focus on the tile it opened from, so its ←/→
    // would reach this grid too
    keysBlocked: () => isDetailOpen,
  });

  function resizeGrid() {
    // Tiles are sized in vw by CSS (24vw × 13.5vw; 62vw × 34.875vw on a
    // phone, view-all.css), so their slots follow
    board.setTileSize(window.innerWidth * TILE_VW, window.innerWidth * TILE_VW * 9 / 16, 4);
    // Center on init if closed
    if (!isPanActive) board.centre();
    board.render();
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
  let shownIds = projects.map(p => p.id);

  // The templates the controls let through, in display order
  function filteredTemplates() {
    const filtered = allTemplates.filter(item => {
      const cats = item.getAttribute('data-categories')
        ? item.getAttribute('data-categories').split(',')
        : [];
      const aspect = item.getAttribute('data-aspect-ratio');

      const catMatch = activeFilters.size === 0 || cats.some(c => activeFilters.has(c));
      const aspMatch = activeAspect === 'default' || aspect === activeAspect;
      return catMatch && aspMatch;
    });

    filtered.sort((a, b) => {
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
    return filtered;
  }

  // The canvas only ever shows every video, in array order
  function buildCanvas() {
    clearCanvas();
    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const itemClone = allTemplates[index % allTemplates.length].cloneNode(true);

        gridContainer.appendChild(itemClone);
        observeProjectVideos(itemClone, { prime: 'hover' });

        items.push(board.tile(itemClone, c, r));
        index++;
      }
    }
  }

  // The list never needs the canvas, so its 64 tiles go while it's up
  function clearCanvas() {
    releaseProjectVideos(gridContainer);
    gridContainer.innerHTML = '';
    items = [];
  }

  // Built on first open, not at page load: 64 tiles of posters and video
  // elements would otherwise sit in memory through the hero and Works.
  let isGridBuilt = false;
  function ensureGrid() {
    if (isGridBuilt) return;
    buildCanvas();
    isGridBuilt = true;
  }

  // ── Finite list ──────────────────────────────────────────────────
  // One tile per project, made the first time a filter shows it and kept:
  // a later filter hides it (display: none) rather than removing it, so
  // Flip can fade it out and back in.
  const listTiles = new Map();
  function listTileFor(template) {
    const id = template.dataset.projectId;
    let el = listTiles.get(id);
    if (!el) {
      el = template.cloneNode(true);
      el.tabIndex = 0; // a finite list in reading order: every tile is a tab stop
      listGrid.appendChild(el);
      observeProjectVideos(el, { prime: 'hover' });
      listTiles.set(id, el);
    }
    return el;
  }

  function layoutList(shown) {
    const all = [...listTiles.values()];
    const shownEls = shown.map(listTileFor);
    gsap.killTweensOf([...listTiles.values()]);
    gsap.set([...listTiles.values()], { clearProps: 'transform,opacity,zIndex' });
    all.forEach(el => { el.style.display = 'none'; });
    shownEls.forEach(el => {
      el.style.display = '';
      listGrid.appendChild(el);
    });
    return shownEls;
  }

  // Its own smooth scroll, like the page's: the page's Lenis is stopped
  // while the overlay is open, and the section's data-lenis-prevent sits
  // outside this wrapper, so it doesn't reach this one.
  const listLenis = new Lenis({ wrapper: listScroller, content: listGrid, lerp: 0.1, smoothWheel: true });
  gsap.ticker.add((time) => {
    if (isOpen && mode === 'list') listLenis.raf(time * 1000);
  });
  const listToTop = () => listLenis.scrollTo(0, { immediate: true, force: true });

  const shownListEls = () => [...listGrid.children].filter(el => el.style.display !== 'none');

  // Bottom-left: the drag instruction on the canvas, the count on the list
  const dragHintText = hint ? hint.textContent : '';
  const pad = (n) => String(n).padStart(2, '0');
  function updateHint(count) {
    if (!hint) return;
    const text = mode === 'list' ? `${pad(count)} / ${pad(projects.length)} · Scroll` : dragHintText;
    if (hint.textContent === text) return;
    hint.textContent = text;
    if (!reduceMotion.matches) gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
  }

  bindHoverPreview(gridContainer, '.grid-item');
  bindHoverPreview(listGrid, '.grid-item');

  const openTile = (item) => {
    window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item, ids: shownIds } }));
  };

  // One delegated listener survives every rebuild. A drag that moved the
  // canvas more than a few px is a pan, not a click.
  gridContainer.addEventListener('click', (e) => {
    const item = e.target.closest('.grid-item');
    if (!item || board.wasDragged()) return;
    openTile(item);
  });

  listGrid.addEventListener('click', (e) => {
    const item = e.target.closest('.grid-item');
    if (item) openTile(item);
  });
  listGrid.addEventListener('keydown', (e) => {
    if (isDetailOpen || (e.key !== 'Enter' && e.key !== ' ')) return;
    if (!e.target.matches('.grid-item')) return;
    e.preventDefault();
    openTile(e.target);
  });

  // ── Open / Close ─────────────────────────────────────────────────
  let isOpen = false;
  const dialog = createDialogFocus(viewAllSection, {
    label: 'All works',
    initial: () => viewAllSection.querySelector('.view-all-close'),
  });
  const backStep = createBackStep(() => window.closeViewAll());

  function openViewAll(e) {
    if (e) e.preventDefault();

    ensureGrid();
    isOpen = true;
    viewAllSection.classList.add('is-open');
    dialog.open();
    backStep.open();

    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();

    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true, id: 'works' } }));

    // Reset pan to center, and the list to its top
    board.centre();
    board.render(); // Apply wrap instantly
    board.rove();
    listToTop();

    const box = listScroller.getBoundingClientRect();
    const entering = mode === 'list'
      ? shownListEls().filter(el => overlaps(el.getBoundingClientRect(), box))
      : sortedEls(items.filter(isOnScreen));

    // Reduced motion: the overlay fades in over the page, tiles already in place
    if (reduceMotion.matches) {
      gsap.killTweensOf(viewAllSection);
      gsap.set(viewAllSection, { y: 0 });
      gsap.set(entering, { opacity: 1, scale: 1 });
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

    // Entrance stagger: the canvas bursts from the centre outward, the list
    // reads in from its first tile
    gsap.fromTo(entering,
      { opacity: 0, scale: 0.8 },
      {
        opacity: 1, scale: 1,
        duration: 1.2,
        stagger: mode === 'list' ? 0.04 : { from: 'center', amount: 0.7 },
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
    // Already closing (X clicked twice): restarting the slide made it stutter
    if (!isOpen) return;

    isPanActive = false;
    board.endDrag();
    isOpen = false;
    dialog.close();
    backStep.close();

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

  // ── Layout changes ───────────────────────────────────────────────
  // Only tiles on screen are worth animating; the rest of the 8×8 canvas
  // sits behind the vignette or off screen.
  const isOnScreen = board.isOnScreen;
  const sortedEls = (list) => board.inScreenOrder(list).map(i => i.el);

  // Curves by role: a tile travelling between the two layouts moves like a
  // camera (expo in-out, slow start, hard settle); a tile reshuffled within
  // the list is shorter and softer (power3 in-out); arrivals ease out,
  // departures ease in and go first so the arrivals have the stage.
  const FLIGHT = { duration: 0.9, ease: 'expo.inOut' };
  const SHUFFLE = { duration: 0.7, ease: 'power3.inOut' };
  const ARRIVE = { opacity: 1, scale: 1, duration: 0.8, stagger: 0.02, ease: 'power3.out' };
  const DEPART = { opacity: 0, scale: 0.8, duration: 0.5, stagger: 0.015, ease: 'power3.in' };

  // Interruptible: a click mid-change lands the change in flight first, so
  // the next one starts from settled tiles.
  let change = null;
  function settle() {
    if (change) change.progress(1, false).kill();
    change = null;
  }

  // The tile that travels: of the copies in `from` showing the same project,
  // the nearest one not already taken. Returns [copy, its rect].
  function pickCopy(id, rect, from, taken) {
    let best = null;
    let bestRect = null;
    let bestDist = Infinity;
    for (const el of from) {
      if (taken.has(el) || el.dataset.projectId !== id) continue;
      const r = el.getBoundingClientRect();
      const dist = Math.hypot(r.left - rect.left, r.top - rect.top);
      if (dist < bestDist) { best = el; bestRect = r; bestDist = dist; }
    }
    if (best) taken.add(best);
    return [best, bestRect];
  }

  // A list tile drawn over `rect`, to tween back to its own slot (or onward)
  const offsetTo = (rect, own) => ({
    x: rect.left - own.left,
    y: rect.top - own.top,
    scale: rect.width / own.width,
    transformOrigin: '0 0',
    zIndex: 4,
  });

  // Canvas → list. Each project on screen in both layouts flies from its
  // nearest canvas copy into its slot in the list; the other copies (the
  // repeats, and anything filtered out) fall away, and list tiles with no
  // copy on screen arrive in reading order.
  function enterList(shown) {
    const calm = reduceMotion.matches;
    const box = listScroller.getBoundingClientRect();
    const onScreen = items.filter(isOnScreen);
    const sources = calm ? [] : onScreen.map(t => t.el).filter(el => below(el.getBoundingClientRect(), box));

    mode = 'list';
    board.endDrag();
    viewAllSection.classList.add('is-list');
    listScroller.classList.add('is-shown');
    listToTop();
    const els = layoutList(shown);

    gsap.killTweensOf(items.map(t => t.el));
    const taken = new Set();
    const flights = [];
    const arriving = [];
    els.forEach(el => {
      const own = el.getBoundingClientRect();
      if (!overlaps(own, box)) return; // below the fold: already in place
      const [copy, from] = pickCopy(el.dataset.projectId, own, sources, taken);
      if (copy) flights.push([el, copy, from, own]);
      else arriving.push(el);
    });

    const tl = gsap.timeline({ onComplete: clearCanvas });
    const leaving = sortedEls(onScreen.filter(t => !taken.has(t.el)));
    if (calm) {
      tl.to(onScreen.map(t => t.el), { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0);
      tl.fromTo(arriving, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.15);
    } else {
      tl.to(leaving, DEPART, 0);
      flights.forEach(([el, copy, from, own]) => {
        tl.set(copy, { opacity: 0 }, 0);
        tl.fromTo(el, offsetTo(from, own), { x: 0, y: 0, scale: 1, ...FLIGHT, clearProps: 'zIndex' }, 0);
      });
      tl.fromTo(arriving, { opacity: 0, scale: 0.8 }, ARRIVE, 0.35);
    }
    change = tl;
  }

  // List → canvas, the same in reverse: the canvas comes back centred, and
  // each list tile on screen flies to the nearest copy of itself there,
  // which takes over once it lands. The rest of the list falls away and the
  // canvas fills in around the arrivals.
  function enterCanvas(hadFocus) {
    const calm = reduceMotion.matches;
    const box = listScroller.getBoundingClientRect();
    const listEls = shownListEls().filter(el => overlaps(el.getBoundingClientRect(), box));
    const sources = calm ? [] : listEls.filter(el => below(el.getBoundingClientRect(), box));

    mode = 'canvas';
    isLanding = true;
    viewAllSection.classList.remove('is-list');
    buildCanvas();
    board.centre();
    board.render();
    board.rove({ focus: hadFocus });

    const onScreen = items.filter(isOnScreen);
    const taken = new Set();
    const flights = [];
    const arriving = [];
    onScreen.forEach(t => {
      const spot = t.el.getBoundingClientRect();
      const [el, from] = below(spot, box) ? pickCopy(t.el.dataset.projectId, spot, sources, taken) : [null];
      if (el) flights.push([el, t.el, from, spot]);
      else arriving.push(t);
    });

    const tl = gsap.timeline({
      onComplete: () => {
        listScroller.classList.remove('is-shown');
        gsap.set([...listTiles.values()], { clearProps: 'transform,opacity,zIndex' });
      }
    });
    // The canvas takes the drag again once the flights land, not after the
    // last arrival
    tl.call(() => { isLanding = false; }, null, calm ? 0 : FLIGHT.duration);
    const leaving = listEls.filter(el => !taken.has(el));
    if (calm) {
      tl.to(listEls, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0);
      tl.fromTo(onScreen.map(t => t.el), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.15);
    } else {
      tl.to(leaving, DEPART, 0);
      flights.forEach(([el, copy, from, spot]) => {
        tl.set(copy, { opacity: 0 }, 0);
        tl.fromTo(el, { transformOrigin: '0 0', zIndex: 4 }, { ...offsetTo(spot, from), ...FLIGHT }, 0);
        tl.set(copy, { opacity: 1 }, FLIGHT.duration);
        tl.set(el, { opacity: 0 }, FLIGHT.duration);
      });
      tl.fromTo(sortedEls(arriving), { opacity: 0, scale: 0.8 }, ARRIVE, 0.35);
    }
    change = tl;
  }

  // List → list: the tiles that stay slide to their new slots, and the list
  // starts again from its top, so a new sort reads from its first tile.
  function updateList(shown) {
    const state = Flip.getState([...listTiles.values()]);
    listToTop();
    layoutList(shown);
    if (reduceMotion.matches) {
      change = gsap.fromTo(listGrid, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      return;
    }
    change = Flip.from(state, {
      targets: [...listTiles.values()],
      ...SHUFFLE,
      absolute: true,
      onEnter: els => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { ...ARRIVE, delay: 0.2 }),
      onLeave: els => gsap.to(els, { ...DEPART, stagger: 0 }),
    });
  }

  function updateGridAnimated() {
    settle();
    // The focused tile may be about to go; focus moves to the new set
    const hadFocus = gridContainer.contains(document.activeElement) || listGrid.contains(document.activeElement);

    const shown = filteredTemplates();
    // What the detail view's arrows page through: this filter and sort
    shownIds = shown.map(template => template.dataset.projectId);
    if (shown.length) emptyNote.hide();
    else emptyNote.show();

    if (getActiveCount() > 0) {
      if (mode === 'list') updateList(shown);
      else enterList(shown);
      const focused = document.activeElement;
      if (hadFocus && (!listGrid.contains(focused) || focused.style.display === 'none')) {
        const first = shownListEls()[0];
        if (first) first.focus({ preventScroll: true });
      }
    } else if (mode === 'list') {
      enterCanvas(hadFocus);
    }
    updateHint(shown.length);
  }

  // ── 1. Category Filtering ────────────────────────────────────────
  // Scoped to this overlay: Stills View All has its own .filter-pill set
  syncPillsToCategories(viewAllSection.querySelector('.filter-pills'), projects);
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
      const filter = pill.dataset.filter;
      decoratePill(pill, { count: projects.filter((p) => p.categories.includes(filter)).length });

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

  // Hover previews the state a click would set (view-all.css). Straight after
  // a click the toggle already shows it, so the preview waits for the pointer
  // to leave instead of jumping on to the state after
  // A finger has no hover to preview with, and the :hover a tap leaves behind
  // would show the next state at half ink as if it were set: on a phone the
  // toggles are always "just set", so only the real state ever shows.
  [aspectToggle, yearToggle, durationToggle].forEach((toggle) => {
    if (!toggle) return;
    if (mobile) {
      toggle.classList.add('is-just-set');
      return;
    }
    toggle.addEventListener('click', () => toggle.classList.add('is-just-set'));
    toggle.addEventListener('pointerleave', () => toggle.classList.remove('is-just-set'));
  });

  // ── 4. Keyboard ──────────────────────────────────────────────────
  // On the canvas, roving tab stop and arrow keys live in the wrapping
  // canvas; the list is plain tab order. Focus shows the hover hairline
  // (videos.css).
  let isDetailOpen = false;
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.id === 'video') isDetailOpen = e.detail.isOpen;
  });
}
