// Matches a row's pills to the categories its items actually use, so a pill
// can never filter to nothing and a new category gets one without touching
// index.html. The markup's order stands (it is Najah's); a pill whose
// category no item has is removed, and a category with no pill gets one at
// the end (before CLEAR ALL, if the row has it). The "all" pill is kept.
export function syncPillsToCategories(row, items) {
  const used = new Set(items.flatMap((item) => item.categories));
  const present = new Set();
  row.querySelectorAll('.filter-pill[data-filter]').forEach((pill) => {
    const filter = pill.dataset.filter;
    if (filter === 'all') return;
    if (used.has(filter)) present.add(filter);
    else pill.remove();
  });
  const before = row.querySelector('.filter-clear');
  for (const category of used) {
    if (present.has(category)) continue;
    const pill = document.createElement('button');
    pill.className = 'filter-pill';
    pill.dataset.filter = category;
    pill.dataset.cursor = 'FILTER';
    pill.textContent = category;
    row.insertBefore(pill, before);
  }
}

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
