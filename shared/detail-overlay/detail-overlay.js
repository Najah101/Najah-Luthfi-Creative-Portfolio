import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { projects, projectDetailData, formatDuration } from '../content/projects.js';
import { createProjectMedia, loadFullCut, playFullCut, returnToPreview, releaseProjectVideos, parkStrip, unparkStrip } from '../media/video-playback.js';
import { resetCursorHover } from '../cursor/cursor.js';
import { createViewerNav, nearestVisible } from '../components/viewer-nav.js';
import { createDialogFocus } from '../components/dialog-focus.js';
import { isMobileLayout } from '../layout/layout-mode.js';
import { createBackStep } from '../layout/back-button.js';
import { onSwipe, onSwipeDown } from '../components/swipe.js';

gsap.registerPlugin(Flip);

// Full-screen viewer for videos (stills have their own, sections/stills/still-viewer.js).
// A section opens it by dispatching `open-video-detail` with { item, ids? }; it never imports this file.
// The media element is physically moved into the overlay and Flip-animated
// from its old box, then Flip.fit back on close.
//
// Once landed, the arrows (and ←/→) page through `ids` (default: the
// featured projects, as the carousel shows them). Paging slides the current
// video off one side as the next comes in from the other (shared/components/
// viewer-nav.js, the same slide as the stills viewer). A paged-in project
// gets fresh media built from its content entry; the opening tile's own
// element goes home the moment it slides out. Closing flies to a visible tile
// of the current project among the opening tile's siblings, or fades out.

const byId = new Map(projects.map(project => [project.id, project]));
// The carousel's tiles: up to the first 5 featured, in array order
const FEATURED_IDS = projects.filter(p => p.featured).slice(0, 5).map(p => p.id);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Black gap between two videos on the strip while paging (px), like the
// gutter between frames on film; clears the blur's spill at the slide's peak
const PAGE_GUTTER = 64;

// Mobile layout: the frame spans the screen's width, and a 9:16 reel
// pillarboxed in a 16:9 frame that narrow is a sliver. Reels get a 4:5 frame
// instead (Instagram's own portrait crop, where most visitors arrive from),
// still showing the whole shot, contained. Desktop keeps one 16:9 frame.
const mobile = isMobileLayout();
const frameAspect = (aspect) => (mobile && aspect === '9:16' ? '4 / 5' : '16 / 9');

export function initDetailOverlay() {
  const detailOverlay = document.querySelector('.project-detail-overlay');
  const detailVideoContainer = document.querySelector('.detail-video-container');
  const detailOverlayBg = document.querySelector('.detail-overlay-bg');
  const detailTitle = document.querySelector('.detail-title');
  const detailMeta = document.querySelector('.detail-meta');
  const detailDuration = document.querySelector('.detail-duration-val');
  const detailYear = document.querySelector('.detail-year-val');
  const detailRole = document.querySelector('.detail-role-val');
  const detailSoftware = document.querySelector('.detail-software-val');
  const detailInstagram = document.querySelector('.detail-instagram-val');
  const detailDescription = document.querySelector('.detail-description');

  if (!detailOverlay || !detailVideoContainer) return;

  const nav = createViewerNav(detailOverlay, { noun: 'video', blurId: 'detail-motion-blur' });
  // Named by the project's title; focus lands on the close X
  detailTitle.id ||= 'detail-title';
  const dialog = createDialogFocus(detailOverlay, {
    labelledBy: detailTitle,
    initial: () => detailOverlay.querySelector('.detail-close'),
  });
  const backStep = createBackStep(closeDetail);
  // The info column's parts swap together when paging
  const infoParts = [detailTitle, detailMeta, detailDescription].filter(Boolean);

  let activeGridItem = null; // the tile the detail opened from
  // What the frame shows now: { media, video, fresh }. `fresh` = built for a
  // paged-in project; otherwise it is the opening tile's own element.
  let current = null;
  let ids = [];
  let idx = 0;
  let hasLanded = false;
  let slideTween = null;
  // The opening flight, so a close that starts mid-flight can stop it: left
  // running, its onComplete would start the full cut (sound, controls) during
  // the flight back, or throw once the close has cleared `current`
  let openTween = null;

  // Optional fields: an empty value hides its row.
  function fillOptional(el, value) {
    el.textContent = value || '';
    (el.closest('.detail-meta-item') || el).hidden = !value;
  }

  // 124000 → "124K". Compact reads like a social count, not an accounting figure.
  const compactCount = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

  // Views and/or a link to the post. Built with DOM APIs, never innerHTML:
  // both values come from content data.
  function fillInstagram(url, views) {
    const row = detailInstagram.closest('.detail-meta-item');
    row.hidden = !url && !views;
    detailInstagram.replaceChildren();
    if (row.hidden) return;

    const label = views ? `${compactCount.format(Number(views))} views` : 'View post';
    if (!url) {
      detailInstagram.textContent = label;
      return;
    }
    const link = document.createElement('a');
    link.className = 'detail-instagram-link';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.cursor = 'OPEN';
    const arrow = document.createElement('span');
    arrow.className = 'detail-instagram-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    link.append(`${label} `, arrow);
    detailInstagram.replaceChildren(link);
  }

  // `data` has the data-* field names: a tile's dataset, or projectDetailData()
  function fillInfo(data) {
    detailTitle.textContent = data.title || '';
    detailDuration.textContent = formatDuration(data.duration);
    fillOptional(detailYear, data.year);
    fillOptional(detailRole, data.role);
    fillOptional(detailSoftware, data.tools);
    fillOptional(detailDescription, data.description);
    fillInstagram(data.instagramUrl, data.instagramViews);
  }

  // Portrait video shares the 16:9 frame; CSS (.is-portrait) fits it whole
  // inside, pillarboxed, rather than zooming it to fill. Per media element,
  // since two can share the frame mid-slide.
  const markPortrait = (media, aspect) => media.classList.toggle('is-portrait', aspect === '9:16');

  // The frame's shape (frameAspect above). Paging between a film and a reel on
  // a phone reshapes it: the height travels with the slide, on the slide's
  // own curve, so the strip and the frame land together.
  function setFrame(aspect, { animate = false } = {}) {
    const next = frameAspect(aspect);
    if (detailVideoContainer.dataset.frame === next) return;
    const from = detailVideoContainer.offsetHeight;
    detailVideoContainer.dataset.frame = next;
    detailVideoContainer.style.aspectRatio = next;
    if (!animate || reduceMotion.matches) return;
    gsap.fromTo(detailVideoContainer, { height: from },
      { height: detailVideoContainer.offsetHeight, duration: 0.8, ease: 'power4.inOut', clearProps: 'height' });
  }

  function openDetailFromElement(item, sequence) {
    if (activeGridItem) return;

    const media = item.querySelector('.video-placeholder') || item.querySelector('video');
    if (!media) return;
    activeGridItem = item;
    const video = media.querySelector?.('video[data-full-src]') || null;
    current = { media, video, fresh: false };

    const id = item.dataset.projectId;
    const list = sequence || FEATURED_IDS;
    ids = list.includes(id) ? list : [id];
    idx = ids.indexOf(id);
    nav.setTotal(ids.length);
    nav.setCount(idx + 1);

    gsap.killTweensOf([...infoParts, ...nav.controls]);
    gsap.set(infoParts, { clearProps: 'opacity,transform' });
    fillInfo(item.dataset);

    if (video) loadFullCut(video);
    // iOS lets a video play with sound only from inside the tap itself, not
    // from the flight's onComplete 0.9s later (it would fall back to muted),
    // so on a phone the film starts rolling as it flies in
    if (video && mobile) playFullCut(video);

    markPortrait(media, item.dataset.aspect);
    // A vertical tile's three frames: only the middle one (the poster) flies,
    // the side ones stay in the tile until it comes home (retire)
    current.strip = parkStrip(media, item);
    setFrame(item.dataset.aspect);
    // Desktop: the frame takes 65% of the row beside the info column. Mobile
    // stacks them, and the column's flex basis would be a height there.
    if (!mobile) detailVideoContainer.style.flex = '0 0 65%';

    const state = Flip.getState(media);
    detailVideoContainer.appendChild(media);
    detailOverlay.classList.add('is-active');
    dialog.open();
    backStep.open();
    // The tile's media moves here under a still pointer, so no mouseout
    // clears its VIEW label: clear it now, as on close
    resetCursorHover();
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true, id: 'video' } }));

    hasLanded = false;
    // Reduced motion: no flight; the video is placed at once and fades up
    // as the backdrop does
    const calm = reduceMotion.matches;
    openTween = Flip.from(state, {
      duration: calm ? 0 : 0.9,
      ease: 'power4.inOut',
      absolute: true,
      scale: true,
      zIndex: 1001,
      onComplete: () => {
        openTween = null;
        // Closed before it landed: the close owns the media now (and may
        // already have cleared `current`), so no sound and no controls
        if (!current || !detailOverlay.classList.contains('is-active')) return;
        hasLanded = true;
        if (current.video) playFullCut(current.video);
      }
    });
    if (calm) gsap.fromTo(media, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power1.out' });
    // With the close X (CSS): after the flight has mostly landed
    gsap.fromTo(nav.controls, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out', delay: 0.5, stagger: 0.05 });
  }

  window.addEventListener('open-video-detail', (e) => {
    if (e.detail && e.detail.item) {
      openDetailFromElement(e.detail.item, e.detail.ids);
    }
  });

  // The page that slid out. The opening tile's element goes home now, behind
  // the backdrop, so the grid is whole again; fresh media is thrown away.
  function retire(page) {
    if (page.video) page.video.controls = false;
    if (!page.fresh) {
      gsap.set(page.media, { clearProps: 'all' });
      page.media.classList.remove('is-portrait');
      activeGridItem.appendChild(page.media);
      unparkStrip(page.strip, page.media);
      if (page.video) returnToPreview(page.video);
      return;
    }
    releaseProjectVideos(page.media);
    page.media.remove();
  }

  // The info column follows the strip: out the way the video leaves, in the
  // way the next arrives, swapping while the frame is mid-pull
  function swapInfo(data, dir) {
    gsap.killTweensOf(infoParts);
    if (reduceMotion.matches) {
      gsap.timeline()
        .to(infoParts, { opacity: 0, duration: 0.15, ease: 'power1.in' })
        .call(() => fillInfo(data))
        .to(infoParts, { opacity: 1, duration: 0.25, ease: 'power1.out' });
      return;
    }
    // .set, not .fromTo: a fromTo in a timeline renders its from-values the
    // moment the timeline is built, which jerked the old text sideways before
    // it had faded
    gsap.timeline()
      .to(infoParts, { opacity: 0, x: -24 * dir, duration: 0.28, ease: 'power2.in', stagger: 0.04 })
      .call(() => fillInfo(data))
      .set(infoParts, { x: 24 * dir })
      .to(infoParts, { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out', stagger: 0.06 });
  }

  function go(dir) {
    if (!activeGridItem || !hasLanded || ids.length < 2) return;
    // A click mid-slide lands the running one first, then starts from there
    if (slideTween) slideTween.progress(1);

    idx = (idx + dir + ids.length) % ids.length;
    nav.setCount(idx + 1, dir);
    const project = byId.get(ids[idx]);
    if (!project) return;

    const out = current;
    if (out.video) out.video.pause();

    let media;
    if (project.videoUrl) {
      media = createProjectMedia(project, { strip: false });
    } else {
      media = document.createElement('span');
      media.className = 'video-placeholder';
      media.textContent = project.title;
    }
    media.classList.add('detail-paged-media');
    markPortrait(media, project.aspect);
    detailVideoContainer.appendChild(media);
    const video = media.querySelector?.('video[data-full-src]') || null;
    // The poster covers the frame while the full cut buffers through the slide
    if (video) loadFullCut(video);
    // Inside the swipe or tap that paged here, for iOS's sound rule (see open)
    if (video && mobile) playFullCut(video);
    current = { media, video, fresh: true };

    setFrame(project.aspect, { animate: true });
    swapInfo(projectDetailData(project), dir);

    const page = current;
    detailVideoContainer.classList.add('is-paging');
    slideTween = nav.slide({
      out: out.media,
      inc: media,
      dir,
      // One frame plus a gutter: butted edge to edge, the slow start of the
      // pull left a sliver of the next video (and its blur spill) at the
      // frame's edge before it moved
      distance: detailVideoContainer.offsetWidth + PAGE_GUTTER,
      onComplete: () => {
        slideTween = null;
        detailVideoContainer.classList.remove('is-paging');
        retire(out);
        // Sound on once it has landed, unless a newer page took over meanwhile
        if (current === page && page.video) playFullCut(page.video);
      },
    });
  }

  // The current project's tile to land on: the visible copy nearest the
  // screen centre among the opening tile's siblings (the carousel track, the
  // View All grid). The opening tile itself while it still lends its media.
  function findTile() {
    if (!current.fresh) return activeGridItem;
    const scope = activeGridItem.parentElement;
    if (!scope || !document.contains(scope)) return null;
    return nearestVisible(scope.querySelectorAll(`[data-project-id="${CSS.escape(ids[idx])}"]`));
  }

  function finishClose() {
    detailVideoContainer.style.width = '';
    detailVideoContainer.style.height = '';
    detailVideoContainer.style.aspectRatio = '';
    detailVideoContainer.style.flex = '';
    delete detailVideoContainer.dataset.frame;
    activeGridItem = null;
    current = null;
  }

  function closeDetail() {
    if (!activeGridItem || !current) return;

    // Land any slide, so close starts from one still frame
    if (slideTween) slideTween.progress(1);
    // Closed mid-flight: the flight back starts from wherever it is now
    if (openTween) { openTween.kill(); openTween = null; }
    hasLanded = false;

    const page = current;
    if (page.video) {
      page.video.controls = false;
      page.video.pause();
    }

    // Freeze the container at its current size so the flight back isn't
    // measured against a box that collapses once the media leaves it.
    const rect = detailVideoContainer.getBoundingClientRect();
    detailVideoContainer.style.width = rect.width + 'px';
    detailVideoContainer.style.height = rect.height + 'px';

    detailOverlay.classList.remove('is-active');
    dialog.close();
    backStep.close();
    // The X fades out under a still pointer (LEARNED: clear cursor on close)
    resetCursorHover();
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false, id: 'video' } }));
    gsap.killTweensOf(nav.controls);
    gsap.to(nav.controls, { opacity: 0, duration: 0.15, ease: 'power1.in' });

    const target = findTile();

    // Paged to a project with no tile on screen: nothing to fly back to, so
    // it sinks away as the backdrop lifts. Reduced motion: never a flight,
    // just a fade, and the tile is whole again behind the backdrop.
    const calm = reduceMotion.matches;
    if (!target || calm) {
      gsap.to(page.media, {
        opacity: 0,
        scale: calm ? 1 : 0.96,
        duration: calm ? 0.3 : 0.45,
        ease: calm ? 'power1.in' : 'power2.in',
        onComplete: () => { retire(page); finishClose(); },
      });
      return;
    }

    // A fresh copy lands over the tile's own media, which stays hidden under
    // it until the copy is gone, so the tile never shows twice
    const tileMedia = page.fresh ? target.querySelector('.video-placeholder') : null;
    if (tileMedia) tileMedia.style.visibility = 'hidden';
    // ...but a vertical tile's side frames stay, so the copy lands in its middle
    const landingStrip = tileMedia ? parkStrip(tileMedia, target) : null;

    // Flip.fit rather than reparent-then-Flip.from: reparenting first would
    // let the small target's overflow crop the media mid-flight.
    Flip.fit(page.media, target, {
      duration: 0.8,
      ease: 'power3.inOut',
      scale: true,
      absolute: true,
      zIndex: 1001,
      onComplete: () => {
        retire(page);
        if (tileMedia) tileMedia.style.visibility = '';
        unparkStrip(landingStrip, tileMedia);
        finishClose();
      }
    });
  }

  // Nav's close button and the view-all overlays call this to close the
  // detail view before their own overlay (part of the shared contract).
  window.closeDetailOverlay = closeDetail;
  if (detailOverlayBg) detailOverlayBg.addEventListener('click', closeDetail);
  detailOverlay.querySelector('.detail-close')?.addEventListener('click', closeDetail);
  nav.prev.addEventListener('click', () => go(-1));
  nav.next.addEventListener('click', () => go(1));

  // A swipe pages like the arrows. Not from the bottom of the video, where
  // the browser's own controls sit: a sideways drag there scrubs the film.
  onSwipe(detailOverlay, (dir) => go(dir), {
    ignore: (e) => {
      const video = e.target.closest?.('video');
      if (!video) return false;
      const r = video.getBoundingClientRect();
      return e.touches[0].clientY > r.bottom - r.height * 0.3;
    },
  });

  // A swipe down closes it, but only from the top of the details: partway
  // through them the same gesture scrolls back up. Once landed, like paging.
  onSwipeDown(detailOverlay, () => { if (hasLanded) closeDetail(); }, {
    ignore: () => detailOverlay.scrollTop > 0,
  });

  // Escape closes only the top layer: whoever handles it marks it handled
  // (preventDefault), and Works View All skips a handled one, whichever
  // listener runs first. Held-key repeats never reach a second layer.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented) return;
    if (!detailOverlay.classList.contains('is-active')) return;
    e.preventDefault();
    closeDetail();
  });

  // ←/→ page while open. The carousel behind slides on the same keys; this
  // listener is registered first (main.js inits the overlay before the
  // sections), so stopping it here keeps the carousel still. Inside the
  // video's own controls the arrows keep seeking (their default action).
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!detailOverlay.classList.contains('is-active')) return;
    e.stopImmediatePropagation();
    if (e.target instanceof HTMLMediaElement) return;
    go(e.key === 'ArrowRight' ? 1 : -1);
  });
}
