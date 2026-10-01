import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, bindHoverPreview } from '../../shared/media/video-playback.js';

gsap.registerPlugin(ScrollTrigger);

function createCarouselItem(project) {
  const item = document.createElement('div');
  item.className = 'video-item';
  Object.assign(item.dataset, projectDetailData(project));
  item.dataset.cursor = 'VIEW';

  if (project.videoUrl) {
    item.appendChild(createProjectMedia(project));
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'video-placeholder';
    placeholder.textContent = `${project.title} Video`;
    item.appendChild(placeholder);
  }
  return item;
}

export function initVideos(lenis) {
  const section = document.getElementById('videos');
  const track = document.querySelector('.carousel-track');
  const leftZone = document.querySelector('.nav-left');
  const rightZone = document.querySelector('.nav-right');

  if (!track || !leftZone || !rightZone) return;

  // The seamless loop needs exactly 5 items. Take the first 5 featured
  // projects and rotate them so the first one sits in the center slot
  // (index 2), which is the only clickable one.
  const featured = projects.filter(p => p.featured).slice(0, 5);
  const ordered = [...featured.slice(-2), ...featured.slice(0, -2)];
  track.replaceChildren(...ordered.map(createCarouselItem));
  observeProjectVideos(track);
  // Only the centre item can be hovered: the side items sit under the arrow zones.
  bindHoverPreview(track, '.video-item');

  function updateNavZones() {
    const items = track.children;
    if (items.length < 5) return;
    const leftItem = items[1];
    const rightItem = items[3];
    
    const wrapperRect = track.parentElement.getBoundingClientRect();
    const leftRect = leftItem.getBoundingClientRect();
    const rightRect = rightItem.getBoundingClientRect();
    
    // Position zones exactly over the bleeding video frames
    leftZone.style.left = `${leftRect.left - wrapperRect.left}px`;
    leftZone.style.width = `${leftRect.width}px`;

    rightZone.style.left = `${rightRect.left - wrapperRect.left}px`;
    rightZone.style.width = `${rightRect.width}px`;
  }

  // Update on init and on window resize. (No need to update on slide since the shuffled items land in identical physical positions)
  updateNavZones();
  window.addEventListener('resize', updateNavZones);

  let isAnimating = false;

  function slide(direction) {
    if (isAnimating) return;
    isAnimating = true;

    const item = track.querySelector('.video-item');
    const gap = parseFloat(window.getComputedStyle(track).gap) || 0;
    const distance = item.offsetWidth + gap;

    const xMove = direction === 'next' ? -distance : distance;

    const blurElement = document.querySelector('.motion-blur-fe');
    const proxy = { blur: 0 };
    if (blurElement) {
      track.style.filter = 'url(#motion-blur)';
      
      // The position curve is expo.inOut, so speed peaks sharply at 50%.
      // We match this by spiking the blur up with expo.in for the first half,
      // and bringing it down with expo.out for the second half.
      gsap.to(proxy, {
        blur: 40, // Intensity of horizontal blur
        duration: 0.5,
        ease: "expo.in",
        onUpdate: () => {
          blurElement.setAttribute('stdDeviation', `${proxy.blur} 0`);
        },
        onComplete: () => {
          gsap.to(proxy, {
            blur: 0,
            duration: 0.5,
            ease: "expo.out",
            onUpdate: () => {
              blurElement.setAttribute('stdDeviation', `${proxy.blur} 0`);
            }
          });
        }
      });
    }

    gsap.to(track, {
      x: xMove,
      duration: 1,
      ease: "expo.inOut", // Increased animation curve as requested
      onComplete: () => {
        if (direction === 'next') {
          track.appendChild(track.firstElementChild);
        } else {
          track.prepend(track.lastElementChild);
        }
        
        gsap.set(track, { x: 0 });
        if (blurElement) track.style.filter = 'none';
        isAnimating = false;
      }
    });
  }

  rightZone.addEventListener('click', () => slide('next'));
  leftZone.addEventListener('click', () => slide('prev'));

  track.addEventListener('click', (e) => {
    const item = e.target.closest('.video-item');
    if (!item) return;
    
    // Check if it's the center item (index 2)
    const items = Array.from(track.children);
    if (items.indexOf(item) === 2) {
      window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item } }));
    }
  });

  // 1. Staggered Entrance Animation
  const items = track.querySelectorAll('.video-item');
  gsap.from(items, {
    scrollTrigger: {
      trigger: section,
      start: "top 75%",
      once: true
    },
    y: 60,
    opacity: 0,
    scale: 0.9,
    duration: 1.2,
    stagger: 0.1,
    ease: "power3.out"
  });

  // 2. Keyboard Navigation
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    
    const rect = section.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
    
    if (isVisible) {
      if (e.key === 'ArrowRight') slide('next');
      if (e.key === 'ArrowLeft') slide('prev');
    }
  });
}
