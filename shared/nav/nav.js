import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  
  // The scroll-away is driven by the hero (via --nav-scroll-hide); nav.js only
  // swaps the logo for the close X, which shows at once even if it had scrolled away.

  const logo = nav.querySelector('.nav-logo');
  let isViewAllOpen = false;
  let isDetailOpen = false;

  function updateLogoState() {
    if (!logo) return;
    logo.classList.toggle('is-close-btn', isViewAllOpen || isDetailOpen);
  }

  window.addEventListener('viewAllStateChange', (e) => {
    isViewAllOpen = e.detail.isOpen;
    updateLogoState();
  });

  window.addEventListener('detailStateChange', (e) => {
    isDetailOpen = e.detail.isOpen;
    updateLogoState();
  });

  if (logo) {
    logo.addEventListener('click', (e) => {
      if (isViewAllOpen || isDetailOpen) {
        e.preventDefault();
        
        const detailOverlay = document.querySelector('.project-detail-overlay');
        if (detailOverlay && detailOverlay.classList.contains('is-active')) {
          if (window.closeDetailOverlay) window.closeDetailOverlay();
          return;
        }

        const stillsOverlay = document.getElementById('view-all-stills');
        if (stillsOverlay && stillsOverlay.classList.contains('active')) {
          if (window.closeViewAllStills) window.closeViewAllStills();
          return;
        }

        if (window.closeViewAll) window.closeViewAll();
      }
    });
  }
}
