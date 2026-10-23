import gsap from 'gsap';

// The drag-to-pan board that wraps forever, behind All Works and All Stills.
// It owns the pan (drag, glide, optional coast), the wrap that recycles
// tiles across the edges, and keyboard roving over the tiles. Each overlay
// owns its tiles: it builds them with tile(), filters and animates them, and
// hands the current set over through tiles(); tiles animating out keep
// panning with the board through leaving().
//
// The board moves as one composited layer (transform only); tiles are placed
// with GSAP x/y so entrance and filter tweens compose with their position
// instead of overwriting it.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const KEY_STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function createWrappingCanvas(canvas, {
  root,               // the overlay; pointer-leave and focus scroll resets act on it
  cols, rows,
  tiles,              // () => the current tiles
  leaving = () => [], // () => tiles animating out, still panning with the board
  isLive,             // () => open and taking input; the board does no work otherwise
  lerp,               // how fast the board glides after the hand, per 60fps frame
  friction = 0,       // speed a released drag keeps per 60fps frame; 0 = no coast
  dragScale = 1,      // board px per pointer px
  margin = 0,         // tiles past each screen edge that still count as on screen
  dragSurface = root,
  ignoreDrag = () => false, // (target) => true where a press must not start a drag
  endDragOnLeave = false,
  onFrame,            // (dr) => extra per-frame work while live
  onOpen,             // (tile) => Enter or Space on a tile
  keysBlocked = () => false,
}) {
  let tileW = 0, tileH = 0, colWidth = 0, rowHeight = 0, boardW = 0, boardH = 0;

  let panX = 0, panY = 0;
  let targetPanX = 0, targetPanY = 0;
  // Last pan written to the DOM, so a resting board costs nothing per frame
  let renderedPanX = NaN, renderedPanY = NaN;

  let isDragging = false;
  let lastPointerX = 0, lastPointerY = 0;
  let dragStartPanX = 0, dragStartPanY = 0;
  let velocityX = 0, velocityY = 0;
  let lastTargetPanX = 0, lastTargetPanY = 0;

  const setPanX = gsap.quickSetter(canvas, 'x', 'px');
  const setPanY = gsap.quickSetter(canvas, 'y', 'px');

  // A tile's home slot on the unwrapped board. Clearing the cached wrap
  // forces the next render() to write it.
  function placeInSlot(tile) {
    tile.x = tile.col * colWidth;
    tile.y = tile.row * rowHeight;
    tile.wrappedX = NaN;
    tile.wrappedY = NaN;
  }

  // wrap() only ever shifts a tile by whole board widths, so its wrapped
  // position changes on the few frames it crosses an edge. Writing only then
  // keeps per-frame work to the board transform: no layout, no tile restyle
  // (LEARNED: View All panned by writing left/top every frame).
  function applyWrap(tile) {
    const nx = gsap.utils.wrap(-panX - colWidth, -panX + boardW - colWidth, tile.x);
    const ny = gsap.utils.wrap(-panY - rowHeight, -panY + boardH - rowHeight, tile.y);
    if (nx !== tile.wrappedX) { tile.setX(nx); tile.wrappedX = nx; }
    if (ny !== tile.wrappedY) { tile.setY(ny); tile.wrappedY = ny; }
  }

  function render() {
    setPanX(panX);
    setPanY(panY);
    renderedPanX = panX;
    renderedPanY = panY;
    tiles().forEach(applyWrap);
    leaving().forEach(applyWrap);
  }

  // Tiles are sized in vw on All Works, so their slots follow a resize
  function setTileSize(width, height, gap) {
    tileW = width;
    tileH = height;
    colWidth = width + gap;
    rowHeight = height + gap;
    boardW = cols * colWidth;
    boardH = rows * rowHeight;
    tiles().forEach(placeInSlot);
    leaving().forEach(placeInSlot);
  }

  function tile(el, col, row, extra) {
    const t = {
      el, col, row, ...extra,
      setX: gsap.quickSetter(el, 'x', 'px'),
      setY: gsap.quickSetter(el, 'y', 'px'),
    };
    placeInSlot(t);
    return t;
  }

  // The middle of the board under the middle of the screen, at once
  function centre() {
    targetPanX = lastTargetPanX = panX = -boardW / 2 + window.innerWidth / 2;
    targetPanY = lastTargetPanY = panY = -boardH / 2 + window.innerHeight / 2;
  }

  // Reads the wrap cache, so call after render()
  const isOnScreen = (t) => {
    const sx = panX + t.wrappedX;
    const sy = panY + t.wrappedY;
    return sx < window.innerWidth + margin * colWidth && sx > -(1 + margin) * colWidth &&
      sy < window.innerHeight + margin * rowHeight && sy > -(1 + margin) * rowHeight;
  };

  // Top to bottom, left to right by on-screen position, so staggers read
  // across the visible board (LEARNED: never stagger a wrapping grid by DOM order)
  const inScreenOrder = (list) => [...list]
    .sort((a, b) => Math.abs(a.wrappedY - b.wrappedY) < 10
      ? a.wrappedX - b.wrappedX
      : a.wrappedY - b.wrappedY);

  // Which on-screen row a tile sits in, for row-by-row staggers
  const screenRow = (t) => Math.round((panY + t.wrappedY) / rowHeight);

  // A press that moved the board more than a few px was a pan, not a click
  const wasDragged = () =>
    Math.abs(targetPanX - dragStartPanX) > 5 || Math.abs(targetPanY - dragStartPanY) > 5;

  // ── Drag ──
  function endDrag() {
    isDragging = false;
    canvas.classList.remove('is-dragging');
  }

  dragSurface.addEventListener('pointerdown', (e) => {
    if (!isLive() || ignoreDrag(e.target)) return;
    isDragging = true;
    canvas.classList.add('is-dragging');
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragStartPanX = targetPanX;
    dragStartPanY = targetPanY;
    velocityX = velocityY = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging || !isLive()) return;
    targetPanX += (e.clientX - lastPointerX) * dragScale;
    targetPanY += (e.clientY - lastPointerY) * dragScale;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  });

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  if (endDragOnLeave) dragSurface.addEventListener('mouseleave', endDrag);

  // ── Wheel ──
  // A trackpad's two-finger swipe pans both ways; a mouse wheel pans up and
  // down, sideways with Shift. It moves the same target the drag does, so it
  // glides the same way. 1:1 with no coast of its own: a trackpad already
  // sends its own momentum, and a coast on top would overshoot. Ctrl is a
  // pinch or Ctrl+wheel, left to the browser's page zoom.
  const WHEEL_LINE = 16; // px per line for wheels that report lines (Firefox)
  dragSurface.addEventListener('wheel', (e) => {
    if (!isLive() || e.ctrlKey || ignoreDrag(e.target)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? WHEEL_LINE : e.deltaMode === 2 ? window.innerHeight : 1;
    let dx = e.deltaX * unit;
    let dy = e.deltaY * unit;
    // Windows sends Shift+wheel as deltaX already; swap only when it didn't
    if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    velocityX = velocityY = 0;
    targetPanX -= dx;
    targetPanY -= dy;
  }, { passive: false });

  // Nothing while closed; at rest it only confirms nothing moved and returns.
  // Tuned at 60fps and scaled by deltaRatio so it feels the same at 120Hz.
  gsap.ticker.add(() => {
    if (!isLive()) return;
    const dr = gsap.ticker.deltaRatio(60);

    // Coast: velocity is per 60fps frame, read off the drag, spent after it
    if (friction) {
      if (isDragging) {
        velocityX = (targetPanX - lastTargetPanX) / dr;
        velocityY = (targetPanY - lastTargetPanY) / dr;
      } else if (velocityX || velocityY) {
        targetPanX += velocityX * dr;
        targetPanY += velocityY * dr;
        const keep = Math.pow(friction, dr);
        velocityX *= keep;
        velocityY *= keep;
        if (Math.abs(velocityX) < 0.01 && Math.abs(velocityY) < 0.01) velocityX = velocityY = 0;
      }
      lastTargetPanX = targetPanX;
      lastTargetPanY = targetPanY;
    }

    // Glide after the target, snapped once it's within a twentieth of a px
    const step = 1 - Math.pow(1 - lerp, dr);
    panX = Math.abs(targetPanX - panX) < 0.05 ? targetPanX : panX + (targetPanX - panX) * step;
    panY = Math.abs(targetPanY - panY) < 0.05 ? targetPanY : panY + (targetPanY - panY) * step;

    if (panX !== renderedPanX || panY !== renderedPanY) render();
    onFrame?.(dr);
  });

  // ── Keyboard ──
  // One tab stop on the board (roving tabindex): the tile nearest the screen
  // centre. Arrows step to the neighbouring tile, wrapping like the board,
  // and the pan glides to centre it (any coast is dropped); Enter or Space
  // opens it.
  let rovingTile = null;
  function setRoving(t) {
    if (rovingTile && rovingTile !== t) rovingTile.el.tabIndex = -1;
    rovingTile = t;
    if (t) t.el.tabIndex = 0;
  }

  // Reads the wrap cache, so call after render()
  function nearestCentre() {
    let best = null;
    let bestDist = Infinity;
    for (const t of tiles()) {
      const dist = Math.hypot(
        panX + t.wrappedX + tileW / 2 - window.innerWidth / 2,
        panY + t.wrappedY + tileH / 2 - window.innerHeight / 2,
      );
      if (dist < bestDist) { best = t; bestDist = dist; }
    }
    return best;
  }

  // From the tile's on-screen spot now, so a pan still gliding (or coasting)
  // is overtaken. Reduced motion: the board jumps there instead of gliding.
  function centreOn(t) {
    velocityX = velocityY = 0;
    targetPanX = window.innerWidth / 2 - t.wrappedX - tileW / 2;
    targetPanY = window.innerHeight / 2 - t.wrappedY - tileH / 2;
    if (reduceMotion.matches) { panX = targetPanX; panY = targetPanY; }
  }

  // The tab stop moves to the tile nearest the centre, after a rebuild or a
  // reopen. `focus`: the old focused tile is gone, so focus follows.
  function rove({ focus = false } = {}) {
    setRoving(nearestCentre());
    if (focus && rovingTile) rovingTile.el.focus({ preventScroll: true });
  }

  canvas.addEventListener('keydown', (e) => {
    if (keysBlocked()) return;
    const t = tiles().find(i => i.el === e.target);
    if (!t) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(t);
      return;
    }
    const step = KEY_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const col = (t.col + step[0] + cols) % cols;
    const row = (t.row + step[1] + rows) % rows;
    const next = tiles().find(i => i.col === col && i.row === row);
    if (!next) return;
    setRoving(next);
    next.el.focus({ preventScroll: true });
    centreOn(next);
  });

  // Tab onto the board lands on whichever tile held the tab stop, which a
  // drag may since have carried off screen, and focusing it scrolls the
  // clipped container. Undo that, and hand focus to the tile nearest the
  // centre, centred. Keyboard focus only: a click focuses its tile too, and
  // must not move the board.
  canvas.addEventListener('focusin', (e) => {
    const container = canvas.parentElement;
    container.scrollLeft = container.scrollTop = 0;
    root.scrollLeft = root.scrollTop = 0;
    if (canvas.contains(e.relatedTarget) || !e.target.matches(':focus-visible')) return;
    const near = nearestCentre();
    if (!near) return;
    setRoving(near);
    if (near.el !== e.target) near.el.focus({ preventScroll: true });
    centreOn(near);
  });

  return {
    tile, setTileSize, centre, render, rove, endDrag,
    isOnScreen, inScreenOrder, screenRow, wasDragged,
  };
}
