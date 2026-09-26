import gsap from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

// Full-screen viewer shared by videos and stills. Any section opens it by
// dispatching `open-video-detail` with { item } — it never imports this file.
// The media element is physically moved into the overlay and Flip-animated
// from its old box, then Flip.fit back on close.
export function initDetailOverlay() {
  const detailOverlay = document.querySelector('.project-detail-overlay');
  const detailVideoContainer = document.querySelector('.detail-video-container');
  const detailOverlayBg = document.querySelector('.detail-overlay-bg');
  const detailTitle = document.querySelector('.detail-title');
  const detailDuration = document.querySelector('.detail-duration-val');
  const detailSoftware = document.querySelector('.detail-software-val');

  if (!detailOverlay || !detailVideoContainer) return;

  let activeGridItem = null;
  let activePlaceholder = null;

  function openDetailFromElement(item) {
    if (activeGridItem) return;

    activeGridItem = item;
    activePlaceholder = item.querySelector('.video-placeholder') || item.querySelector('video') || item.querySelector('img');
    if (!activePlaceholder) return;

    detailTitle.textContent = item.getAttribute('data-title') || (activePlaceholder.textContent || 'STILL');
    detailDuration.textContent = item.getAttribute('data-duration') === 'N/A'
      ? 'N/A'
      : ((item.getAttribute('data-duration') || '0') + 's');
    detailSoftware.textContent = (item.getAttribute('data-categories') || '').replace(/,/g, ', ');

    if (activePlaceholder.tagName === 'IMG') {
      detailVideoContainer.style.aspectRatio = '3 / 4';
      detailVideoContainer.style.flex = '0 0 45%';
    } else {
      detailVideoContainer.style.aspectRatio = '16 / 9';
      detailVideoContainer.style.flex = '0 0 65%';
    }

    const state = Flip.getState(activePlaceholder);
    detailVideoContainer.appendChild(activePlaceholder);
    detailOverlay.classList.add('is-active');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: true } }));

    Flip.from(state, {
      duration: 0.9,
      ease: 'power4.inOut',
      absolute: true,
      scale: true,
      zIndex: 1001,
      onComplete: () => {
        if (activePlaceholder.tagName === 'VIDEO') {
          activePlaceholder.controls = true;
        }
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

    if (activePlaceholder.tagName === 'VIDEO') {
      activePlaceholder.controls = false;
      activePlaceholder.pause();
    }

    // Freeze the container at its current size so the flight back isn't
    // measured against a box that collapses once the media leaves it.
    const rect = detailVideoContainer.getBoundingClientRect();
    detailVideoContainer.style.width = rect.width + 'px';
    detailVideoContainer.style.height = rect.height + 'px';

    detailOverlay.classList.remove('is-active');
    window.dispatchEvent(new CustomEvent('detailStateChange', { detail: { isOpen: false } }));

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

        detailVideoContainer.style.width = '';
        detailVideoContainer.style.height = '';
        detailVideoContainer.style.aspectRatio = '';
        detailVideoContainer.style.flex = '';

        activeGridItem = null;
        activePlaceholder = null;
      }
    });
  }

  // Nav's close button and the view-all overlays call this to close the
  // detail view before their own overlay (part of the shared contract).
  window.closeDetailOverlay = closeDetail;
  if (detailOverlayBg) detailOverlayBg.addEventListener('click', closeDetail);
}
