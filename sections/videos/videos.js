import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, bindHoverPreview, stopPreview } from '../../shared/media/video-playback.js';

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

  // The seamless loop needs at least 5 tiles (two bleeding off each side of
  // the centre) and an odd count, because the flex track centres its middle
  // tile. Fewer than 5 featured projects are repeated whole, so the order
  // stays A, B, C, A, B, C… while sliding: 3 featured become 9 tiles.
  // An even featured count can never repeat to an odd total; it stops at 5+
  // and the centre tile sits half a tile off. Keep the featured count odd.
  const featured = projects.filter(p => p.featured).slice(0, 5);
  if (!featured.length) return;
  let slots = featured;
  while (slots.length < 5 || (slots.length % 2 === 0 && featured.length % 2 === 1)) {
    slots = [...slots, ...featured];
  }
  const center = Math.floor(slots.length / 2);
  // Rotate so the first featured project lands in the centre slot, the only clickable one.
  const ordered = slots.map((_, i) => slots[(i - center + slots.length) % slots.length]);
  track.replaceChildren(...ordered.map(createCarouselItem));

  // The section sits in the viewport from load, faded out behind the hero
  // (the fly-through tweens its opacity), so an IntersectionObserver alone
  // would fetch the carousel previews while the hero layers still load.
  // Start watching only once Works has begun to fade in. Checked per tick,
  // not per scroll: the scrubbed fly-through keeps easing after scrolling
  // stops. Reads the inline style GSAP writes, so no style recalc.
  function observeOnceRevealed() {
    if (!(parseFloat(section.style.opacity) > 0)) return;
    gsap.ticker.remove(observeOnceRevealed);
    observeProjectVideos(track);
  }
  gsap.ticker.add(observeOnceRevealed);
  // Only the centre item can be hovered: the side items sit under the arrow zones.
  bindHoverPreview(track, '.video-item');

  function updateNavZones() {
    const items = track.children;
    const leftItem = items[center - 1];
    const rightItem = items[center + 1];
    
    const wrapperRect = track.parentElement.getBoundingClientRect();
    const leftRect = leftItem.getBoundingClientRect();
    const rightRect = rightItem.getBoundingClientRect();
    
    // Position zones exactly over the bleeding video frames
    leftZone.style.left = `${leftRect.left - wrapperRect.left}px`;
    leftZone.style.width = `${leftRect.width}px`;

    rightZone.style.left = `${rightRect.left - wrapperRect.left}px`;
    rightZone.style.width = `${rightRect.width}px`;
  }

  const blurFilter = document.getElementById('motion-blur');
  const blurElement = blurFilter?.querySelector('.motion-blur-fe');
  const BLUR_PEAK = 40; // stdDeviation in px at the slide's top speed

  // The track is every tile laid end to end (~9 × 63vw), but only the
  // viewport window of it is ever seen. The filter region is cut to that
  // window: the screen, plus one tile each way for the slide's travel, plus
  // 3σ of blur spill so the edges sample real pixels. The blur is horizontal
  // only, so the region needs no vertical margin. The flex wrapper centres
  // the overflowing track, so the window sits on the track's centre.
  function fitBlurRegion() {
    if (!blurFilter) return;
    const trackWidth = track.offsetWidth;
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    const reach = window.innerWidth / 2 + track.firstElementChild.offsetWidth + gap + BLUR_PEAK * 3;
    const half = Math.min(0.5, reach / trackWidth);
    blurFilter.setAttribute('x', 0.5 - half);
    blurFilter.setAttribute('width', half * 2);
    blurFilter.setAttribute('y', 0);
    blurFilter.setAttribute('height', 1);
  }

  // Update on init and on window resize. (No need to update on slide since the shuffled items land in identical physical positions)
  updateNavZones();
  fitBlurRegion();
  window.addEventListener('resize', () => {
    updateNavZones();
    fitBlurRegion();
  });

  let isAnimating = false;
  let renderedBlur = 0;
  // Each stdDeviation write re-filters the track, so write only when the
  // value moves by a visible step (0.5px)
  function setBlur(value) {
    const stepped = Math.round(value * 2) / 2;
    if (stepped === renderedBlur) return;
    renderedBlur = stepped;
    blurElement.setAttribute('stdDeviation', `${stepped} 0`);
  }

  function slide(direction) {
    if (isAnimating) return;
    isAnimating = true;
    syncZoneHover();

    const item = track.querySelector('.video-item');
    const gap = parseFloat(window.getComputedStyle(track).gap) || 0;
    const distance = item.offsetWidth + gap;

    const xMove = direction === 'next' ? -distance : distance;

    // Nothing should decode under the blur, and the centre tile slides out
    // from under the pointer without a pointerout to stop its loop.
    track.querySelectorAll('video').forEach(stopPreview);

    if (blurElement) {
      track.style.filter = 'url(#motion-blur)';
      const proxy = { blur: 0 };

      // The position curve is expo.inOut, so speed peaks sharply at 50%.
      // We match this by spiking the blur up with expo.in for the first half,
      // and bringing it down with expo.out for the second half.
      gsap.timeline({ onUpdate: () => setBlur(proxy.blur) })
        .to(proxy, { blur: BLUR_PEAK, duration: 0.5, ease: 'expo.in' })
        .to(proxy, { blur: 0, duration: 0.5, ease: 'expo.out' });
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
        syncZoneHover();
      }
    });
  }

  rightZone.addEventListener('click', () => slide('next'));
  leftZone.addEventListener('click', () => slide('prev'));

  // The side tiles sit under the arrow zones, so CSS :hover never reaches
  // them; the zone lights the tile under it (.is-hovered, same red hairline).
  // Cleared for the slide, then re-lit on whichever tile lands under the
  // pointer, since the slide reorders the track.
  let hoveredOffset = 0; // -1 left zone, 1 right zone, 0 none
  function syncZoneHover() {
    const lit = !isAnimating && hoveredOffset ? track.children[center + hoveredOffset] : null;
    for (const item of track.children) item.classList.toggle('is-hovered', item === lit);
  }
  [[leftZone, -1], [rightZone, 1]].forEach(([zone, offset]) => {
    zone.addEventListener('pointerenter', () => { hoveredOffset = offset; syncZoneHover(); });
    zone.addEventListener('pointerleave', () => { hoveredOffset = 0; syncZoneHover(); });
  });

  track.addEventListener('click', (e) => {
    const item = e.target.closest('.video-item');
    if (!item) return;
    
    const items = Array.from(track.children);
    if (items.indexOf(item) === center) {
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
