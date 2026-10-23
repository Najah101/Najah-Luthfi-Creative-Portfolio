import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, bindHoverPreview, stopPreview, holdVideoLoading, resumeVideoLoading } from '../../shared/media/video-playback.js';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
  const wrapper = track?.parentElement; // .carousel-wrapper: positioned, the track's offsetParent
  const leftZone = document.querySelector('.nav-left');
  const rightZone = document.querySelector('.nav-right');

  if (!track || !leftZone || !rightZone) return;

  // The seamless loop needs at least 5 tiles (two bleeding off each side of
  // the centre). Fewer than 5 featured projects are repeated whole, so the
  // order stays A, B, C, D, A, B, C, D… while sliding: 4 featured become 8
  // tiles. An even total has no middle tile, so centreTrack() shifts the
  // track half a slot to put tile `center` mid-screen.
  const featured = projects.filter(p => p.featured).slice(0, 5);
  if (!featured.length) return;
  let slots = featured;
  while (slots.length < 5) slots = [...slots, ...featured];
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

  // Position zones exactly over the bleeding video frames. From layout, not
  // rects: the arrival can leave the side tiles mid-transform when this runs.
  // The track's will-change: transform makes it the tiles' offsetParent, so a
  // tile's place in the wrapper (where the zones live) is the track's own
  // offset (negative: it overflows both sides) plus the tile's.
  function updateNavZones() {
    const items = track.children;
    const leftItem = items[center - 1];
    const rightItem = items[center + 1];

    leftZone.style.left = `${track.offsetLeft + leftItem.offsetLeft}px`;
    leftZone.style.width = `${leftItem.offsetWidth}px`;

    rightZone.style.left = `${track.offsetLeft + rightItem.offsetLeft}px`;
    rightZone.style.width = `${rightItem.offsetWidth}px`;
  }

  const blurFilter = document.getElementById('motion-blur');
  const blurElement = blurFilter?.querySelector('.motion-blur-fe');
  const BLUR_PEAK = 25; // stdDeviation in px at the slide's top speed

  // The blur goes on the screen-wide wrapper, not on the track (every tile
  // end to end, ~9 × 63vw): a filter on the moving track needed a region one
  // tile wider each way to cover its travel, about twice the pixels blurred
  // every frame. The wrapper stands still while the track slides under it, so
  // its region is just the screen plus 3σ of blur spill each side, and the
  // clip margin lets the bleeding tiles paint that far so the screen edges
  // sample real pixels, not transparent. The blur is horizontal only, so the
  // region needs no vertical margin.
  const BLUR_SPILL = BLUR_PEAK * 3;
  wrapper.style.overflowClipMargin = `${BLUR_SPILL}px`;
  function fitBlurRegion() {
    if (!blurFilter) return;
    const spill = BLUR_SPILL / wrapper.offsetWidth;
    blurFilter.setAttribute('x', -spill);
    blurFilter.setAttribute('width', 1 + spill * 2);
    blurFilter.setAttribute('y', 0);
    blurFilter.setAttribute('height', 1);
  }

  // The wrapper centres the track, so with an even tile count the screen's
  // middle falls in the gap left of tile `center`; pull the track back half a
  // slot. `left` (the track is position: relative), not a transform: the slide
  // owns the transform, and offsetLeft, which the zones read, includes `left`.
  function centreTrack() {
    if (slots.length % 2) return;
    const gap = parseFloat(window.getComputedStyle(track).gap) || 0;
    track.style.left = `${-(track.firstElementChild.offsetWidth + gap) / 2}px`;
  }

  // Update on init and on window resize. (No need to update on slide since the shuffled items land in identical physical positions)
  centreTrack();
  updateNavZones();
  fitBlurRegion();
  window.addEventListener('resize', () => {
    centreTrack();
    updateNavZones();
    fitBlurRegion();
    rebuildArrival();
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
    // from under the pointer without a pointerout to stop its loop. Only a
    // video that has moved off its first frame: stopPreview seeks to 0, and a
    // seek decodes a frame even when it's already there, so stopping every
    // primed tile cost a burst of decodes on the slide's first frame.
    track.querySelectorAll('video').forEach((video) => {
      if (!video.paused || video.currentTime > 0) stopPreview(video);
    });
    // Tiles crossing the screen edge would load or drop their previews mid-slide
    holdVideoLoading(track);

    // The tiles shift one slot and the track snaps back under them, so every
    // tile lands in an identical physical position
    const land = () => {
      if (direction === 'next') {
        track.appendChild(track.firstElementChild);
      } else {
        track.prepend(track.lastElementChild);
      }
      gsap.set(track, { x: 0 });
      resumeVideoLoading(track);
      isAnimating = false;
      syncZoneHover();
      syncFocusable();
    };

    // Reduced motion: no travel and no blur, a quick dip to the next cut
    if (reduceMotion.matches) {
      gsap.timeline()
        .to(track, { opacity: 0, duration: 0.18, ease: 'power1.in' })
        .call(land)
        .to(track, { opacity: 1, duration: 0.26, ease: 'power1.out' });
      return;
    }

    if (blurElement) {
      wrapper.style.filter = 'url(#motion-blur)';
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
      // Slow off the mark, fast through the middle (where the blur peaks), slow
      // into the slot: the slide reads as one decisive pull
      ease: 'expo.inOut',
      onComplete: () => {
        if (blurElement) wrapper.style.filter = 'none';
        land();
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
  [[leftZone, -1, 'Previous video'], [rightZone, 1, 'Next video']].forEach(([zone, offset, label]) => {
    zone.addEventListener('pointerenter', () => { hoveredOffset = offset; syncZoneHover(); });
    zone.addEventListener('pointerleave', () => { hoveredOffset = 0; syncZoneHover(); });
    // Keyboard: the zone is a button, and focusing it lights its tile the
    // way hovering does, so the focus ring is the same red hairline.
    Object.assign(zone, { tabIndex: 0 });
    zone.setAttribute('role', 'button');
    zone.setAttribute('aria-label', label);
    zone.addEventListener('focus', () => { hoveredOffset = offset; syncZoneHover(); });
    zone.addEventListener('blur', () => { hoveredOffset = 0; syncZoneHover(); });
    zone.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      zone.click();
    });
  });

  function openCentre(item) {
    if (Array.from(track.children).indexOf(item) !== center) return;
    window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item } }));
  }

  // Only the centre tile opens, so it's the only one Tab reaches. Re-run
  // after every slide (which reorders the track); if the focused tile slid
  // out of the centre, focus follows the one that landed.
  function syncFocusable() {
    const hadFocus = track.contains(document.activeElement);
    Array.from(track.children).forEach((item, i) => { item.tabIndex = i === center ? 0 : -1; });
    if (hadFocus) track.children[center].focus({ preventScroll: true });
  }
  Array.from(track.children).forEach((item) => {
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', `Open ${item.dataset.title}`);
  });
  syncFocusable();

  track.addEventListener('click', (e) => {
    const item = e.target.closest('.video-item');
    if (item) openCentre(item);
  });
  track.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest('.video-item');
    if (!item) return;
    e.preventDefault();
    openCentre(item);
  });

  // 1. Arrival: Works is where the hero's camera has been flying to. It sits
  // under the hero in the same pinned stack, and this paused timeline is
  // scrubbed by the hero's own progress (`heroFlight`), so it can't drift from
  // the clouds. Its positions are fly-through progress (the timeline is 1 long);
  // the hero starts dissolving at SKY_THINS, which is when any of this shows.
  const SKY_THINS = 0.45; // hero.js HERO_FADE_START
  let flight = 0;
  let arrival = null;
  let arrivalCentre = null;

  function buildArrival(calm) {
    const centreTile = track.children[center];
    const header = section.querySelector('.video-header');
    const tl = gsap.timeline({ paused: true });
    tl.set(section, { pointerEvents: 'auto' }, SKY_THINS);

    // Reduced motion: no flight, the hero and Works only cross-dissolve
    if (calm) {
      tl.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 1 - SKY_THINS, ease: 'sine.inOut' }, SKY_THINS);
      return tl;
    }

    // Already in place under the opaque sky, so the tile is there when the
    // clouds start to thin
    tl.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: 'none' }, SKY_THINS - 0.1);

    // The centre tile starts small at the camera's vanishing point (the screen's
    // centre, where the cloud layers scale from) and grows to its slot.
    // power2.inOut: gathers speed with the push through the cloud, then brakes
    // so the camera lands on the frame instead of hitting it.
    tl.fromTo(centreTile,
      { scale: 0.12, y: () => window.innerHeight / 2 - (wrapper.offsetTop + track.offsetTop + centreTile.offsetTop + centreTile.offsetHeight / 2) },
      { scale: 1, y: 0, duration: 1 - (SKY_THINS - 0.1), ease: 'power2.inOut' }, SKY_THINS - 0.1);
    // Dim far away, full once the clouds are thin enough to show it
    tl.fromTo(centreTile, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'sine.inOut' }, SKY_THINS - 0.05);

    // The view widens as the camera settles: the neighbours slide in from the
    // edges they bleed off. power2.out, like the hero's leaving UI: they answer
    // the scroll at once and ease into their slots.
    const sides = Array.from(track.children).filter(tile => tile !== centreTile);
    tl.fromTo(sides,
      { x: (i, tile) => (tile.offsetLeft < centreTile.offsetLeft ? -1 : 1) * window.innerWidth * 0.12, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.82);

    // The title card follows the shot: a dissolve once the camera has stopped
    if (header) tl.fromTo(header, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'sine.inOut' }, 0.9);
    return tl;
  }

  // Rebuilt on resize (the vanishing point moves) and when a slide has put a
  // different tile in the centre, so scrolling back up flies away from the one
  // on screen. Not mid-slide: the track is moving and about to reorder.
  function rebuildArrival() {
    if (isAnimating) return;
    if (arrival) arrival.revert();
    arrival = buildArrival(reduceMotion.matches);
    arrivalCentre = track.children[center];
    arrival.progress(flight);
  }

  rebuildArrival();
  window.addEventListener('heroFlight', (e) => {
    flight = e.detail.progress;
    if (track.children[center] !== arrivalCentre) rebuildArrival();
    else arrival.progress(flight);
  });
  reduceMotion.addEventListener('change', rebuildArrival);

  // 2. Keyboard Navigation
  // Not under a View All: the section still counts as on screen behind the
  // fixed overlay, and All Works' own arrows move its grid. A key another
  // control already used (preventDefault) is left alone too.
  const openViewAlls = new Set();
  window.addEventListener('viewAllStateChange', (e) => {
    if (e.detail.isOpen) openViewAlls.add(e.detail.id);
    else openViewAlls.delete(e.detail.id);
  });
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || openViewAlls.size) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const rect = section.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
    
    if (isVisible) {
      if (e.key === 'ArrowRight') slide('next');
      if (e.key === 'ArrowLeft') slide('prev');
    }
  });
}
