export function initStills(lenis) {
  const stillsSection = document.querySelector('.stills-section');
  if (!stillsSection) return;

  const items = stillsSection.querySelectorAll('.still-item');
  let isMouseMoving = false;
  let mouseX = 0;
  let mouseY = 0;

  function updateFocus() {
    const maxDist = 400; // Radius of our "lens"

    items.forEach(item => {
      // Calculate dynamically inside the loop to be 100% immune to scroll and layout shifts
      const rect = item.getBoundingClientRect();
      const itemX = rect.left + rect.width / 2;
      const itemY = rect.top + rect.height / 2;

      // Both mouseX/Y and itemX/Y are relative to the viewport
      const dx = mouseX - itemX;
      const dy = mouseY - itemY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < maxDist) {
        // Very close
        if (dist < 150) {
          item.classList.add('is-focused');
          item.classList.remove('is-adjacent');
        } else {
          // Mid range
          item.classList.add('is-adjacent');
          item.classList.remove('is-focused');
        }
      } else {
        // Far away
        item.classList.remove('is-focused');
        item.classList.remove('is-adjacent');
      }
    });

    isMouseMoving = false;
  }

  stillsSection.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    if (!isMouseMoving) {
      isMouseMoving = true;
      requestAnimationFrame(updateFocus);
    }
  });

  stillsSection.addEventListener('mouseleave', () => {
    items.forEach(item => {
      item.classList.remove('is-focused');
      item.classList.remove('is-adjacent');
    });
  });

  // Handle clicking a still to open the global project detail overlay
  items.forEach(item => {
    item.addEventListener('click', () => {
      // Dispatch the same custom event the Videos section uses
      window.dispatchEvent(new CustomEvent('open-video-detail', { 
        detail: { item } 
      }));
    });
  });
}
