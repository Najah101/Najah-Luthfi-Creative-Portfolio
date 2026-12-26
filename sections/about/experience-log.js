import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { experience } from '../../shared/content/about.js';
import { projects, projectDetailData } from '../../shared/content/projects.js';
import { stills, stillUrl } from '../../shared/content/stills.js';
import { createProjectMedia, observeProjectVideos, releaseProjectVideos, bindHoverPreview } from '../../shared/media/video-playback.js';
import { initEdlPeek } from './edl-peek.js';
import { escapeHTML } from './escape-html.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

// A colour token (a 6-digit hex on :root) as rgba(), for GSAP tweens: GSAP can't
// read var() or color-mix(), so the value comes from the token, never a copy of it
function tokenRGBA(name, alpha = 1) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// The experience part: an edit decision list built from `experience`. Returns
// snapClose(), which the stepper calls when it leaves the EDL's stop.
export function initExperienceLog(section, { reduceMotion }) {
  const edlList = section.querySelector('.edl-list');

  // --------------------------------------------------------------------------
  // Populate EDL (Experience) & Split-Wipe Expand Panel (Revision 4)
  // --------------------------------------------------------------------------
  const listContainer = section.querySelector('.edl-list-container');
  const expandPanel = section.querySelector('#edl-expand-panel');
  const topLine = section.querySelector('.edl-split-line.line-top');
  const bottomLine = section.querySelector('.edl-split-line.line-bottom');
  const countEl = section.querySelector('.edl-entry-count');
  // The split lines at rest (the .edl-split-line hairline) and as the row's red trim
  const SPLIT_REST = tokenRGBA('--color-alabaster-grey', 0.24);
  const SPLIT_TRIM = tokenRGBA('--color-brown-red');

  if (countEl) {
    countEl.textContent = `ENTRIES: ${String(experience.length).padStart(2, '0')}`;
  }
  // The table's height is rows × row height, shrinking to fit the part (about.css)
  listContainer?.style.setProperty('--edl-rows', experience.length);

  const projectsById = new Map(projects.map(project => [project.id, project]));
  const stillsById = new Map(stills.map(still => [still.id, still]));
  // A work id names a project or a still; a project id is looked up first
  const resolveWork = (id) => {
    if (projectsById.has(id)) return { project: projectsById.get(id) };
    if (stillsById.has(id)) return { still: stillsById.get(id) };
    return null;
  };
  let isPanelOpen = false;
  let isAnimating = false;
  let activeRowIndex = -1;
  let activeToggleBtn = null;
  let openTl = null;
  let closeTl = null;
  let activeSplit = null;

  function snapClose() {
    if (!isPanelOpen) return;
    // Hiding the panel would drop focus to <body>; it goes back to the row instead
    const hadFocus = expandPanel?.contains(document.activeElement);
    isPanelOpen = false;
    isAnimating = false;
    if (openTl) openTl.kill();
    if (closeTl) closeTl.kill();
    if (activeSplit) {
      activeSplit.revert();
      activeSplit = null;
    }
    if (expandPanel) {
      releaseProjectVideos(expandPanel);
      expandPanel.style.visibility = 'hidden';
      expandPanel.setAttribute('aria-hidden', 'true');
      expandPanel.style.clipPath = 'none';
    }
    if (edlList) edlList.inert = false;
    if (topLine) gsap.set(topLine, { opacity: 0, y: 0, height: 1, backgroundColor: SPLIT_REST });
    if (bottomLine) gsap.set(bottomLine, { opacity: 0, y: 0, height: 1, backgroundColor: SPLIT_REST });

    if (activeToggleBtn) {
      activeToggleBtn.setAttribute('aria-expanded', 'false');
      // preventScroll: this runs as the stepper leaves the EDL, which must not be pulled back
      if (hadFocus) activeToggleBtn.focus({ preventScroll: true });
      activeToggleBtn = null;
    }
    activeRowIndex = -1;

    // Reset cursor state per LEARNED
    const cursor = document.getElementById('custom-cursor');
    if (cursor) {
      cursor.hoverTarget = null;
      cursor.classList.remove('is-hovering-btn');
    }
  }

  // Where both closes end, the wipe and the rewound opening
  function finishClose() {
    isPanelOpen = false;
    isAnimating = false;
    releaseProjectVideos(expandPanel);
    expandPanel.style.visibility = 'hidden';
    expandPanel.setAttribute('aria-hidden', 'true');
    expandPanel.style.clipPath = 'none';
    gsap.set([topLine, bottomLine], { opacity: 0, height: 1, backgroundColor: SPLIT_REST });
    // Before the focus moves back: an inert toggle can't take it
    if (edlList) edlList.inert = false;

    if (activeToggleBtn) {
      activeToggleBtn.setAttribute('aria-expanded', 'false');
      activeToggleBtn.focus();
      activeToggleBtn = null;
    }
    activeRowIndex = -1;
    if (activeSplit) {
      activeSplit.revert();
      activeSplit = null;
    }

    const cursor = document.getElementById('custom-cursor');
    if (cursor) {
      cursor.hoverTarget = null;
      cursor.classList.remove('is-hovering-btn');
    }
  }

  // A close while the row is still opening plays the opening backwards from
  // where it is: the wipe below assumes a fully open panel and would jump.
  // Faster than it opened (the full opening is ~1.8 s with the works' wipe),
  // so an early press folds away in well under a second.
  const REWIND_SPEED = 1.6;

  function closeExpand() {
    if (!isPanelOpen) return;
    if (isAnimating) {
      if (openTl && !openTl.reversed() && openTl.progress() < 1) {
        openTl.eventCallback('onReverseComplete', finishClose);
        openTl.timeScale(REWIND_SPEED).reverse();
      }
      return;
    }
    isAnimating = true;
    if (openTl) openTl.kill();

    const row = edlList ? edlList.children[activeRowIndex] : null;
    if (!row || !listContainer || !expandPanel) {
      snapClose();
      return;
    }

    const cRect = listContainer.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    const rowTop = Math.round(rRect.top - cRect.top);
    const rowHeight = Math.round(rRect.height);
    const rowBottom = rowTop + rowHeight;
    const H = Math.round(cRect.height);

    const expandHeader = expandPanel.querySelector('.edl-expand-header');
    const closeInner = expandPanel.querySelector('.edl-close-inner');
    const lines = activeSplit ? activeSplit.lines : [];
    const workParts = expandPanel.querySelectorAll('.edl-works-label, .edl-work > *');

    const clipState = {
      top: 0,
      bottom: 0
    };
    const applyClip = () => {
      expandPanel.style.clipPath = `inset(${clipState.top.toFixed(2)}px 0px ${clipState.bottom.toFixed(2)}px 0px)`;
    };

    if (closeTl) closeTl.kill();
    closeTl = gsap.timeline({ onComplete: finishClose });

    // 1. Description and ESC CLOSE drop down out of masks (~0.32s)
    if (lines.length) {
      closeTl.to(lines, {
        yPercent: 120,
        duration: 0.32,
        ease: 'power3.in',
        stagger: 0.03
      }, 0);
    }
    if (closeInner) {
      closeTl.to(closeInner, {
        yPercent: 120,
        duration: 0.32,
        ease: 'power3.in'
      }, 0);
    }
    // The work pulls back up to its top edge, last tile first, as the text drops
    if (workParts.length) {
      closeTl.to(workParts, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.3,
        ease: 'power3.in',
        stagger: { each: 0.04, from: 'end' }
      }, 0);
    }

    // 2. Lines travel back with heavy overlap starting at 0.1s (while description is still dropping)
    const travelStart = 0.1;
    const travelDur = 0.72;

    if (rowTop > 0) {
      closeTl.to(topLine, { y: rowTop, duration: travelDur, ease: 'power3.inOut' }, travelStart);
      if (expandHeader) closeTl.to(expandHeader, { y: rowTop, duration: travelDur, ease: 'power3.inOut' }, travelStart);
      closeTl.to(clipState, { top: rowTop, duration: travelDur, ease: 'power3.inOut', onUpdate: applyClip }, travelStart);
    }

    if (rowBottom < H) {
      closeTl.to(bottomLine, { y: rowBottom - 1, duration: travelDur, ease: 'power3.inOut' }, travelStart);
      closeTl.to(clipState, { bottom: H - rowBottom, duration: travelDur, ease: 'power3.inOut', onUpdate: applyClip }, travelStart);
    }
    // Reduced motion: a cut, not a wipe. Jumping to the end still runs onComplete
    // (focus back to the row, inert lifted), so both paths end in the same state.
    if (reduceMotion) closeTl.progress(1);
  }

  function openExpand(item, index, row) {
    if (isPanelOpen || isAnimating || !listContainer || !expandPanel) return;
    isAnimating = true;
    isPanelOpen = true;
    edlPeek?.hide();
    activeRowIndex = index;
    activeToggleBtn = row.querySelector('.edl-row-toggle');
    if (activeToggleBtn) activeToggleBtn.setAttribute('aria-expanded', 'true');

    const cRect = listContainer.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    const rowTop = Math.round(rRect.top - cRect.top);
    const rowHeight = Math.round(rRect.height);
    const rowBottom = rowTop + rowHeight;
    const H = Math.round(cRect.height);

    const timeStr = `${item.start} → ${item.end ? item.end : 'NOW'}`;
    const works = item.works.map(resolveWork).filter(Boolean).slice(0, 2);
    const org = escapeHTML(item.org);

    releaseProjectVideos(expandPanel);
    // The header's cells are the close button; the link beside them stays its own
    // control, so neither is nested inside the other
    expandPanel.innerHTML = `
      <div class="edl-expand-inner">
        <div class="edl-expand-header">
          <span class="edl-marker edl-marker-in" aria-hidden="true">[</span>
          <div class="edl-expand-header-cells" role="button" tabindex="0" aria-label="Close ${org} details" data-cursor="CLOSE">
            <span class="col-org">${org}</span>
            <span class="col-time">${timeStr}</span>
            <span class="col-role">${escapeHTML(item.role)}</span>
          </div>
          ${item.link ? `
            <a class="edl-expand-link"
               href="${escapeHTML(item.link)}"
               target="_blank"
               rel="noopener noreferrer"
               data-cursor="OPEN"
               aria-label="${org} link">
              <span>↗</span>
            </a>
          ` : `
            <span class="edl-row-empty" aria-hidden="true"></span>
          `}
          <span class="edl-marker edl-marker-out" aria-hidden="true">]</span>
        </div>
        <div class="edl-expand-body">
          <div class="edl-expand-desc-wrap">
            <p class="edl-expand-desc">${escapeHTML(item.description)}</p>
          </div>
          ${works.length ? `
            <div class="edl-works">
              <span class="edl-works-label"><span>Work from here</span><span>${String(works.length).padStart(2, '0')}</span></span>
              <div class="edl-works-strip" style="--works-count: ${works.length}"></div>
            </div>
          ` : ''}
          <button class="edl-expand-close" data-cursor="CLOSE" type="button" aria-label="Close experience details">
            <span class="edl-close-mask">
              <span class="edl-close-inner">
                <span class="edl-close-esc"><span class="edl-close-bracket">[</span> ESC <span class="edl-close-bracket">]</span> </span>CLOSE
              </span>
            </span>
          </button>
        </div>
      </div>
    `;

    const expandHeader = expandPanel.querySelector('.edl-expand-header');
    const headerCells = expandPanel.querySelector('.edl-expand-header-cells');
    const expandLink = expandPanel.querySelector('.edl-expand-link');
    const expandBody = expandPanel.querySelector('.edl-expand-body');
    const closeBtn = expandPanel.querySelector('.edl-expand-close');
    const descEl = expandPanel.querySelector('.edl-expand-desc');

    if (expandHeader) expandHeader.style.height = `${rowHeight}px`;
    if (expandBody) expandBody.style.top = `${rowHeight}px`;

    headerCells.addEventListener('click', () => closeExpand());
    headerCells.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeExpand();
      }
    });

    if (expandLink) {
      expandLink.addEventListener('click', (e) => e.stopPropagation());
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeExpand());
    }

    const strip = expandPanel.querySelector('.edl-works-strip');
    if (strip) fillWorks(strip, works);

    expandPanel.setAttribute('aria-label', `${item.org} experience details`);
    expandPanel.setAttribute('aria-hidden', 'false');
    expandPanel.style.visibility = 'visible';
    // The panel covers the rows, so they leave the tab order until it closes
    if (edlList) edlList.inert = true;

    // Top line starts at rowTop as 1px hairline
    gsap.set(topLine, { y: rowTop, opacity: 1, height: 1, backgroundColor: SPLIT_REST });

    // Bottom line takes over from row's red trim line at (rowBottom - 1.5px) with 1.5px height in the red trim colour
    // It sits at z-index: 10 directly over the row's bottom hairline and red trim line with zero visual jump
    gsap.set(bottomLine, {
      y: rowBottom - 1.5,
      opacity: 1,
      height: 1.5,
      backgroundColor: SPLIT_TRIM
    });
    if (expandHeader) gsap.set(expandHeader, { y: rowTop });

    // Seamless handover: clear row's red trim line now that bottomLine covers it
    const rowDrawLine = row.querySelector('.edl-draw-line');
    if (rowDrawLine) gsap.set(rowDrawLine, { scaleX: 0 });

    const clipState = {
      top: rowTop,
      bottom: H - rowBottom
    };
    const applyClip = () => {
      expandPanel.style.clipPath = `inset(${clipState.top.toFixed(2)}px 0px ${clipState.bottom.toFixed(2)}px 0px)`;
    };
    applyClip();

    if (openTl) openTl.kill();
    openTl = gsap.timeline({
      onComplete: () => {
        isAnimating = false;
        if (closeBtn) closeBtn.focus();
      }
    });

    const hasTopTravel = rowTop > 0;
    const topDur = hasTopTravel ? 1.05 : 0;
    const hasBottomTravel = rowBottom < H;
    const bottomDur = hasBottomTravel ? 0.98 : 0;
    const bottomDelay = hasTopTravel && hasBottomTravel ? 0.05 : 0;
    const wipeDur = Math.max(topDur, bottomDelay + bottomDur);

    if (hasTopTravel) {
      openTl.to(topLine, { y: 0, duration: topDur, ease: 'power3.inOut' }, 0);
      if (expandHeader) openTl.to(expandHeader, { y: 0, duration: topDur, ease: 'power3.inOut' }, 0);
      openTl.to(clipState, { top: 0, duration: topDur, ease: 'power3.inOut', onUpdate: applyClip }, 0);
    } else {
      gsap.set(topLine, { y: 0 });
      if (expandHeader) gsap.set(expandHeader, { y: 0 });
      clipState.top = 0;
      applyClip();
    }

    if (hasBottomTravel) {
      // Bottom line moves down to H - 1
      openTl.to(bottomLine, { y: H - 1, duration: bottomDur, ease: 'power3.inOut' }, bottomDelay);
      // While moving, thickness morphs from 1.5px back to 1px
      openTl.to(bottomLine, { height: 1, duration: bottomDur, ease: 'power2.inOut' }, bottomDelay);
      // While moving, color stays rich red early and smoothly shifts to grey as it approaches the bottom
      openTl.to(bottomLine, {
        backgroundColor: SPLIT_REST,
        duration: bottomDur,
        ease: 'power2.in'
      }, bottomDelay);
      openTl.to(clipState, { bottom: 0, duration: bottomDur, ease: 'power3.inOut', onUpdate: applyClip }, bottomDelay);
    } else {
      gsap.set(bottomLine, { y: H - 1 });
      openTl.to(bottomLine, {
        backgroundColor: SPLIT_REST,
        height: 1,
        duration: 0.6,
        ease: 'power2.out'
      }, 0);
      clipState.bottom = 0;
      applyClip();
    }

    // Description starts rising after the row has moved up (if applicable)
    // For row 0 (no top travel), it can start early.
    const descStartTime = hasTopTravel ? topDur * 0.8 : (wipeDur > 0 ? wipeDur * 0.26 : 0);

    if (descEl) {
      if (activeSplit) activeSplit.revert();
      activeSplit = SplitText.create(descEl, {
        type: 'lines',
        mask: 'lines'
      });
      activeSplit.lines.forEach(l => {
        l.style.paddingBottom = '0.25em';
        l.style.marginBottom = '-0.25em';
      });
      gsap.set(activeSplit.lines, { yPercent: 120 });
      openTl.to(activeSplit.lines, {
        yPercent: 0,
        duration: 0.54,
        ease: 'power4.out',
        stagger: 0.05
      }, descStartTime);
    }

    // ESC CLOSE rises out of its mask with the exact same animation as the rest of the text
    const closeInner = expandPanel.querySelector('.edl-close-inner');
    if (closeInner) {
      const lineCount = activeSplit ? activeSplit.lines.length : 1;
      const closeStartTime = descStartTime + lineCount * 0.05;
      gsap.set(closeInner, { yPercent: 120 });
      openTl.to(closeInner, {
        yPercent: 0,
        duration: 0.54,
        ease: 'power4.out'
      }, closeStartTime);
    }

    // The work wipes down into view from the top, like a blind being lowered,
    // overlapping the description's last lines; the close reverses it, pulling
    // back up. Longer and softer than the text so the images arrive after the
    // words have settled.
    // Clipped part by part, not per tile: a clip on the tile would cut off the
    // caption hanging below it. Cleared on landing so the video carries no clip
    // into the detail view.
    const workParts = expandPanel.querySelectorAll('.edl-works-label, .edl-work > *');
    if (workParts.length) {
      gsap.set(workParts, { clipPath: 'inset(0% 0% 100% 0%)' });
      openTl.to(workParts, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.8,
        ease: 'expo.out',
        stagger: 0.05,
        clearProps: 'clipPath'
      }, descStartTime + 0.12);
    }
    // Reduced motion: the panel cuts in (onComplete still moves focus to Close)
    if (reduceMotion) openTl.progress(1);
  }

  // Tiles for the job's work, videos and stills (GEMINI.md Experience.works). A video
  // tile carries the detail view's data-* (open-video-detail); a still tile is the
  // photo the stills viewer flies out of (open-still-detail). Paging in either walks
  // this job's work of that kind only.
  function fillWorks(strip, works) {
    const projectIds = works.filter(work => work.project).map(work => work.project.id);
    const stillIds = works.filter(work => work.still).map(work => work.still.id);
    works.forEach(({ project, still }) => {
      const tile = document.createElement('div');
      tile.className = 'edl-work';
      tile.dataset.cursor = 'VIEW';
      tile.setAttribute('role', 'button');
      tile.setAttribute('tabindex', '0');
      let open;
      if (project) {
        Object.assign(tile.dataset, projectDetailData(project));
        tile.setAttribute('aria-label', `Open ${project.title}`);
        tile.innerHTML = `
          <span class="edl-work-caption">
            <span class="edl-work-title">${escapeHTML(project.title)}</span>
            ${project.year ? `<span class="edl-work-year">${project.year}</span>` : ''}
          </span>
        `;
        tile.prepend(createProjectMedia(project));
        open = () => window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item: tile, ids: projectIds } }));
      } else {
        // Stills carry no words (Najah); the empty caption is kept only for the
        // red trim line it draws on hover, like the video tiles
        tile.classList.add('is-still');
        tile.dataset.stillId = still.id;
        tile.setAttribute('aria-label', still.slides > 1 ? `Open photo post, ${still.slides} photos` : 'Open photo');
        tile.innerHTML = `
          <img class="edl-work-still" src="${stillUrl(still, 'md')}" alt="${escapeHTML(still.alt)}" decoding="async">
          <span class="edl-work-caption" aria-hidden="true"></span>
        `;
        open = () => window.dispatchEvent(new CustomEvent('open-still-detail', { detail: { item: tile, ids: stillIds } }));
      }
      tile.addEventListener('click', open);
      tile.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
      strip.appendChild(tile);
    });
    observeProjectVideos(strip, { prime: 'hover' });
    bindHoverPreview(strip, '.edl-work:not(.is-still)');
  }

  window.addEventListener('keydown', (e) => {
    // A handled Escape belongs to a layer above (the detail view opened from a tile)
    if (e.key === 'Escape' && isPanelOpen && !e.defaultPrevented) {
      e.preventDefault();
      closeExpand();
    }
  });

  if (edlList) {
    edlList.innerHTML = '';
    experience.forEach((item, index) => {
      const row = document.createElement('li');
      row.className = 'edl-row';
      row.dataset.id = item.id;

      const timeStr = `${item.start} → ${item.end ? item.end : 'NOW'}`;
      const hasDescription = Boolean(item.description);
      const org = escapeHTML(item.org);

      const cellsHtml = `
        <span class="edl-cell-mask col-org">
          <span class="edl-cell-inner">${org}</span>
        </span>
        <span class="edl-cell-mask col-time">
          <span class="edl-cell-inner">${timeStr}</span>
        </span>
        <span class="edl-cell-mask col-role">
          <span class="edl-cell-inner">${escapeHTML(item.role)}</span>
        </span>
      `;

      let actionHtml = '';
      if (item.link) {
        actionHtml = `
          <a class="edl-row-link"
             href="${escapeHTML(item.link)}"
             target="_blank"
             rel="noopener noreferrer"
             data-cursor="OPEN"
             aria-label="${org} link">
            <span class="edl-cell-mask col-link">
              <span class="edl-cell-inner">↗</span>
            </span>
          </a>
        `;
      } else {
        actionHtml = `<span class="edl-row-empty" aria-hidden="true"></span>`;
      }

      row.innerHTML = `
        <span class="edl-marker edl-marker-in" aria-hidden="true">[</span>
        ${hasDescription ? `
          <button class="edl-row-toggle" 
                  aria-expanded="false" 
                  aria-controls="edl-expand-panel" 
                  data-cursor="EXPAND" 
                  type="button">
            ${cellsHtml}
          </button>
        ` : `
          <div class="edl-row-static">
            ${cellsHtml}
          </div>
        `}
        ${actionHtml}
        <span class="edl-marker edl-marker-out" aria-hidden="true">]</span>
        <div class="edl-draw-line" aria-hidden="true"></div>
        <div class="edl-hairline edl-row-hairline" aria-hidden="true"></div>
      `;

      // Red draw line hover animation (AE trim path: enter from left, exit to right)
      const drawLine = row.querySelector('.edl-draw-line');
      row.addEventListener('mouseenter', () => {
        if (isPanelOpen) return;
        gsap.killTweensOf(drawLine);
        gsap.set(drawLine, { transformOrigin: 'left center' });
        gsap.to(drawLine, { scaleX: 1, duration: 0.58, ease: 'power3.out', overwrite: 'auto' });
      });

      row.addEventListener('mouseleave', () => {
        if (isPanelOpen) return;
        gsap.killTweensOf(drawLine);
        gsap.set(drawLine, { transformOrigin: 'right center' });
        gsap.to(drawLine, { scaleX: 0, duration: 0.38, ease: 'power3.out', overwrite: 'auto' });
      });

      if (hasDescription) {
        const toggleBtn = row.querySelector('.edl-row-toggle');
        if (toggleBtn) {
          toggleBtn.addEventListener('click', () => {
            openExpand(item, index, row);
          });
        }
      }

      edlList.appendChild(row);
    });
  }
  const edlPeek = initEdlPeek(section.querySelector('.edl-table-wrap'), edlList, () => isPanelOpen);

  // --------------------------------------------------------------------------
  // EDL Hairline Dividers & Masked Cell Rise (Revision 4)
  // --------------------------------------------------------------------------
  const edlRows = edlList ? edlList.querySelectorAll('.edl-row') : [];
  const edlHairlines = section.querySelectorAll('.edl-hairline');
  if (edlList && edlHairlines.length > 0) {
    ScrollTrigger.create({
      trigger: edlList,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        if (reduceMotion) {
          gsap.set(edlHairlines, { scaleX: 1 });
          edlRows.forEach(row => gsap.set(row.querySelectorAll('.edl-cell-inner'), { y: 0, yPercent: 0 }));
          return;
        }
        // Grey hairline dividers draw in smoothly with a generous curve
        gsap.to(edlHairlines, {
          scaleX: 1,
          duration: 1.05,
          ease: 'power3.out',
          stagger: 0.08,
          overwrite: 'auto'
        });

        // Each row's cells rise out of their masks heavily overlapping with the hairlines and each other
        edlRows.forEach((row, rowIndex) => {
          const cells = row.querySelectorAll('.edl-cell-inner');
          gsap.to(cells, {
            y: 0,
            yPercent: 0,
            duration: 0.95,
            ease: 'power4.out',
            stagger: 0.04,
            delay: 0.12 + rowIndex * 0.07,
            overwrite: 'auto'
          });
        });
      }
    });
  }

  return { snapClose };
}
