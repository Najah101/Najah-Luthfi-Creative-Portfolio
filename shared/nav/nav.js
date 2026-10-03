export function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  // The scroll-away is driven by the hero (via --nav-scroll-hide). nav.js only
  // clears the nav out of the way while Works View All, whose header sits at the
  // top edge, is open.
  window.addEventListener('viewAllStateChange', (e) => {
    if (e.detail.id !== 'works') return;
    nav.classList.toggle('is-view-all-open', e.detail.isOpen);
  });
}
