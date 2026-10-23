// Measures what the viewfinder frames: content rects in viewport coordinates, as
// they will sit once revealed.

// Reveal animations hold content translated down inside masks until it's revealed;
// measuring must ignore that or the frame would hug where the text *will* rise from.
function translateYWithin(node, root) {
  let dy = 0;
  for (let el = node; el && el !== root.parentElement; el = el.parentElement) {
    const t = getComputedStyle(el).transform;
    if (t && t !== 'none') dy += new DOMMatrixReadOnly(t).m42;
  }
  return dy;
}

function unionRect(rects) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map(r => r.left));
  const top = Math.min(...rects.map(r => r.top));
  const right = Math.max(...rects.map(r => r.right));
  const bottom = Math.max(...rects.map(r => r.bottom));
  return { left, top, width: right - left, height: bottom - top };
}

// Tight bounds of the rendered text lines under root (block boxes are wider than
// their ragged lines, so element rects would leave air on the right)
export function textBounds(root) {
  const rects = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const dy = translateYWithin(node.parentElement, root);
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width && r.height) rects.push({ left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy });
    }
  }
  return unionRect(rects);
}

export function boxBounds(els) {
  return unionRect([...els].map((el) => {
    const r = el.getBoundingClientRect();
    const dy = translateYWithin(el, el);
    return { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy };
  }));
}
