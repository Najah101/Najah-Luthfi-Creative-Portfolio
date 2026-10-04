import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { loadFullCut, playFullCut, returnToPreview } from '../media/video-playback.js';
import { resetCursorHover } from '../cursor/cursor.js';

gsap.registerPlugin(Flip);

// Full-screen viewer for videos (stills have their own, sections/stills/still-viewer.js).
// A section opens it by dispatching `open-video-detail` with { item }; it never imports this file.
// The media element is physically moved into the overlay and Flip-animated
// from its old box, then Flip.fit back on close.
export function initDetailOverlay() {
  const detailOverlay = document.querySelector('.project-detail-overlay');
  const detailVideoContainer = document.querySelector('.detail-video-container');
  const detailOverlayBg = document.querySelector('.detail-overlay-bg');
  const detailTitle = document.querySelector('.detail-title');
  const detailDuration = document.querySelector('.detail-duration-val');
  const detailYear = document.querySelector('.detail-year-val');
  const detailRole = document.querySelector('.detail-role-val');
  const detailSoftware = document.querySelector('.detail-software-val');
  const detailInstagram = document.querySelector('.detail-instagram-val');
  const detailDescription = document.querySelector('.detail-description');

  if (!detailOverlay || !detailVideoContainer) return;

  let activeGridItem = null;
  let activePlaceholder = null;
  let activeVideo = null; // the full-cut <video> inside the project tile
  let isPortrait = false; // 9:16 project: shown whole (pillarboxed) in the 16:9 frame

  // Optional fields: an empty value hides its row.
  function fillOptional(el, value) {
    el.textContent = value || '';
    (el.closest('.detail-meta-item') || el).hidden = !value;
  }

  // 65 → "1m 5s", 120 → "2m", 45 → "45s". Seconds alone stop reading as a length past a minute.
  function formatDuration(value) {
    if (value === 'N/A') return 'N/A';
    const total = Math.round(Number(value)) || 0;
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    if (!minutes) return `${seconds}s`;
    return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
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

  function openDetailFromElement(item) {
    if (activeGridItem) return;

    activeGridItem = item;
    activePlaceholder = item.querySelector('.video-placeholder') || item.querySelector('video');
    if (!activePlaceholder) return;

    detailTitle.textContent = item.getAttribute('data-title') || '';
    detailDuration.textContent = formatDuration(item.getAttribute('data-duration'));
    fillOptional(detailYear, item.dataset.year);
    fillOptional(detailRole, item.dataset.role);
    fillOptional(detailSoftware, item.dataset.tools);
    fillOptional(detailDescription, item.dataset.description);
    fillInstagram(item.dataset.instagramUrl, item.dataset.instagramViews);

    activeVideo = activePlaceholder.querySelector?.('video[data-full-src]') || null;
    if (activeVideo) loadFullCut(activeVideo);

    // Portrait video shares the 16:9 frame; CSS (.is-portrait) fits it whole
    // inside, pillarboxed, rather than zooming it to fill.
    isPortrait = item.dataset.aspect === '9:16';
    detailOverlay.classList.toggle('is-portrait', isPortrait);
    detailVideoContainer.style.aspectRatio = '16 / 9';
    detailVideoContainer.style.flex = '0 0 65%';

    const state = Flip.getState(activePlaceholder);
    detailVideoContainer.appendChild(activePlaceholder);
    detailOverlay.classList.add('is-active');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true, id: 'video' } }));

    Flip.from(state, {
      duration: 0.9,
      ease: 'power4.inOut',
      absolute: true,
      scale: true,
      zIndex: 1001,
      onComplete: () => {
        if (activeVideo) playFullCut(activeVideo);
      }
    });
  }

  window.addEventListener('open-video-detail', (e) => {
    if (e.detail && e.detail.item) {
      openDetailFromElement(e.detail.item);
    }
  });

  function closeDetail() {
    if (!activeGridItem || !activePlaceholder) return;

    if (activeVideo) {
      activeVideo.controls = false;
      activeVideo.pause();
    }

    // Freeze the container at its current size so the flight back isn't
    // measured against a box that collapses once the media leaves it.
    const rect = detailVideoContainer.getBoundingClientRect();
    detailVideoContainer.style.width = rect.width + 'px';
    detailVideoContainer.style.height = rect.height + 'px';

    detailOverlay.classList.remove('is-active');
    // The X fades out under a still pointer (LEARNED: clear cursor on close)
    resetCursorHover();
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false, id: 'video' } }));

    // Flip.fit rather than reparent-then-Flip.from: reparenting first would
    // let the small target's overflow crop the media mid-flight.
    Flip.fit(activePlaceholder, activeGridItem, {
      duration: 0.8,
      ease: 'power3.inOut',
      scale: true,
      absolute: true,
      zIndex: 1001,
      onComplete: () => {
        activeGridItem.appendChild(activePlaceholder);
        gsap.set(activePlaceholder, { clearProps: 'all' });
        // Back in its tile, so the observer measures where it actually landed.
        if (activeVideo) returnToPreview(activeVideo);

        detailVideoContainer.style.width = '';
        detailVideoContainer.style.height = '';
        detailVideoContainer.style.aspectRatio = '';
        detailVideoContainer.style.flex = '';
        detailOverlay.classList.remove('is-portrait');

        activeGridItem = null;
        activePlaceholder = null;
        activeVideo = null;
      }
    });
  }

  // Nav's close button and the view-all overlays call this to close the
  // detail view before their own overlay (part of the shared contract).
  window.closeDetailOverlay = closeDetail;
  if (detailOverlayBg) detailOverlayBg.addEventListener('click', closeDetail);
  detailOverlay.querySelector('.detail-close')?.addEventListener('click', closeDetail);

  // Escape closes only the top layer: whoever handles it marks it handled
  // (preventDefault), and Works View All skips a handled one, whichever
  // listener runs first. Held-key repeats never reach a second layer.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented) return;
    if (!detailOverlay.classList.contains('is-active')) return;
    e.preventDefault();
    closeDetail();
  });
}
