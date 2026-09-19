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

  window.addEventListener('viewAllStateChange', (e) => {
    isViewAllOpen = e.detail.isOpen;
  });

  if (logo) {
    logo.addEventListener('click', (e) => {
      if (isViewAllOpen) {
        e.preventDefault();
        if (window.closeViewAll) window.closeViewAll();
      }
    });
  }
}
