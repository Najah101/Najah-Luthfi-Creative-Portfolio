import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initNav() {
  const nav = document.getElementById('main-nav');
  const navInner = document.querySelector('.nav-inner');

  if (!nav) return;

  // We want to morph the nav as the user scrolls down the first 300px
  gsap.to(nav, {
    scrollTrigger: {
      trigger: 'body',
      start: 'top top',
      end: '300px top',
      scrub: true,
    },
    width: '840px',
    height: '54px', // Sleeker, compact rectangle height
    top: '20px',
    borderRadius: '0px',
    // Use dark translucent glass for flawless white text contrast over light clouds
    backgroundColor: 'rgba(12, 12, 12, 0.72)',
    border: '1px solid rgba(255, 255, 255, 0.18)',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(16px) saturate(180%)',
    webkitBackdropFilter: 'blur(16px) saturate(180%)',
    ease: 'none'
  });

  // Keep the inner content padded properly when it becomes a pill
  gsap.to(navInner, {
    scrollTrigger: {
      trigger: 'body',
      start: 'top top',
      end: '300px top',
      scrub: true,
    },
    padding: '0 28px',
    ease: 'none'
  });
}
