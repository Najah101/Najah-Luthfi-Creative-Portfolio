export function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  // The scroll-away is driven by the hero (via --nav-scroll-hide). nav.js only
  // clears the nav out of the way while either View All, whose headers sit at
  // the top edge, is open.
  window.addEventListener('viewAllStateChange', (e) => {
    nav.classList.toggle('is-view-all-open', e.detail.isOpen);
  });
}
