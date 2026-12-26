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

  // Hidden until a real mouse moves: before that the trail sat mid-screen at
  // its made-up start (over the hero title), and on a touch screen it never
  // left. A tap also fires a compatibility mousemove, so the reveal waits for
  // a pointermove from a mouse. It lands on the pointer rather than trailing
  // in from the centre.
  const reveal = (e) => {
    if (e.pointerType !== 'mouse') return;
    window.removeEventListener('pointermove', reveal);
    mouseX = cursorX = e.clientX;
    mouseY = cursorY = e.clientY;
    cursor.classList.add('is-live');
  };
  window.addEventListener('pointermove', reveal);

  let currentOffsetX = -33;
  let currentOffsetY = -28;
  const visual = cursor.querySelector('.cursor-visual');
  let lastRotate = '';
  let lastTranslate = '';

  gsap.ticker.add(() => {
    // Delta ratio normalizes to 60fps. If fps drops to 30, dt = 2. If it spikes to 120, dt = 0.5.
    const dt = gsap.ticker.deltaRatio();
    
    // We use a base lerp of 0.06 to balance the floaty "lag" without being too slow.
    const lerpFactor = 1 - Math.pow(1 - 0.06, dt);
    
    // Lerp position for smooth trailing effect
    const dx = mouseX - cursorX;
    const dy = mouseY - cursorY;
    cursorX += dx * lerpFactor;
    cursorY += dy * lerpFactor;
    // Snap the tail of the lerp so a resting cursor stops writing transforms
    if (Math.abs(mouseX - cursorX) < 0.1 && Math.abs(mouseY - cursorY) < 0.1) {
      cursorX = mouseX;
      cursorY = mouseY;
    }

    // Calculate rotation angle
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 0.5) {
      let targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      let angleDiff = targetAngle - angle;
      angleDiff = (angleDiff + 540) % 360 - 180;
      angle += angleDiff * (1 - Math.pow(1 - 0.2, dt));
    }

    const isHovering = cursor.classList.contains('is-hovering-btn');
    const targetAngleMult = isHovering ? 0 : 1;
    
    const targetOffsetX = isHovering ? -43 : -33;
    const targetOffsetY = isHovering ? -43 : -28;

    currentOffsetX += (targetOffsetX - currentOffsetX) * lerpFactor;
    currentOffsetY += (targetOffsetY - currentOffsetY) * lerpFactor;
    if (Math.abs(targetOffsetX - currentOffsetX) < 0.01) currentOffsetX = targetOffsetX;
    if (Math.abs(targetOffsetY - currentOffsetY) < 0.01) currentOffsetY = targetOffsetY;

    const rotate = `rotate(${angle * targetAngleMult}deg)`;
    if (visual && rotate !== lastRotate) {
      lastRotate = rotate;
      visual.style.transform = rotate;
    }

    const translate = `translate3d(${cursorX + currentOffsetX}px, ${cursorY + currentOffsetY}px, 0)`;
    if (translate !== lastTranslate) {
      lastTranslate = translate;
      cursor.style.transform = translate;
    }
  });

  // Attach hover events using event delegation for maximum reliability
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-cursor], [data-cursor-icon]');
    if (!el) return;
    
    if (el === cursor.hoverTarget) return; // Prevent rapid firing if hovering children
    // Entering a labelled child from a labelled parent fires no mouseout on the
    // parent, so drop its rotating-label interval and icon before taking over
    resetCursorHover();
    cursor.hoverTarget = el;

    const cursorText = el.getAttribute('data-cursor');
    const cursorIcon = el.getAttribute('data-cursor-icon');
    cursor.classList.add('is-hovering-btn');
    
    if (cursorIcon) {
      cursor.classList.add(`show-icon-${cursorIcon}`);
    } else {
      const textSpan = cursor.querySelector('.cursor-text');
      if (textSpan) {
        if (cursorText && cursorText.includes('|')) {
          const parts = cursorText.split('|');
          let idx = 0;
          textSpan.textContent = parts[idx];
          cursor.textInterval = setInterval(() => {
            idx = (idx + 1) % parts.length;
            textSpan.textContent = parts[idx];
          }, 2500);
        } else {
          textSpan.textContent = cursorText || 'VIEW';
        }
      }
    }
  });
  
  document.addEventListener('mouseout', (e) => {
    const el = e.target.closest('[data-cursor], [data-cursor-icon]');
    if (!el) return;

    // Check if mouse actually left the element, not just entered a child
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;

    resetCursorHover();
  });
}

// Shrinks the arrow away while something on the page stands in for the cursor (the
// hero's scroll cue blob). The system pointer stays.
export function setCursorMerged(isMerged) {
  document.getElementById('custom-cursor')?.classList.toggle('is-merged', isMerged);
}

// Drops any hover label. Overlays call this as they close: their controls
// slide or fade away under a still pointer, and no mouseout fires for that.
export function resetCursorHover() {
  const cursor = document.getElementById('custom-cursor');
  if (!cursor) return;
  cursor.hoverTarget = null;
  if (cursor.textInterval) {
    clearInterval(cursor.textInterval);
    cursor.textInterval = null;
  }
  cursor.classList.remove('is-hovering-btn', 'show-icon-left', 'show-icon-right');
}
