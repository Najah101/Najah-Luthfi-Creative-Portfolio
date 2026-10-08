// Filter pill (filter-pill.css): wraps the label and adds the ripple that
// fills the pill outward from wherever it was clicked. Each overlay attaches
// its own click logic and toggles `.active`; this only decorates.
export function decoratePill(pill) {
  const text = document.createElement('span');
  text.className = 'pill-text';
  text.textContent = pill.textContent;
  const ripple = document.createElement('span');
  ripple.className = 'pill-ripple';
  pill.replaceChildren(text, ripple);

  pill.addEventListener('click', (e) => {
    const rect = pill.getBoundingClientRect();
    ripple.style.left = `${e.clientX - rect.left}px`;
    ripple.style.top = `${e.clientY - rect.top}px`;
  });

  // Screen readers hear on/off through aria-pressed. It follows `.active`
  // rather than each overlay's click logic, because `.active` also changes
  // off-click (CLEAR ALL's staggered reset, the Stills All pill).
  const syncPressed = () => pill.setAttribute('aria-pressed', pill.classList.contains('active'));
  syncPressed();
  new MutationObserver(syncPressed).observe(pill, { attributes: true, attributeFilter: ['class'] });
}
