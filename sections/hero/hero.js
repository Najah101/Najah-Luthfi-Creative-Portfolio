import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import bgUrl from '../../resources/Hero BG/Layers/BG.png';
import starsUrl from '../../resources/Hero BG/Layers/Stars.png';
import moonUrl from '../../resources/Hero BG/Layers/Moon.png';
import distantCloudsUrl from '../../resources/Hero BG/Layers/Distant CloudS.png';
import midCloudsUrl from '../../resources/Hero BG/Layers/Midground Clouds.png';
import mainCloudUrl from '../../resources/Hero BG/Layers/Main Cloud.png';
import foreCloudsUrl from '../../resources/Hero BG/Layers/Foreground Clouds.png';

gsap.registerPlugin(ScrollTrigger);

export function initHero(containerId, lenis) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const layerData = [
    { url: bgUrl, z: 0, speed: 0.01 },             // 0: L1 SKY
    { url: starsUrl, z: 5, speed: 0.05 },          // 1: L2 STARS
    { url: moonUrl, z: 10, speed: 0.05 },          // 2: L2 MOON
    { url: distantCloudsUrl, z: 20, speed: 0.15 }, // 3: L3 FAR CLOUDS
    { url: mainCloudUrl, z: 30, speed: 0.3 },      // 4: L4 MAIN CLOUD TOWER
    { url: midCloudsUrl, z: 40, speed: 0.6 },      // 5: L5 MIDGROUND CLOUDS
    { url: foreCloudsUrl, z: 50, speed: 1.2 }      // 6: L6 FOREGROUND CLOUDS
  ];

  const layers = [];

  layerData.forEach((layer) => {
    const el = document.createElement('div');
    el.classList.add('hero-layer');
    el.style.backgroundImage = `url("${layer.url}")`;
    el.style.zIndex = layer.z;
    container.appendChild(el);
    layers.push({ el, speed: layer.speed });
  });

  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  let rawMouseX = window.innerWidth / 2;
  let rawMouseY = window.innerHeight / 2;
  let maskX = rawMouseX;
  let maskY = rawMouseY;

  window.addEventListener('mousemove', (e) => {
    rawMouseX = e.clientX;
    rawMouseY = e.clientY;
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
  }, { passive: true });

  const heroImage = document.querySelector('.hero-image-title');
  const customCursor = document.getElementById('custom-cursor');
  const heroHitArea = document.querySelector('.hero-text-hit-area');
  
  if (heroHitArea && customCursor) {
    heroHitArea.addEventListener('mouseenter', () => {
      if (heroHitArea.classList.contains('is-scrolling')) return;
      customCursor.classList.add('is-hovering-text');
      heroHitArea.classList.add('is-hovering');
    });
    heroHitArea.addEventListener('mouseleave', () => {
      customCursor.classList.remove('is-hovering-text');
      heroHitArea.classList.remove('is-hovering');
      heroHitArea.classList.remove('is-revealed');
    });

    // heroHitArea.addEventListener('click', () => {
    //   if (heroHitArea.classList.contains('is-scrolling')) return;
    //   const isRevealed = heroHitArea.classList.toggle('is-revealed');
    //   if (isRevealed) {
    //     customCursor.classList.remove('is-hovering-text');
    //   } else {
    //     customCursor.classList.add('is-hovering-text');
    //   }
    // });
  }

  function updateImageHeight() {
    if (heroImage) {
      document.body.style.setProperty('--hero-image-height', `${heroImage.offsetHeight}px`);
    }
  }
  window.addEventListener('resize', updateImageHeight, { passive: true });
  if (heroImage) {
    if (heroImage.complete) {
      updateImageHeight();
    } else {
      heroImage.addEventListener('load', updateImageHeight);
    }
  }

  function animate() {
    requestAnimationFrame(animate);

    currentX += (mouseX - currentX) * 0.05;
    currentY += (mouseY - currentY) * 0.05;

    if (heroHitArea) {
      maskX += (rawMouseX - maskX) * 0.15;
      maskY += (rawMouseY - maskY) * 0.15;

      const rect = heroHitArea.getBoundingClientRect();
      const localX = maskX - rect.left;
      const localY = maskY - rect.top;
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const translateX = localX - centerX;
      const translateY = localY - centerY;

      const maskContainer = document.querySelector('.hero-mask-container');
      const hoverImage = document.querySelector('.hero-image-hover');
      
      if (maskContainer && hoverImage) {
        maskContainer.style.transform = `translate3d(${translateX}px, ${translateY}px, 0)`;
        hoverImage.style.transform = `translate3d(${-translateX}px, ${-translateY}px, 0)`;
      }
    }

    layers.forEach(layer => {
      const xPos = currentX * layer.speed * -40;
      const yPos = currentY * layer.speed * -40;
      gsap.set(layer.el, { x: xPos, y: yPos, force3D: true });
    });
  }

  animate();

  // ScrollTrigger Fly-through Timeline
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: "#hero-video-stack",
      pin: true,
      scrub: 1,
      start: "top top",
      end: "+=400%",
      onUpdate: (self) => {
        if (self.progress > 0.01) {
          if (heroHitArea && !heroHitArea.classList.contains('is-scrolling')) {
            heroHitArea.classList.add('is-scrolling');
            heroHitArea.classList.remove('is-hovering', 'is-revealed');
            if (customCursor) customCursor.classList.remove('is-hovering-text');
          }
        } else {
          if (heroHitArea) {
            heroHitArea.classList.remove('is-scrolling');
          }
        }
      }
    }
  });

  const animQueue = [
    { el: document.querySelector('.nav-links'), start: 0, duration: 0.25, y: -100 },
    { el: document.querySelector('.hero-bottom-text'), start: 0, duration: 0.25, y: 150 }, // Move down instead of scale
    { el: document.querySelector('.hero-subtitle'), start: 0, duration: 0.25, y: 150 }, // Move down instead of scale
    { el: document.querySelector('.hero-bottom-gradient'), start: 0, duration: 0.25, opacity: 0 },
    { el: layers[6].el, start: 0.02, duration: 0.3, scale: 3 }, // fore (removed blur for perf)
    { el: heroHitArea, start: 0.05, duration: 0.35, scale: 2.5 }, // Reduced blur
    { el: layers[5].el, start: 0.10, duration: 0.4, scale: 2.5 }, // mid (removed blur)
    { el: layers[4].el, start: 0.15, duration: 0.45, scale: 2.5 }, // main (removed blur)
    { el: layers[3].el, start: 0.20, duration: 0.5, scale: 2 }, // distant (removed blur)
    { el: layers[2].el, start: 0.25, duration: 0.55, scale: 1.5 }, // moon (removed blur)
    { el: layers[1].el, start: 0.30, duration: 0.6, scale: 1.5 }, // stars (removed blur)
    { el: document.getElementById('hero'), start: 0.60, duration: 0.4, opacity: 0, pointerEvents: 'none' }, // Fade out the entire hero section so the global interactive canvas is visible
    { el: document.getElementById('videos'), start: 0.60, duration: 0.4, opacity: 1, pointerEvents: 'auto' } // Fade in videos section
  ];

  animQueue.forEach(item => {
    if (item.el) {
      const vars = { 
        opacity: item.opacity !== undefined ? item.opacity : 0, 
        ease: "power1.inOut", 
        duration: item.duration 
      };
      if (item.scale !== undefined) vars.scale = item.scale;
      if (item.y !== undefined) vars.y = item.y;
      if (item.blur) vars.filter = `blur(${item.blur}px)`;
      if (item.bgAlpha !== undefined) vars['--nav-bg-alpha'] = item.bgAlpha;
      if (item.pointerEvents !== undefined) vars.pointerEvents = item.pointerEvents;
      tl.to(item.el, vars, item.start);
    }
  });

  // Handle click-to-scroll for the indicator, Explore Works button, and Nav Works link
  const scrollIndicator = document.querySelector('.scroll-indicator');
  const exploreWorksBtn = document.querySelector('industrial-btn[href="#videos"]');
  const navWorksBtn = document.querySelector('.nav-links a[href="#videos"]');
  
  const scrollToVideos = (e) => {
    e.preventDefault();
    if (lenis && tl.scrollTrigger) {
      // Scroll to the exact pixel position where the hero fly-through finishes, taking 3 seconds
      lenis.scrollTo(tl.scrollTrigger.end, { duration: 3 });
    }
  };

  if (scrollIndicator) scrollIndicator.addEventListener('click', scrollToVideos);
  if (exploreWorksBtn) exploreWorksBtn.addEventListener('click', scrollToVideos);
  if (navWorksBtn) navWorksBtn.addEventListener('click', scrollToVideos);
}
