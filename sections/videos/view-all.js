import gsap from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

export function initViewAll(lenis) {
  const viewAllBtn = document.getElementById('view-all-btn');
  const viewAllSection = document.getElementById('view-all-works');
  const gridContainer = document.querySelector('.view-all-grid');
  const gridWrapper = document.querySelector('.view-all-grid-wrapper');

  if (!viewAllBtn || !viewAllSection || !gridContainer) return;

  // ── Infinite Grid Setup ──────────────────────────────────────────
  let allTemplates = Array.from(document.querySelectorAll('.view-all-grid .grid-item'));
  allTemplates.forEach(el => el.remove()); // Remove from DOM, keep in memory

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
  let isAnimatingGrid = false; // replaces isFlipping for grid transitions
  let panX = 0, panY = 0;
  let targetPanX = 0, targetPanY = 0;
  let velocityX = 0, velocityY = 0;
  let dragStartPanX = 0, dragStartPanY = 0;
  let lastPointerX = 0, lastPointerY = 0;

  function resizeGrid() {
    itemWidth = window.innerWidth * 0.24; // 24vw
    itemHeight = window.innerWidth * 0.135; // 13.5vw
    colWidth = itemWidth + gap;
    rowHeight = itemHeight + gap;
    canvasWidth = cols * colWidth;
    canvasHeight = rows * rowHeight;

    // Center on init if closed
    if (!isPanActive) {
      targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
      targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
      panX = targetPanX;
      panY = targetPanY;
    }
  }

  window.addEventListener('resize', resizeGrid);
  resizeGrid();

  let activeFilters = new Set();
  let activeAspect = 'default';
  let sortState = 'none';

  function buildGrid(clearDOM = true) {
    if (clearDOM) gridContainer.innerHTML = '';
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
      if (sortState === 'asc') return parseInt(a.getAttribute('data-duration')) - parseInt(b.getAttribute('data-duration'));
      if (sortState === 'desc') return parseInt(b.getAttribute('data-duration')) - parseInt(a.getAttribute('data-duration'));
      return parseInt(a.getAttribute('data-original-index')) - parseInt(b.getAttribute('data-original-index'));
    });

    // Fallback if empty
    if (filteredData.length === 0) filteredData = allTemplates;

    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const itemClone = filteredData[index % filteredData.length].cloneNode(true);
        itemClone.style.display = ''; // clear any hidden states

        const x = c * colWidth;
        const y = r * rowHeight;

        itemClone.style.left = `${x}px`;
        itemClone.style.top = `${y}px`;

        gridContainer.appendChild(itemClone);

        // Click handler to open detail overlay
        itemClone.addEventListener('click', () => {
          if (Math.abs(targetPanX - dragStartPanX) > 5 || Math.abs(targetPanY - dragStartPanY) > 5) return;
          openDetailFromElement(itemClone);
        });

        items.push({ el: itemClone, x: x, y: y });
        index++;
      }
    }
  }

  buildGrid(true);

  // ── Open / Close ─────────────────────────────────────────────────
  function openViewAll(e) {
    if (e) e.preventDefault();

    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();

    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true } }));

    // Reset pan to center
    targetPanX = -canvasWidth / 2 + window.innerWidth / 2;
    targetPanY = -canvasHeight / 2 + window.innerHeight / 2;
    panX = targetPanX;
    panY = targetPanY;
    velocityX = 0; velocityY = 0;
    
    gridContainer.style.setProperty('--pan-x', `${panX}px`);
    gridContainer.style.setProperty('--pan-y', `${panY}px`);
    updatePositions(); // Apply wrap instantly

    // Wipe overlay up from bottom
    gsap.to(viewAllSection, {
      y: 0,
      duration: 1.2,
      ease: 'expo.inOut',
      onComplete: () => { isPanActive = true; }
    });

    // Entrance stagger — items burst from center outward
    const els = getSortedItemEls();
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

    document.body.style.overflow = '';
    if (lenis) lenis.start();

    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false } }));

    gsap.to(viewAllSection, {
      y: '100%',
      duration: 1.2,
      ease: 'expo.inOut'
    });
  };

  viewAllBtn.addEventListener('click', openViewAll);

  // ── Grid Update Animation (Out/In) ───────────────────────────────
  const getSortedItemEls = () => {
    // Sort items visually top-to-bottom, left-to-right based on wrapped coords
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

  function updateGridAnimated() {
    if (isAnimatingGrid) return;
    isAnimatingGrid = true;

    const oldEls = getSortedItemEls();
    oldItemsForPan = [...items]; // Keep panning old items while animating

    gsap.to(oldEls, {
      opacity: 0,
      scale: 0.8,
      duration: 0.6,
      stagger: 0.01,
      ease: 'power3.inOut',
      onComplete: () => {
        oldEls.forEach(el => el.remove());
        oldItemsForPan = [];
      }
    });

    buildGrid(false);
    updatePositions();

    const newEls = getSortedItemEls();
    gsap.fromTo(newEls,
      { opacity: 0, scale: 0.8 },
      {
        opacity: 1, scale: 1,
        duration: 0.8,
        stagger: 0.01,
        ease: 'power3.out',
        delay: 0.3,
        onComplete: () => { isAnimatingGrid = false; }
      }
    );
  }

  // ── 1. Category Filtering ────────────────────────────────────────
  const filterPills = document.querySelectorAll('.filter-pill');
  if (filterPills.length > 0) {
    filterPills.forEach(pill => {
      const text = pill.textContent;
      pill.innerHTML = `<span class="pill-text">${text}</span>`;
      const ripple = document.createElement('span');
      ripple.classList.add('pill-ripple');
      pill.appendChild(ripple);

      pill.addEventListener('click', (e) => {
        if (isAnimatingGrid) return;
        
        const rect = pill.getBoundingClientRect();
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;

        const filter = pill.getAttribute('data-filter');
        if (activeFilters.has(filter)) {
          activeFilters.delete(filter);
          pill.classList.remove('active');
        } else {
          activeFilters.add(filter);
          pill.classList.add('active');
        }
        updateGridAnimated();
      });
    });
  }

  // ── 2. Aspect Ratio Filtering ────────────────────────────────────
  const aspectToggle = document.querySelector('.aspect-toggle');
  if (aspectToggle) {
    aspectToggle.addEventListener('click', () => {
      if (isAnimatingGrid) return;
      const cur = aspectToggle.getAttribute('data-aspect-state');
      const next = cur === 'default' ? '16:9' : cur === '16:9' ? '9:16' : 'default';

      aspectToggle.setAttribute('data-aspect-state', next);
      activeAspect = next;
      updateGridAnimated();
    });
  }

  // ── 3. Duration Sorting ──────────────────────────────────────────
  const sortToggle = document.querySelector('.sort-toggle:not(.aspect-toggle)');
  if (sortToggle) {
    sortToggle.addEventListener('click', () => {
      if (isAnimatingGrid) return;
      const cur = sortToggle.getAttribute('data-sort-state');
      const next = cur === 'none' ? 'asc' : cur === 'asc' ? 'desc' : 'none';

      sortToggle.setAttribute('data-sort-state', next);
      sortState = next;
      updateGridAnimated();
    });
  }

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
      velocityX = 0;
      velocityY = 0;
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

  const updatePositions = () => {
    const applyWrap = (item) => {
      let nx = gsap.utils.wrap(-panX - colWidth, -panX + canvasWidth - colWidth, item.x);
      let ny = gsap.utils.wrap(-panY - rowHeight, -panY + canvasHeight - rowHeight, item.y);
      item.el.style.left = `${nx}px`;
      item.el.style.top = `${ny}px`;
    };

    items.forEach(applyWrap);
    oldItemsForPan.forEach(applyWrap);
  };

  gsap.ticker.add(() => {
    if (!isPanActive) return;

    if (isDragging) {
      // Velocity calculation based on drag movement
      velocityX = targetPanX - panX;
      velocityY = targetPanY - panY;
    } else {
      // Momentum coast
      targetPanX += velocityX;
      targetPanY += velocityY;
      velocityX *= 0.92;
      velocityY *= 0.92;
    }

    // Smooth lerp
    panX += (targetPanX - panX) * 0.12;
    panY += (targetPanY - panY) * 0.12;

    gridContainer.style.setProperty('--pan-x', `${panX}px`);
    gridContainer.style.setProperty('--pan-y', `${panY}px`);
    
    updatePositions();
  });

  // ── 5. Project Detail Overlay (GSAP Flip) ────────────────────────
  const detailOverlay = document.querySelector('.project-detail-overlay');
  const detailVideoContainer = document.querySelector('.detail-video-container');
  const detailOverlayBg = document.querySelector('.detail-overlay-bg');
  const detailTitle = document.querySelector('.detail-title');
  const detailDuration = document.querySelector('.detail-duration-val');
  const detailSoftware = document.querySelector('.detail-software-val');

  let activeGridItem = null;
  let activePlaceholder = null;

  function openDetailFromElement(item) {
    if (activeGridItem) return;

    activeGridItem = item;
    activePlaceholder = item.querySelector('.video-placeholder') || item.querySelector('video') || item.querySelector('img');
    if (!activePlaceholder) return;

    detailTitle.textContent = item.getAttribute('data-title') || (activePlaceholder.textContent || 'STILL');
    detailDuration.textContent = item.getAttribute('data-duration') === 'N/A'
      ? 'N/A'
      : ((item.getAttribute('data-duration') || '0') + 's');
    detailSoftware.textContent = (item.getAttribute('data-categories') || '').replace(/,/g, ', ');

    if (activePlaceholder.tagName === 'IMG') {
      detailVideoContainer.style.aspectRatio = '3 / 4';
      detailVideoContainer.style.flex = '0 0 45%';
    } else {
      detailVideoContainer.style.aspectRatio = '16 / 9';
      detailVideoContainer.style.flex = '0 0 65%';
    }

    const state = Flip.getState(activePlaceholder);
    detailVideoContainer.appendChild(activePlaceholder);
    detailOverlay.classList.add('is-active');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true } }));

    Flip.from(state, {
      duration: 0.9,
      ease: 'power4.inOut',
      absolute: true,
      scale: true,
      zIndex: 1001,
      onComplete: () => {
        if (activePlaceholder.tagName === 'VIDEO') {
          activePlaceholder.controls = true;
        }
      }
    });
  }

  window.addEventListener('open-video-detail', (e) => {
    if (e.detail && e.detail.item) {
      openDetailFromElement(e.detail.item);
    }
  });

  function closeDetail() {
    if (!activeGridItem || !activePlaceholder) return;

    if (activePlaceholder.tagName === 'VIDEO') {
      activePlaceholder.controls = false;
      activePlaceholder.pause();
    }

    const rect = detailVideoContainer.getBoundingClientRect();
    detailVideoContainer.style.width = rect.width + 'px';
    detailVideoContainer.style.height = rect.height + 'px';

    detailOverlay.classList.remove('is-active');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false } }));

    Flip.fit(activePlaceholder, activeGridItem, {
      duration: 0.8,
      ease: 'power3.inOut',
      scale: true,
      absolute: true,
      zIndex: 1001,
      onComplete: () => {
        activeGridItem.appendChild(activePlaceholder);
        gsap.set(activePlaceholder, { clearProps: 'all' });

        detailVideoContainer.style.width = '';
        detailVideoContainer.style.height = '';
        detailVideoContainer.style.aspectRatio = '';
        detailVideoContainer.style.flex = '';

        activeGridItem = null;
        activePlaceholder = null;
      }
    });
  }

  window.closeDetailOverlay = closeDetail;
  if (detailOverlayBg) detailOverlayBg.addEventListener('click', closeDetail);
}
