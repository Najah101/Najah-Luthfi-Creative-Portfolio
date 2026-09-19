import gsap from 'gsap';

export function initCursor() {
  const cursor = document.getElementById('custom-cursor');
  if (!cursor) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;
  let angle = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  let currentOffsetX = -33;
  let currentOffsetY = -28;

  gsap.ticker.add(() => {
    // Lerp position for smooth trailing effect
    const dx = mouseX - cursorX;
    const dy = mouseY - cursorY;
    cursorX += dx * 0.15;
    cursorY += dy * 0.15;

    // Calculate rotation angle
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 0.5) {
      let targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      let angleDiff = targetAngle - angle;
      angleDiff = (angleDiff + 540) % 360 - 180;
      angle += angleDiff * 0.2;
    }

    const isHovering = cursor.classList.contains('is-hovering-text') || cursor.classList.contains('is-hovering-btn');
    // If hovering, we don't want the cursor to rotate, we want the circle straight (or it doesn't matter, but 0 is safe)
    const targetAngleMult = isHovering ? 0 : 1;
    
    // Target offsets for the 86x86 container:
    // Normal triangle: center of 86 box should be at mouseX + 10, mouseY + 15 => offset -33, -28
    // Hover circle: center of 86 box should be exactly at mouseX, mouseY => offset -43, -43
    const targetOffsetX = isHovering ? -43 : -33;
    const targetOffsetY = isHovering ? -43 : -28;

    currentOffsetX += (targetOffsetX - currentOffsetX) * 0.15;
    currentOffsetY += (targetOffsetY - currentOffsetY) * 0.15;
    
    // We can lerp the angle multiplier to smooth it
    // Or we just rotate the inner visual
    const visual = cursor.querySelector('.cursor-visual');
    if (visual) {
       visual.style.transform = `rotate(${angle * targetAngleMult}deg)`;
    }

    cursor.style.transform = `translate3d(${cursorX + currentOffsetX}px, ${cursorY + currentOffsetY}px, 0)`;
  });

  // Attach hover events to all elements with data-cursor
  document.querySelectorAll('[data-cursor]').forEach(el => {
    let interval;
    el.addEventListener('mouseenter', () => {
      const cursorText = el.getAttribute('data-cursor');
      cursor.classList.add('is-hovering-btn');
      const textSpan = cursor.querySelector('.cursor-text');
      if (textSpan) {
        if (cursorText && cursorText.includes('|')) {
          const parts = cursorText.split('|');
          let idx = 0;
          textSpan.textContent = parts[idx];
          interval = setInterval(() => {
            idx = (idx + 1) % parts.length;
            textSpan.textContent = parts[idx];
          }, 2500);
        } else {
          textSpan.textContent = cursorText || 'VIEW';
        }
      }
    });
    
    el.addEventListener('mouseleave', () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
      cursor.classList.remove('is-hovering-btn');
    });
  });
}
