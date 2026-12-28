// What All Works shows for a set of controls, in display order: the wall's list
// (view-all.js) and the phone's page (view-all-mobile.js) alike.
//   categories: Set (empty = every one), aspect: 'default'|'16:9'|'9:16',
//   sort: { key: 'none'|'year'|'duration', dir: 'none'|'asc'|'desc' }
export function arrangeWorks(projects, { categories, aspect, sort }) {
  const shown = projects.filter((p) => (
    (categories.size === 0 || p.categories.some((c) => categories.has(c)))
    && (aspect === 'default' || p.aspect === aspect)
  ));
  if (sort.key === 'none') return shown;

  const sign = sort.dir === 'desc' ? -1 : 1;
  // Ties keep the array's order: sort() is stable
  return shown.sort((a, b) => {
    if (sort.key === 'duration') return sign * ((a.durationSec || 0) - (b.durationSec || 0));
    // Projects without a year sit at the end in both directions,
    // so real dated work always anchors the top
    if (!a.year || !b.year) return (a.year ? 0 : 1) - (b.year ? 0 : 1);
    return sign * (a.year - b.year);
  });
}
