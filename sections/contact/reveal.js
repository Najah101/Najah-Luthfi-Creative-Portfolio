import gsap from 'gsap';

// Shared by the form (contact.js) and both runways: the sideways one (contact.js)
// and the one that runs down the page (runway-mobile.js).

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Reduced motion: jump an animation to its end. progress(1) still fires its
// callbacks (.add() steps, onComplete), so state stays in step.
export const settle = (anim) => {
  if (prefersReducedMotion()) anim.progress(1);
  return anim;
};

// Text Mask Reveal: animates in the first time and stays revealed
export function revealItem(item) {
  if (item.dataset.revealed === 'true') return;
  item.dataset.revealed = 'true';
  const maskContents = item.querySelectorAll('.mask-box > *');
  settle(gsap.to(maskContents, {
    y: '0%',
    duration: 0.75,
    stagger: 0.08,
    ease: 'power3.out',
    // A revealed beat stays revealed, so its masks open up and stop clipping
    // the word's shadow. The form's masks stay shut: its success swap uses them.
    onComplete: () => {
      if (item.classList.contains('runway-beat')) {
        item.querySelectorAll('.mask-box').forEach((mask) => mask.classList.add('is-open'));
      }
    }
  }));
}

// The red underlines draw in quick and leave quicker
export function drawUnderline(line, isDrawn) {
  settle(gsap.to(line, {
    scaleX: isDrawn ? 1 : 0,
    duration: isDrawn ? 0.55 : 0.35,
    ease: isDrawn ? 'power2.out' : 'power2.in',
    overwrite: 'auto'
  }));
}
