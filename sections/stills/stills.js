import gsap from 'gsap';

export function initStills() {
  const stillsSection = document.querySelector('.stills-section');
  if (!stillsSection) return;

  const imagePaths = [
    '/stills/Generated Image (4).jpg',
    '/stills/Generated Image (5).jpg',
    '/stills/Generated Image (6).jpg',
    '/stills/Generated Image (7).jpg',
    '/stills/Generated Image (8).jpg',
    '/stills/Generated Image (9).jpg',
    '/stills/Generated Image (10).jpg',
    '/stills/Generated Image (11).jpg',
    '/stills/Generated Image (12).jpg',
    '/stills/Generated Image (13).jpg',
    '/stills/Pixel Stretch (1).jpg',
    '/stills/Pixel Stretch (2).jpg',
    '/stills/Pixel Stretch (3).jpg',
    '/stills/Pixel Stretch (4).png',
    '/stills/Pixel Stretch (5).png'
  ];

  const wrapperContainer = document.createElement('div');
  wrapperContainer.className = 'stills-row-wrapper';

  const rowContainer = document.createElement('div');
  rowContainer.className = 'stills-row';
  
  rowContainer.style.filter = 'url(#motion-blur)';

  // 3 sets for infinite looping safely
  const numSets = 3; 
  let originalWidth = 0; 

  for (let i = 0; i < numSets; i++) {
    imagePaths.forEach((path, idx) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'still-item';
      
      const img = document.createElement('img');
      img.src = path;
      img.alt = `STILL ${idx + 1}`;
      img.loading = 'lazy';
      
      wrapper.appendChild(img);
      rowContainer.appendChild(wrapper);
    });
  }

  wrapperContainer.appendChild(rowContainer);
  stillsSection.appendChild(wrapperContainer);

  const cursor = document.getElementById('custom-cursor');
  const cursorText = cursor ? cursor.querySelector('.cursor-text') : null;
  let isHovering = false;
  let moveTimeout = null;
  let isDragging = false;

  wrapperContainer.addEventListener('mouseenter', () => {
    isHovering = true;
    if (cursor) {
      cursor.classList.add('is-hovering-btn');
      if (cursorText) cursorText.textContent = 'VIEW';
    }
  });

  wrapperContainer.addEventListener('mousemove', (e) => {
    if (!isHovering) return;
    
    const isHoveringImage = e.target.closest('.still-item');
    
    if (cursorText) {
      if (isHoveringImage && !isDragging) {
        cursorText.textContent = 'VIEW';
      } else {
        cursorText.textContent = 'DRAG';
      }
    }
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
  let autoScrollSpeed = 0.8;
  const blurFilter = document.querySelector('#motion-blur .motion-blur-fe');

  wrapperContainer.addEventListener('pointerdown', (e) => {
    isDragging = true;
    startX = e.clientX;
    dragStartX = targetVirtualScroll;
  });

  let globalMouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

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
    if (item) {
      const img = item.querySelector('img');
      const mockItem = document.createElement('div');
      mockItem.dataset.title = img.alt || 'STILL';
      mockItem.dataset.duration = 'N/A';
      mockItem.dataset.categories = 'Stills';
      
      const mockImg = document.createElement('img');
      mockImg.src = img.src;
      mockItem.appendChild(mockImg);

      window.dispatchEvent(new CustomEvent('open-video-detail', { 
        detail: { item: mockItem } 
      }));
    }
  });

  function calculateWidth() {
    const items = rowContainer.querySelectorAll('.still-item');
    if (items.length > 0) {
      const setLength = imagePaths.length;
      const firstItem = items[0];
      const nextSetFirstItem = items[setLength];
      if (firstItem && nextSetFirstItem) {
        originalWidth = nextSetFirstItem.offsetLeft - firstItem.offsetLeft;
      }
    }
  }

  window.addEventListener('resize', calculateWidth);

  gsap.ticker.add(() => {
    if (originalWidth === 0) calculateWidth();
    if (originalWidth === 0) return;

    if (!isDragging) {
      targetVirtualScroll += autoScrollSpeed;
    }

    virtualScroll += (targetVirtualScroll - virtualScroll) * 0.1;

    let velocity = virtualScroll - previousVirtualScroll;
    previousVirtualScroll = virtualScroll;

    if (blurFilter) {
      let blurAmount = Math.min(Math.abs(velocity) * 0.3, 15); 
      blurFilter.setAttribute('stdDeviation', `${blurAmount} 0`);
    }

    let wrappedScroll = gsap.utils.wrap(0, originalWidth, virtualScroll);
    rowContainer.style.transform = `translate3d(${-wrappedScroll}px, 0, 0)`;

    // Calculate interactive light effect for the card borders
    const items = rowContainer.querySelectorAll('.still-item');
    items.forEach(item => {
      const rect = item.getBoundingClientRect();
      if (rect.right > 0 && rect.left < window.innerWidth) {
        const x = globalMouse.x - rect.left;
        const y = globalMouse.y - rect.top;
        item.style.setProperty('--mouse-x', `${x}px`);
        item.style.setProperty('--mouse-y', `${y}px`);
      }
    });
  });
}
