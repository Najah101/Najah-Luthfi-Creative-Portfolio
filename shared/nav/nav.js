import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  
  // Navigation now uses a static gradient blur background defined in CSS,
  // so no scroll-scrubbed morphing animations are needed here.

  const logo = nav.querySelector('.nav-logo');
  let isViewAllOpen = false;
  let isDetailOpen = false;

  function updateLogoState() {
    if (!logo) return;
    if (isViewAllOpen || isDetailOpen) {
      logo.classList.add('is-close-btn');
    } else {
      logo.classList.remove('is-close-btn');
    }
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
        if (window.closeViewAll) window.closeViewAll();
      }
    });
  }
}
