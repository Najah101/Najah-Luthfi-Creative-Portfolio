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

  gsap.ticker.add(() => {
    // Lerp position for smooth trailing effect
    const dx = mouseX - cursorX;
    const dy = mouseY - cursorY;
    cursorX += dx * 0.15;
    cursorY += dy * 0.15;

    // Calculate rotation angle
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 0.5) {
      // atan2 gives direction of movement. Add 90deg because triangle points UP (0, -1) by default
      // Using GSAP's short rotation interpolation if we were using gsap.to, 
      // but direct math is fine for continuous ticker updates.
      // To prevent flipping from 180 to -180, we just set the raw angle.
      let targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      
      // Calculate shortest path rotation
      let angleDiff = targetAngle - angle;
      // Normalize angle difference to -180 to 180
      angleDiff = (angleDiff + 540) % 360 - 180;
      
      // Lerp the angle for organic movement
      angle += angleDiff * 0.2;
    }

    // Translate so the top-center (the head) is positioned relative to cursor
    // Since width is 17.25px, we subtract 8.6px from X to center it, then add offsets.
    // Offsetting +10px X and +15px Y keeps it visually clear of the system arrow cursor.
    cursor.style.transform = `translate3d(${cursorX - 8.6 + 10}px, ${cursorY + 15}px, 0) rotate(${angle}deg)`;
  });
}
