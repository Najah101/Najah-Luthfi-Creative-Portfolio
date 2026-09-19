import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  
  // Navigation now uses a static gradient blur background defined in CSS,
  // so no scroll-scrubbed morphing animations are needed here.
}
