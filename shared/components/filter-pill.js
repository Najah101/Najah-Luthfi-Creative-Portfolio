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
// `count`, if given, is how many items the pill's category holds, shown
// raised after the label (.pill-count) so a visitor sees what's behind a
// filter before clicking it.
export function decoratePill(pill, { count } = {}) {
  const text = document.createElement('span');
  text.className = 'pill-text';
  text.textContent = pill.textContent;
  if (count != null) {
    const sup = document.createElement('span');
    sup.className = 'pill-count';
    sup.textContent = String(count);
    text.append(sup);
    pill.setAttribute('aria-label', `${pill.textContent.trim()}, ${count}`);
  }
  const ripple = document.createElement('span');
  ripple.className = 'pill-ripple';
  pill.replaceChildren(text, ripple);

  pill.addEventListener('click', (e) => {
    const rect = pill.getBoundingClientRect();
    // Enter/Space (detail 0, and clientX/Y 0,0) and script clicks have no
    // click point: from the screen's corner the fill missed the pill and left
    // a dark label on a dark pill, so they grow from the centre
    const fromPoint = e.detail > 0;
    ripple.style.left = `${fromPoint ? e.clientX - rect.left : rect.width / 2}px`;
    ripple.style.top = `${fromPoint ? e.clientY - rect.top : rect.height / 2}px`;
  });

  // Screen readers hear on/off through aria-pressed. It follows `.active`
  // rather than each overlay's click logic, because `.active` also changes
  // off-click (CLEAR ALL's staggered reset, the Stills All pill).
  const syncPressed = () => pill.setAttribute('aria-pressed', pill.classList.contains('active'));
  syncPressed();
  new MutationObserver(syncPressed).observe(pill, { attributes: true, attributeFilter: ['class'] });
}

// A row with an All pill (data-filter="all"): several categories can be on at once, and
// All is on when none is. `onChange` gets the active categories (an empty Set = all).
// Returns { reset }, which puts the row back to All without calling onChange.
export function bindFilterPills(row, { items, onChange }) {
  syncPillsToCategories(row, items);
  const pills = [...row.querySelectorAll('.filter-pill')];
  const active = new Set();
  const show = () => pills.forEach((pill) => {
    const { filter } = pill.dataset;
    pill.classList.toggle('active', filter === 'all' ? !active.size : active.has(filter));
  });
  pills.forEach((pill) => {
    const { filter } = pill.dataset;
    const isAll = filter === 'all';
    // All counts every item, uncategorised ones included
    decoratePill(pill, {
      count: isAll ? items.length : items.filter((item) => item.categories.includes(filter)).length,
    });
    pill.addEventListener('click', () => {
      if (isAll && !active.size) return;
      if (isAll) active.clear();
      else if (!active.delete(filter)) active.add(filter);
      show();
      onChange(new Set(active));
    });
  });
  show();
  return { reset() { active.clear(); show(); } };
}
