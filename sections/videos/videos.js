import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { projects, projectDetailData, formatDuration } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, bindHoverPreview, playPreview, stopPreview, holdVideoLoading, resumeVideoLoading } from '../../shared/media/video-playback.js';
import { perfTier } from '../../shared/perf/perf-tier.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';
import { onSwipe } from '../../shared/components/swipe.js';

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
  const tiles = ordered.map(createCarouselItem);
  track.replaceChildren(...tiles);

  // Tiles never leave the DOM or change order: moving one rebuilt its video
  // layer and repainted the track on every landing. The flex row is only the
  // slot map (DOM index j sits where slot j does); each tile is carried to its
  // current slot by transform. `shift` counts the net slides: next moves every
  // tile one slot left.
  const count = tiles.length;
  let shift = 0;
  let step = 0; // one slot: tile width + gap
  const wrapSlot = (s) => ((s % count) + count) % count;
  const slotOf = (i, at = shift) => wrapSlot(i - at);
  const tileAt = (slot) => tiles[wrapSlot(slot + shift)];
  const slotX = (i, slot) => (slot - i) * step;

  function measureStep() {
    const gap = parseFloat(window.getComputedStyle(track).gap) || 0;
    step = tiles[0].offsetWidth + gap;
  }
  function placeTiles() {
    tiles.forEach((tile, i) => gsap.set(tile, { x: slotX(i, slotOf(i)) }));
  }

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
  // Layout ignores the slot transforms, so DOM index center ± 1 is where the
  // side slots are. The track (position: relative) is the tiles'
  // offsetParent, so a slot's place in the wrapper (where the zones live) is
  // the track's own offset (negative: it overflows both sides) plus the tile's.
  function updateNavZones() {
    const leftItem = tiles[center - 1];
    const rightItem = tiles[center + 1];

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

  // On init and on resize; the slots themselves never move, so a slide needs none of it
  centreTrack();
  measureStep();
  placeTiles();
  updateNavZones();
  fitBlurRegion();
  window.addEventListener('resize', () => {
    centreTrack();
    measureStep();
    updateNavZones();
    fitBlurRegion();
    rebuildArrival(); // places the tiles at the new step
  });

  // ── Caption: the centre tile's name, role and running time ──────
  const caption = section.querySelector('.carousel-caption');
  const captionInner = caption?.querySelector('.carousel-caption-inner');
  const captionTitle = caption?.querySelector('.carousel-caption-title');
  const captionMeta = caption?.querySelector('.carousel-caption-meta');
  function fillCaption(tile) {
    if (!caption) return;
    const { title, role, duration } = tile.dataset;
    captionTitle.textContent = title;
    captionMeta.textContent = [role, formatDuration(duration)].filter(Boolean).join(' · ');
  }
  fillCaption(tileAt(center));

  // ── Counter: which featured video is centred, of how many ───────
  // Counts featured projects, not tiles: with repeats (4 featured = 8
  // tiles) the fifth tile is 01 again.
  const count2 = (n) => String(n).padStart(2, '0');
  const counter = section.querySelector('.carousel-count');
  const counterDigits = counter?.querySelector('.carousel-count-digits');
  const numberOf = (tile) => featured.findIndex(p => p.id === tile.dataset.projectId) + 1;
  if (counter) {
    counter.hidden = featured.length < 2;
    counter.querySelector('.carousel-count-total').textContent = `/ ${count2(featured.length)}`;
    counterDigits.textContent = count2(numberOf(tileAt(center)));
  }

  // The number rolls the way the reel turns: up and out for next, the new
  // one rising from below (down for prev), timed with the caption's wipe so
  // the name and its number change together
  let counterRoll = null;
  function rollCounter(direction, nextTile) {
    if (!counter) return;
    counterRoll?.kill();
    const away = direction === 'next' ? -110 : 110;
    counterRoll = gsap.timeline()
      .to(counterDigits, { yPercent: away, duration: 0.35, ease: 'power3.in' })
      .call(() => { counterDigits.textContent = count2(numberOf(nextTile)); }, null, 0.45)
      .fromTo(counterDigits, { yPercent: -away }, { yPercent: 0, duration: 0.6, ease: 'expo.out', immediateRender: false }, 0.45);
  }

  // The words leave the way the tiles go and the next name arrives from
  // where its tile comes in, on clip-path wipes, while the hairline under
  // them holds. Out on power3.in over the slide's slow start, so the old
  // name is gone before the blur peaks; the swap lands at the slide's
  // midpoint; in on expo.out, settling with the tile (the slide is 1s).
  const CLIP_SHOWN = 'inset(0% 0% 0% 0%)';
  const CLIP_LEFT = 'inset(0% 100% 0% 0%)'; // collapsed onto the left edge
  const CLIP_RIGHT = 'inset(0% 0% 0% 100%)'; // collapsed onto the right edge
  let captionSwap = null;
  function slideCaption(direction, nextTile) {
    if (!caption) return;
    captionSwap?.kill();
    const exit = direction === 'next' ? CLIP_LEFT : CLIP_RIGHT;
    const enter = direction === 'next' ? CLIP_RIGHT : CLIP_LEFT;
    captionSwap = gsap.timeline()
      .to(captionInner, { clipPath: exit, duration: 0.35, ease: 'power3.in' })
      .call(() => fillCaption(nextTile), null, 0.45)
      .fromTo(captionInner, { clipPath: enter }, { clipPath: CLIP_SHOWN, duration: 0.6, ease: 'expo.out', immediateRender: false }, 0.45);
  }

  let isAnimating = false;
  let onLanded = null; // called after each slide lands; the mobile block below sets it
  // The arrival nudge (below the arrival): pending or playing, and whether
  // it's already been seen or made pointless by a slide
  let nudge = null;
  let nudged = false;
  let hasSlid = false;
  function cancelNudge() {
    if (!nudge) return;
    nudge.kill();
    nudge = null;
    gsap.set(track, { x: 0 });
  }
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
    hasSlid = true;
    cancelNudge();
    syncZoneHover();

    const delta = direction === 'next' ? 1 : -1;
    const nextShift = shift + delta;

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

    // `shift` moves only on landing: until then the old centre is still the
    // clickable one, and the hover and focus syncs read the old slots
    const land = () => {
      shift = nextShift;
      placeTiles(); // a no-op unless a resize changed the step mid-slide
      resumeVideoLoading(track);
      isAnimating = false;
      syncZoneHover();
      syncFocusable();
      onLanded?.();
    };

    // Reduced motion: no travel and no blur, a quick dip to the next cut
    // (land() puts every tile in its new slot while the track is dark)
    // (the caption dips with it and changes in the dark)
    const nextTile = tiles[wrapSlot(center + nextShift)];
    if (reduceMotion.matches) {
      const dipping = caption ? [track, captionInner] : track;
      gsap.timeline()
        .to(dipping, { opacity: 0, duration: 0.18, ease: 'power1.in' })
        .call(land)
        .call(() => {
          fillCaption(nextTile);
          if (counterDigits) counterDigits.textContent = count2(numberOf(nextTile));
        })
        .to(dipping, { opacity: 1, duration: 0.26, ease: 'power1.out' });
      return;
    }
    slideCaption(direction, nextTile);
    rollCounter(direction, nextTile);

    // Lite: the same slide, sharp. Re-blurring a screen-wide layer every frame
    // is what integrated graphics stutter on, and a stuttering blur reads as
    // judder, not speed (Najah, PLAN.md 10.11)
    if (blurElement && perfTier() !== 'lite') {
      wrapper.style.filter = 'url(#motion-blur)';
      const proxy = { blur: 0 };

      // The position curve is expo.inOut, so speed peaks sharply at 50%.
      // We match this by spiking the blur up with expo.in for the first half,
      // and bringing it down with expo.out for the second half.
      gsap.timeline({ onUpdate: () => setBlur(proxy.blur) })
        .to(proxy, { blur: BLUR_PEAK, duration: 0.5, ease: 'expo.in' })
        .to(proxy, { blur: 0, duration: 0.5, ease: 'expo.out' });
    }

    // The tile leaving one end wraps to the other first, one slot past the far
    // end, so it slides in like the rest. Both places are off screen: the end
    // slots lie wholly past the side tiles, which only bleed in.
    tiles.forEach((tile, i) => {
      const from = slotOf(i);
      const to = slotOf(i, nextShift);
      if (Math.abs(to - from) > 1) gsap.set(tile, { x: slotX(i, to + delta) });
    });

    gsap.to(tiles, {
      x: (i) => slotX(i, slotOf(i, nextShift)),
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
  // pointer.
  let hoveredOffset = 0; // -1 left zone, 1 right zone, 0 none
  function syncZoneHover() {
    const lit = !isAnimating && hoveredOffset ? tileAt(center + hoveredOffset) : null;
    for (const item of tiles) item.classList.toggle('is-hovered', item === lit);
  }
  const light = (offset) => () => { hoveredOffset = offset; syncZoneHover(); };
  [[leftZone, -1], [rightZone, 1]].forEach(([zone, offset]) => {
    zone.addEventListener('pointerenter', light(offset));
    zone.addEventListener('pointerleave', light(0));
    // Pointer only: the counter's steps are the same two moves as real
    // buttons, so keyboard and screen readers get them there, once
    zone.setAttribute('aria-hidden', 'true');
  });

  // The counter's steps light the tile they'd bring in, hovered or focused,
  // so the small arrow under the frame points at something on screen
  [['.carousel-step-prev', -1, 'prev'], ['.carousel-step-next', 1, 'next']].forEach(([selector, offset, direction]) => {
    const button = section.querySelector(selector);
    if (!button) return;
    button.addEventListener('click', () => slide(direction));
    button.addEventListener('pointerenter', light(offset));
    button.addEventListener('pointerleave', light(0));
    button.addEventListener('focus', light(offset));
    button.addEventListener('blur', light(0));
  });

  function openCentre(item) {
    if (item !== tileAt(center)) return;
    window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item } }));
  }

  // Only the centre tile opens, so it's the only one Tab reaches. Re-run
  // after every slide; if the focused tile slid out of the centre, focus
  // follows the one that landed.
  function syncFocusable() {
    const hadFocus = track.contains(document.activeElement);
    const centreTile = tileAt(center);
    tiles.forEach((item) => { item.tabIndex = item === centreTile ? 0 : -1; });
    if (hadFocus) centreTile.focus({ preventScroll: true });
  }
  tiles.forEach((item) => {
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
    const centreTile = tileAt(center);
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
    // the scroll at once and ease into their slots. xPercent (of the tile's
    // width, so 12vw is converted), not x: x holds each tile's slot, and GSAP
    // composes the two.
    const sides = tiles.filter(tile => tile !== centreTile);
    tl.fromTo(sides,
      { xPercent: (_, tile) => (slotOf(tiles.indexOf(tile)) < center ? -12 : 12) * window.innerWidth / tile.offsetWidth, opacity: 0 },
      { xPercent: 0, opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.82);

    // The title card follows the shot: a dissolve once the camera has stopped
    // and the caption with it: it names the frame the camera landed on
    const titles = [header, caption].filter(Boolean);
    if (titles.length) tl.fromTo(titles, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'sine.inOut' }, 0.9);
    return tl;
  }

  // Rebuilt on resize (the vanishing point moves) and when a slide has put a
  // different tile in the centre, so scrolling back up flies away from the one
  // on screen. Not mid-slide: the tiles are moving and the centre is about to change.
  function rebuildArrival() {
    if (isAnimating) return;
    // revert() puts back the transforms from when the arrival was built,
    // slots from before any slide since, so re-place the tiles after it
    if (arrival) arrival.revert();
    placeTiles();
    arrival = buildArrival(reduceMotion.matches);
    arrivalCentre = tileAt(center);
    arrival.progress(flight);
  }

  rebuildArrival();
  window.addEventListener('heroFlight', (e) => {
    flight = e.detail.progress;
    if (tileAt(center) !== arrivalCentre) rebuildArrival();
    else arrival.progress(flight);
    maybeNudge();
  });

  // ── Nudge: once per visit, the reel shows it turns ─────────────
  // A beat after the camera lands, the whole row leans a little toward the
  // next video and settles back, so the side tiles read as more to come, not
  // as framing. Never once the visitor has slid it themselves, never under
  // reduced motion. On the track, which only `left` touches; the tiles' own
  // transforms (slots, arrival) compose under it untouched.
  const NUDGE = 0.06; // of one slot: ~50px at 1440, felt but not a slide
  function maybeNudge() {
    if (nudged || hasSlid || reduceMotion.matches || featured.length < 2) return;
    // Scrolled back up into the flight before it fired: wait for the next landing
    if (flight < 0.999) { cancelNudge(); return; }
    if (nudge) return;
    nudge = gsap.delayedCall(0.6, () => {
      // Scrolled on past Works before the beat was up: try again next landing
      const rect = section.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.25 || rect.bottom < window.innerHeight * 0.75) { nudge = null; return; }
      nudged = true;
      // A slow lean (sine.inOut, like a hand testing the weight), then a
      // release that overshoots nothing: expo.out puts it home quickly and
      // lets it settle, the same landing curve as the slide itself
      nudge = gsap.timeline({ onComplete: () => { nudge = null; } })
        .to(track, { x: () => -step * NUDGE, duration: 0.55, ease: 'sine.inOut' })
        .to(track, { x: 0, duration: 0.9, ease: 'expo.out' });
    });
  }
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

    // Works sits under the hero in its pinned stack, so its rect counts as on
    // screen through the whole fly-through: the keys wait for the arrival to
    // land (the side tiles settle at progress 1), or they slid a carousel the
    // hero still covered
    const rect = section.getBoundingClientRect();
    const isVisible = flight >= 0.999 && rect.top < window.innerHeight && rect.bottom > 0;
    
    if (isVisible) {
      if (e.key === 'ArrowRight') slide('next');
      if (e.key === 'ArrowLeft') slide('prev');
    }
  });

  // 3. Mobile layout: a thumb, not a mouse
  if (!isMobileLayout()) return;

  // The side tiles are only slivers on a phone, so a swipe anywhere on the
  // carousel pages it, the same slide the arrows play
  onSwipe(wrapper, (dir) => slide(dir > 0 ? 'next' : 'prev'));

  // Nothing hovers, so the centred tile plays its loop on its own: once the
  // camera has landed on Works, while the carousel is on screen, never mid-slide
  // and never under the detail view (which has taken that tile's video)
  let inView = false;
  let detailOpen = false;
  function syncCentrePlayback() {
    const centreTile = tileAt(center);
    tiles.forEach((tile) => {
      const video = tile.querySelector('video[data-preview-src]');
      if (!video) return;
      const play = tile === centreTile && inView && !isAnimating && !detailOpen && flight >= 1;
      if (play) playPreview(video);
      else if (!video.paused) stopPreview(video);
    });
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncCentrePlayback();
  }, { threshold: 0.6 }).observe(wrapper);
  window.addEventListener('heroFlight', syncCentrePlayback);
  window.addEventListener('detailStateChange', (e) => {
    if (e.detail.id !== 'video') return;
    detailOpen = e.detail.isOpen;
    // On close the video flies home first (0.8s) and is handed back to its tile
    if (detailOpen) syncCentrePlayback();
    else setTimeout(syncCentrePlayback, 1000);
  });

  onLanded = syncCentrePlayback;
}
