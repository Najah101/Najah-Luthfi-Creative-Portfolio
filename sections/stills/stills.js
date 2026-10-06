import gsap from 'gsap';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { openStill } from './still-viewer.js';

export function initStills() {
  const stillsSection = document.querySelector('.stills-section');
  if (!stillsSection) return;

  const rowStills = stills.filter(still => still.featured);
  // The viewer's arrows page through the row's stills in row order
  const rowStillIds = rowStills.map(still => still.id);

  const wrapperContainer = document.createElement('div');
  wrapperContainer.className = 'stills-row-wrapper';

  const rowContainer = document.createElement('div');
  rowContainer.className = 'stills-row';

  // 3 sets for infinite looping safely
  const numSets = 3;
  let originalWidth = 0;

  for (let i = 0; i < numSets; i++) {
    rowStills.forEach((still, idx) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'still-item';
      wrapper.dataset.stillId = still.id;

      const img = document.createElement('img');
      img.src = stillUrl(still, 'md');
      img.alt = still.alt || `STILL ${idx + 1}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.draggable = false;

      wrapper.appendChild(img);
      rowContainer.appendChild(wrapper);
    });
  }

  wrapperContainer.appendChild(rowContainer);
  stillsSection.appendChild(wrapperContainer);

  // Owned by Stills (the videos carousel drives the shared #motion-blur; writing
  // to it from here made the two fight every frame). Horizontal-only
  // stdDeviation = a directional blur along the drag. It sits on the
  // viewport-wide wrapper, not the ~22 000px row, so the filtered area is one
  // screen of tiles; the wrapper clips, so the region needs no x margin.
  const fxDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  fxDefs.setAttribute('class', 'stills-fx-defs');
  fxDefs.setAttribute('aria-hidden', 'true');
  fxDefs.innerHTML = `
    <filter id="stills-motion-blur" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0 0" />
    </filter>
  `;
  stillsSection.appendChild(fxDefs);
  const blurFe = fxDefs.querySelector('feGaussianBlur');

  const items = [...rowContainer.querySelectorAll('.still-item')];

  const cursor = document.getElementById('custom-cursor');
  const cursorText = cursor ? cursor.querySelector('.cursor-text') : null;
  let isHovering = false;
  let moveTimeout = null;
  let isDragging = false;

  // Driven by hand on purpose (Najah), not through data-cursor: the label
  // flips to DRAG while the pointer moves so visitors discover the row
  // drags, then settles back to VIEW once it stops.
  wrapperContainer.addEventListener('mouseenter', () => {
    isHovering = true;
    if (cursor) {
      cursor.classList.add('is-hovering-btn');
      if (cursorText) cursorText.textContent = 'VIEW';
    }
  });

  wrapperContainer.addEventListener('mousemove', () => {
    if (!isHovering) return;

    if (cursorText) cursorText.textContent = 'DRAG';

    clearTimeout(moveTimeout);
    moveTimeout = setTimeout(() => {
      if (isHovering && !isDragging && cursorText) {
        cursorText.textContent = 'VIEW';
      }
    }, 150);
  });

  wrapperContainer.addEventListener('mouseleave', () => {
    isHovering = false;
    clearTimeout(moveTimeout);
    if (cursor) {
      cursor.classList.remove('is-hovering-btn');
      if (cursorText) cursorText.textContent = '';
    }
    isDragging = false;
  });

  let startX = 0;
  let targetVirtualScroll = 0;
  let virtualScroll = 0;
  let dragStartX = 0;
  let previousVirtualScroll = 0;
  // px per frame at 60fps; scaled by deltaRatio so 120Hz screens don't run double speed
  let autoScrollSpeed = 0.8;
  // Glide after the hand, tuned at 60fps
  const SCROLL_LERP = 0.1;

  wrapperContainer.addEventListener('pointerdown', (e) => {
    isDragging = true;
    startX = e.clientX;
    dragStartX = targetVirtualScroll;
  });

  const globalMouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  window.addEventListener('pointermove', (e) => {
    globalMouse.x = e.clientX;
    globalMouse.y = e.clientY;

    if (!isDragging) return;
    const dx = e.clientX - startX;
    targetVirtualScroll = dragStartX - dx * 1.5;

    if (e.movementX !== 0) {
      autoScrollSpeed = e.movementX < 0 ? Math.abs(autoScrollSpeed) : -Math.abs(autoScrollSpeed);
    }
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  window.addEventListener('pointercancel', () => {
    isDragging = false;
  });

  // Trackpad / Mousewheel horizontal scroll support
  wrapperContainer.addEventListener('wheel', (e) => {
    // Only intercept horizontal scrolling (trackpad swipe or shift+scroll)
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault(); // Stop browser back/forward navigation or side-scroll

      const scrollDelta = e.deltaX;
      targetVirtualScroll += scrollDelta * 1.5;

      // Update auto-scroll direction based on wheel direction
      if (scrollDelta !== 0) {
        autoScrollSpeed = scrollDelta > 0 ? Math.abs(autoScrollSpeed) : -Math.abs(autoScrollSpeed);
      }
    }
    // If vertical scrolling, do nothing and let the page scroll normally
  }, { passive: false });

  // Click to view logic
  wrapperContainer.addEventListener('click', (e) => {
    // Distinguish click from drag
    if (Math.abs(targetVirtualScroll - dragStartX) > 5) return;

    const item = e.target.closest('.still-item');
    if (!item) return;
    // detailStateChange reports closed as the close flight starts, but the photo
    // is still flying back to this tile then; a row that moved under it would
    // make it chase a moving target. Hold the row from the click until it lands.
    openOverlays.add('still-flight');
    openStill(item, {
      ids: rowStillIds,
      scope: wrapperContainer,
      onClosed: () => openOverlays.delete('still-flight'),
    });
  });

  // Layout is read here only (load, resize), never per frame. offsetLeft ignores
  // the row's transform, so `left` is each tile's home position in the row (the
  // row starts at the wrapper's left edge); the ticker adds the current scroll
  // and the wrapper's on-screen rect. The row only moves in x, so `top` holds.
  let itemBoxes = [];
  function measure() {
    const setLength = rowStills.length;
    if (items[setLength]) originalWidth = items[setLength].offsetLeft - items[0].offsetLeft;
    const wrapperTop = wrapperContainer.getBoundingClientRect().top;
    itemBoxes = items.map(item => ({
      el: item,
      left: item.offsetLeft - items[0].offsetLeft,
      top: item.getBoundingClientRect().top - wrapperTop,
      width: item.offsetWidth,
    }));
  }

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measure);
  });

  // The row runs only while it can be seen: on screen (it lives in the contact
  // runway, which IntersectionObserver follows through the transform) and not
  // covered by a View All or the detail overlay.
  let isInView = false;
  new IntersectionObserver(([entry]) => { isInView = entry.isIntersecting; })
    .observe(stillsSection);

  const openOverlays = new Set();
  window.addEventListener('viewAllStateChange', (e) => {
    if (e.detail.isOpen) openOverlays.add(e.detail.id);
    else openOverlays.delete(e.detail.id);
  });
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.isOpen) openOverlays.add('detail');
    else openOverlays.delete('detail');
  });

  const setRowX = gsap.quickSetter(rowContainer, 'x', 'px');

  // Blur turns on above BLUR_ON and off below BLUR_OFF. The gap keeps it from
  // flickering on and off near the threshold, and below it the filter is gone
  // entirely, so the idle auto-scroll is a bare compositor transform.
  const BLUR_ON = 0.6;
  const BLUR_OFF = 0.3;
  let blurOn = false;
  let renderedBlur = 0;

  function renderBlur(amount) {
    if (!blurOn && amount > BLUR_ON) {
      blurOn = true;
      wrapperContainer.style.filter = 'url(#stills-motion-blur)';
    } else if (blurOn && amount < BLUR_OFF) {
      blurOn = false;
      wrapperContainer.style.filter = '';
    }
    // Each stdDeviation write re-filters the wrapper, so write only on a visible change
    const rounded = blurOn ? Math.round(amount * 10) / 10 : 0;
    if (rounded !== renderedBlur) {
      blurFe.setAttribute('stdDeviation', `${rounded} 0`);
      renderedBlur = rounded;
    }
  }

  // The border glow follows the pointer (opacity 0 unless hovered, see CSS), so
  // it is only worth writing while hovered, and only for tiles on screen.
  function renderGlow(wrappedScroll) {
    const rect = wrapperContainer.getBoundingClientRect();
    for (const box of itemBoxes) {
      const left = rect.left + box.left - wrappedScroll;
      if (left + box.width < 0 || left > window.innerWidth) continue;
      box.el.style.setProperty('--mouse-x', `${globalMouse.x - left}px`);
      box.el.style.setProperty('--mouse-y', `${globalMouse.y - rect.top - box.top}px`);
    }
  }

  gsap.ticker.add(() => {
    if (!isInView || openOverlays.size) return;
    if (originalWidth === 0) measure();
    if (originalWidth === 0) return;

    const dr = gsap.ticker.deltaRatio(60);

    if (!isDragging) {
      targetVirtualScroll += autoScrollSpeed * dr;
    }

    virtualScroll += (targetVirtualScroll - virtualScroll) * (1 - Math.pow(1 - SCROLL_LERP, dr));

    // Per-60fps-frame velocity, so the blur reads the same at any refresh rate
    const velocity = (virtualScroll - previousVirtualScroll) / dr;
    previousVirtualScroll = virtualScroll;

    renderBlur(Math.min(Math.abs(velocity) * 0.3, 15));

    const wrappedScroll = gsap.utils.wrap(0, originalWidth, virtualScroll);
    setRowX(-wrappedScroll);

    if (isHovering) renderGlow(wrappedScroll);
  });
}
