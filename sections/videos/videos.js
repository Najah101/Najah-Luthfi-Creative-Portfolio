import gsap from 'gsap';

export function initVideos(lenis) {
  const videoItems = document.querySelectorAll('.video-item');
  if (!videoItems.length) return;

  // Hook into lenis scroll event to apply dynamic skew
  lenis.on('scroll', (e) => {
    // e.velocity is typically small, we multiply to get a noticeable skew
    // Clamp between -10 and 10 degrees to avoid extreme distortions
    const velocity = e.velocity;
    const skew = Math.max(Math.min(velocity * 0.8, 10), -10);
    
    videoItems.forEach(item => {
      // We use GSAP to smoothly apply the skew rather than setting inline styles directly,
      // which gives it a more fluid, elastic feel when stopping
      gsap.to(item, {
        skewY: skew,
        duration: 0.2, 
        ease: 'power2.out',
        overwrite: 'auto'
      });
    });
  });
}
