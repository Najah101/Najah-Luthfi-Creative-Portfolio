import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { experience, skills, skillAreas } from '../../shared/content/about.js';
import { contactLinks } from '../../shared/content/contact-links.js';
import { projects, projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia, observeProjectVideos, releaseProjectVideos, bindHoverPreview } from '../../shared/media/video-playback.js';
import { renderLinkTiles } from '../../shared/components/link-tile.js';
import { createSkillsGraph } from './skills-graph.js';
import { createDust } from './about-dust.js';
import { grainTileURL } from '../../shared/effects/grain-tile.js';
import { createLiquidLogo } from './liquid-logo.js';
import { escapeHTML } from './escape-html.js';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);

export function initAbout(lenis) {
  const section = document.getElementById('about');
  if (!section) return;

  const aboutSlate = section.querySelector('#about-slate');
  const edlList = section.querySelector('.edl-list');
  const skillsStage = section.querySelector('.skills-graph-stage');
  const reduceMotion = prefersReducedMotion();

  // The liquid logo is added before section 3 clones the slate for the wipe, so this
  // copy keeps the one pair of videos and the clone's are dropped (liquid-logo.js).
  // In flow, it plays while seen; landing here without the wipe (a reload further
  // down) runs the intro as soon as it's seen.
  const liquidLogo = createLiquidLogo({ reduceMotion });
  const logoFrame = aboutSlate?.querySelector('.about-logo-frame');
  if (logoFrame) {
    liquidLogo.add(logoFrame);
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        liquidLogo.show(logoFrame);
        liquidLogo.reveal();
      } else {
        liquidLogo.hide(logoFrame);
      }
    }).observe(logoFrame);
  }

  // --------------------------------------------------------------------------
  // 1. Populate EDL (Experience) & Split-Wipe Expand Panel (Revision 4)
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

  function closeExpand() {
    if (!isPanelOpen || isAnimating) return;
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
    closeTl = gsap.timeline({
      onComplete: () => {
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
    });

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
    const works = item.works.map(id => projectsById.get(id)).filter(Boolean).slice(0, 2);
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
                <span class="edl-close-bracket">[</span> ESC <span class="edl-close-bracket">]</span> CLOSE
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

  // Tiles for the job's work. Each one carries the detail view's data-* (GEMINI.md
  // open-video-detail), and paging there walks this job's work only.
  function fillWorks(strip, works) {
    const ids = works.map(project => project.id);
    works.forEach((project) => {
      const tile = document.createElement('div');
      tile.className = 'edl-work';
      Object.assign(tile.dataset, projectDetailData(project));
      tile.dataset.cursor = 'VIEW';
      tile.setAttribute('role', 'button');
      tile.setAttribute('tabindex', '0');
      tile.setAttribute('aria-label', `Open ${project.title}`);
      tile.innerHTML = `
        <span class="edl-work-caption">
          <span class="edl-work-title">${escapeHTML(project.title)}</span>
          ${project.year ? `<span class="edl-work-year">${project.year}</span>` : ''}
        </span>
      `;
      tile.prepend(createProjectMedia(project));
      const open = () => window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item: tile, ids } }));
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
    bindHoverPreview(strip, '.edl-work');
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
  // 2. Skills Knowledge Graph (Revision 7): built here, grown in by section 7
  // --------------------------------------------------------------------------
  const skillsGraph = skillsStage
    ? createSkillsGraph(skillsStage, { skills, areas: skillAreas, reduceMotion })
    : null;
  const skillsCount = section.querySelector('.skills-count');
  if (skillsGraph && skillsCount) skillsCount.textContent = skillsGraph.countText;

  // --------------------------------------------------------------------------
  // 3. Angled Wipe: Contact Runway → Part 1 Slate
  // --------------------------------------------------------------------------
  // A fixed copy of the slate is revealed from the bottom while #about's top travels
  // from the bottom of the viewport to the top. The wipe front tilts: its right end
  // rises faster than its left, so the edge rotates as it climbs and lands flat.
  // Both curves stay ≥ p (the in-flow section's own progress), so the front is always
  // at or above the real #about top and the in-flow copy is never exposed above it.
  // At p = 1 the copy hides and the identical in-flow slate is in the same place.
  const WIPE_EDGE_PX = 3;
  const existingCutSlate = document.getElementById('about-cut-slate');
  if (existingCutSlate) existingCutSlate.remove();
  const existingWipeEdge = document.getElementById('about-wipe-edge');
  if (existingWipeEdge) existingWipeEdge.remove();

  const app = document.getElementById('app') || document.body;

  const cutSlate = document.createElement('div');
  cutSlate.id = 'about-cut-slate';
  cutSlate.className = 'about-cut-slate';
  cutSlate.setAttribute('aria-hidden', 'true');

  const wipeEdge = document.createElement('div');
  wipeEdge.id = 'about-wipe-edge';
  wipeEdge.className = 'about-wipe-edge';
  wipeEdge.setAttribute('aria-hidden', 'true');

  app.appendChild(wipeEdge);
  app.appendChild(cutSlate);

  // Created before the first setWipe() call, which drives their clips (see section 11).
  // .has-backdrop drops the flat black so the lit backdrop shows through; without
  // JS the flat surface stays as the fallback.
  const filmstock = createFilmstock(app);
  const backdrop = createBackdrop(app);
  section.classList.add('has-backdrop');
  cutSlate.classList.add('has-backdrop');

  // Slate entrance, played on the copy only and scrubbed by the wipe's progress, so it
  // reverses with the wipe and sits at rest (identical to the in-flow slate) at p = 1.
  // Each text box rises out of its own mask, bottom of the frame first because that's
  // what the wipe uncovers first; every group has its own curve and they overlap.
  let slateReveal = null;
  let wipeProgress = 0;
  // The entrance plays once per visit (Najah): scrubbed by the first wipe in, then held
  // at rest, so later passes between contact and About wipe over a settled slate
  let slateLanded = false;
  let cutLogoFrame = null;
  // Wipe progress at which the logo's mark has risen in (its clip, 0.1 → 0.52 on
  // power3.out, is nearly open by here), so the intro's trails fire from a settled mark
  const LOGO_INTRO_AT = 0.4;

  if (aboutSlate) {
    const slateClone = aboutSlate.cloneNode(true);
    slateClone.removeAttribute('id');
    slateClone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    cutSlate.appendChild(slateClone);

    const wrapInMask = (el) => {
      const mask = document.createElement('span');
      mask.className = 'about-reveal-mask';
      el.replaceWith(mask);
      mask.appendChild(el);
      return el;
    };
    const headerBits = [...slateClone.querySelectorAll('.about-part-header > span')].map(wrapInMask);
    const specBits = [...slateClone.querySelectorAll('.spec-label, .spec-val')].map(wrapInMask);
    const logo = slateClone.querySelector('.about-logo-frame');
    cutLogoFrame = logo;
    if (logo) liquidLogo.add(logo);
    const caption = wrapInMask(slateClone.querySelector('.slate-caption > span'));
    const headline = slateClone.querySelector('.slate-headline');
    const feelsLine = slateClone.querySelector('.slate-feels-line');
    const lead = [...slateClone.querySelectorAll('.slate-lead-text')];

    // autoSplit re-splits the lines after fonts load and on resize; returning the
    // timeline lets SplitText kill the old one, and we restore the wipe's progress.
    SplitText.create([headline, ...lead], {
      type: 'lines',
      mask: 'lines',
      linesClass: 'slate-line', // the headline's masks get descender room (about.css)
      autoSplit: true,
      onSplit: (split) => {
        const tl = gsap.timeline({ paused: true });
        // The whole frame drifts up into place under the wipe
        tl.fromTo(slateClone, { y: '12vh' }, { y: 0, duration: 1, ease: 'power2.out' }, 0);
        // The portrait has no reveal of its own (Najah): it rides in with the frame
        tl.fromTo(logo,
          { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 16 },
          { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.42, ease: 'power3.out' }, 0.1);
        // The headline is the heaviest type, so its lines take longer to settle
        const headLines = split.lines.filter(line => headline.contains(line));
        const bodyLines = split.lines.filter(line => !headline.contains(line));
        // From 135, not 110: the masks reach 0.25em below each line for the j, so a
        // line has to start under that too or its tops peek in before the rise
        tl.fromTo(headLines, { yPercent: 135 }, { yPercent: 0, duration: 0.44, ease: 'expo.out', stagger: 0.09 }, 0.16);
        tl.fromTo(bodyLines, { yPercent: 110 }, { yPercent: 0, duration: 0.34, ease: 'power4.out', stagger: 0.05 }, 0.24);
        // "feels" is underlined once its line has settled, a pen stroke rather than a
        // slide: slow in, fast through the middle, easing onto the word's end
        if (feelsLine) {
          tl.fromTo(feelsLine, { scaleX: 0 }, { scaleX: 1, duration: 0.22, ease: 'power3.inOut' }, 0.5);
        }
        tl.fromTo(caption, { yPercent: 110 }, { yPercent: 0, duration: 0.24, ease: 'power2.out' }, 0.4);
        tl.fromTo(specBits, { yPercent: 110 }, { yPercent: 0, duration: 0.3, ease: 'expo.out', stagger: 0.035 }, 0.48);
        tl.fromTo(headerBits, { yPercent: 110 }, { yPercent: 0, duration: 0.26, ease: 'back.out(1.4)', stagger: 0.08 }, 0.66);
        tl.progress(slateLanded ? 1 : wipeProgress);
        slateReveal = tl;
        return tl;
      }
    });
  }

  // Bound on the in-flow slate only, after it was copied, so the wipe's copy carries
  // neither the label nor the click
  initFlash(aboutSlate?.querySelector('.slate-photo'));
  initEdgeGlow(aboutSlate?.querySelector('.slate-photo'));
  initPhotoTilt(aboutSlate?.querySelector('.slate-photo'));

  function setWipe(p) {
    wipeProgress = p;
    if (p >= 1) slateLanded = true;
    if (slateReveal) slateReveal.progress(slateLanded ? 1 : p);

    // visibility (not display) so the copy keeps its layout and SplitText can measure it
    const visible = p > 0 && p < 1;
    const visibility = visible ? 'visible' : 'hidden';
    if (cutSlate.style.visibility !== visibility) {
      cutSlate.style.visibility = visibility;
      wipeEdge.style.visibility = visibility;
      // The logo's videos move to whichever copy is on top (liquid-logo.js)
      if (cutLogoFrame) {
        if (visible) liquidLogo.show(cutLogoFrame);
        else liquidLogo.hide(cutLogoFrame);
      }
    }
    if (p >= LOGO_INTRO_AT) liquidLogo.reveal();
    // The light and flicker belong to About's footage: they ride in under the same
    // front and then stay for the whole section, never lying over the light runway.
    filmstock.setActive(p > 0);
    if (!visible) {
      filmstock.setClip('none');
      backdrop.setWipe(p, 'none');
      return;
    }

    const left = 1 - Math.pow(1 - p, 1.3);  // trails: barely ahead of the scroll
    const right = 1 - Math.pow(1 - p, 3.2); // leads: the gap between the two is the tilt
    const yL = ((1 - left) * 100).toFixed(3);
    const yR = ((1 - right) * 100).toFixed(3);
    cutSlate.style.clipPath = `polygon(0 ${yL}%, 100% ${yR}%, 100% 100%, 0 100%)`;
    filmstock.setClip(cutSlate.style.clipPath);
    backdrop.setWipe(p, cutSlate.style.clipPath);
    wipeEdge.style.clipPath = `polygon(0 calc(${yL}% - ${WIPE_EDGE_PX}px), 100% calc(${yR}% - ${WIPE_EDGE_PX}px), 100% 100%, 0 100%)`;
  }

  const wipeTrigger = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'top top',
    onUpdate: (self) => setWipe(self.progress),
    onRefresh: (self) => setWipe(self.progress),
    onLeave: () => setWipe(1),
    onLeaveBack: () => setWipe(0)
  });
  setWipe(wipeTrigger.progress);

  // --------------------------------------------------------------------------
  // 4. Shots, Stops & Travelling Viewfinder Frame
  // --------------------------------------------------------------------------
  // A shot is one place the stepper lands and what the frame hugs there. Panel shots
  // land with the panel's top at the top of the viewport; the three story paragraphs
  // share one tall part and land with each paragraph as close to the vertical
  // centre as the part allows.
  // `frame` returns the content's untransformed rect in viewport coordinates: text
  // shots hug the actual glyph lines, box shots hug the listed elements.
  // Each shot's ease is the frame's move *into* that shot.
  // `light` is the backdrop's lighting setup at that shot (section 11): per light
  // [x, y, scale, opacity], x/y as fractions of the viewport (centre of the light).
  // `lightEase` is the relight *into* that shot; default is a lamp being walked over.
  const q = (sel) => section.querySelector(sel);
  const textOf = (sel) => () => textBounds(q(sel));
  const shots = [
    { el: aboutSlate, mark: 'about-slate', frame: textOf('.slate-intro-col'),
      // key high behind the logo, ember banked low right, all a touch dim
      light: { key: [0.2, 0.18, 1, 0.8], ember: [0.88, 0.95, 0.8, 0.5], fill: [0.62, 0.08, 0.8, 0.3] } },
    { el: q('.scene-1'), mark: 'about-scene-1', centre: true, frame: textOf('.scene-1'), ease: 'power2.inOut',  // reframe
      // neutral: both lights meet behind the text, before the story picks a side
      light: { key: [0.44, 0.36, 1, 0.8], ember: [0.58, 0.62, 1, 0.8], fill: [0.5, 0.08, 0.7, 0.3] } },
    { el: q('.scene-2'), mark: 'about-scene-2', centre: true, frame: textOf('.scene-2'), ease: 'power3.out',  // cut on action
      // warm: the ember swells up into the frame
      light: { key: [0.08, 0.1, 0.9, 0.45], ember: [0.7, 0.62, 1.25, 1], fill: [0.35, 0.92, 0.8, 0.25] } },
    { el: q('.scene-3'), mark: 'about-scene-3', centre: true, frame: textOf('.scene-3'), ease: 'expo.out',
      // cool: the ember sinks out, the grey key takes over
      light: { key: [0.76, 0.3, 1.15, 1], ember: [1.05, 1.05, 0.7, 0.3], fill: [0.2, 0.7, 0.9, 0.4] } },
    { el: q('#about-edl'), mark: 'about-experience', frame: () => boxBounds([q('.edl-table-wrap')]), ease: 'power2.inOut',  // logging
      // pulled back and low so the mono columns read cleanly
      light: { key: [0.5, 1.08, 1.2, 0.45], ember: [0.08, 1.1, 0.9, 0.35], fill: [0.92, -0.05, 0.8, 0.2] } },
    { el: q('#about-skills'), mark: 'about-skills', frame: () => boxBounds([q('.skills-graph-stage')]), ease: 'back.out(1.2)',  // into the bin
      // one soft pool under the graph
      light: { key: [0.5, 0.52, 0.7, 0.7], ember: [0.5, 0.6, 0.55, 0.6], fill: [0.5, 0.45, 0.5, 0.2] } },
    // The end: not part of About's story, so no frame. It holds on the skills
    // graph and switches off halfway through the step (frameEndY), where the
    // rail's End section starts.
    { el: q('#about-tagline'), mark: 'end-stop', frame: null,
      // lamps low behind the name, so the dust drifts across it; the rest goes dark
      light: { key: [0.3, 1.0, 1.1, 0.45], ember: [0.85, 1.05, 0.9, 0.4], fill: [0.5, 0.2, 0.5, 0] } }
  ];

  // stops[0] = where the contact runway's pin ends (#about's top at the viewport
  // bottom, measured from About's side); stops[1..] = one per shot.
  let stops = [];
  let frameActiveY = Infinity;
  let frameEndY = Infinity;

  const existingVf = document.getElementById('about-viewfinder');
  if (existingVf) existingVf.remove();

  const vf = document.createElement('div');
  vf.id = 'about-viewfinder';
  vf.className = 'about-viewfinder';

  // REC is About's pause control (WCAG 2.2.2): it stops everything that moves on
  // its own. Under reduced motion none of that runs, so it stays a plain label.
  const recInner = `
    <span class="viewfinder-rec-dot" aria-hidden="true"></span>
    <span class="viewfinder-rec-text" aria-hidden="true">REC</span>
  `;
  vf.innerHTML = `
    <div class="viewfinder-header">
      ${reduceMotion
        ? `<div class="viewfinder-status" aria-hidden="true">${recInner}</div>`
        : `<button class="viewfinder-status" type="button" aria-pressed="false"
             aria-label="Pause motion" data-cursor="PAUSE">${recInner}</button>`}
    </div>

    <div class="viewfinder-corner top-left">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner top-right">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner bottom-left">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
    <div class="viewfinder-corner bottom-right">
      <span class="corner-tick tick-h"></span>
      <span class="corner-tick tick-v"></span>
      <span class="corner-square"></span>
    </div>
  `;

  // Just before #about in the DOM, so REC is the first tab stop into About.
  // Same parent as before, so its z-index stacks exactly as it did.
  if (section.parentElement === app) app.insertBefore(vf, section);
  else app.appendChild(vf);

  const recBtn = vf.querySelector('button.viewfinder-status');
  if (recBtn) {
    const recText = recBtn.querySelector('.viewfinder-rec-text');
    recBtn.addEventListener('click', () => {
      const paused = recBtn.getAttribute('aria-pressed') !== 'true';
      recBtn.setAttribute('aria-pressed', String(paused));
      recBtn.setAttribute('aria-label', paused ? 'Resume motion' : 'Pause motion');
      recText.textContent = paused ? 'PAUSED' : 'REC';
      liquidLogo.setPaused(paused);
      backdrop.setPaused(paused);
      filmstock.setPaused(paused);
      skillsGraph?.setDrift(!paused);

      // The cursor reads its label on hover, so swap the one under the pointer too
      const label = paused ? 'PLAY' : 'PAUSE';
      recBtn.dataset.cursor = label;
      const cursor = document.getElementById('custom-cursor');
      if (cursor?.hoverTarget === recBtn) {
        const text = cursor.querySelector('.cursor-text');
        if (text) text.textContent = label;
      }
    });

    // REC stays in the tab order while the frame is hidden (about.css), since Tab
    // from the contact form arrives before the wipe has shown it. Focusing it there
    // steps into the shot, so the frame and its focus ring come up around it.
    // Fixed, so the browser itself never scrolls to it.
    recBtn.addEventListener('focus', () => {
      if (overlayOpen || stepping || !stops.length) return;
      const y = scrollY();
      if (y < frameActiveY) goToStop(1);
      else if (y >= frameEndY) goToStop(stops.length - 2);
    });
  }

  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  // Handheld camera operator drift toward mouse pointer
  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let driftX = 0;
  let driftY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  const frameState = { x: 0, y: 0, w: 320, h: 240 };
  let frameTl = null;
  let lightTl = null;
  let frameProgress = 0;

  // Backdrop pointer lean (percent of each light's own size), set once per tick
  let leanX = 0;
  let leanY = 0;
  const setKeyLeanX = gsap.quickSetter(backdrop.lights.key, 'xPercent');
  const setKeyLeanY = gsap.quickSetter(backdrop.lights.key, 'yPercent');
  const setEmberLeanX = gsap.quickSetter(backdrop.lights.ember, 'xPercent');
  const setEmberLeanY = gsap.quickSetter(backdrop.lights.ember, 'yPercent');
  const FRAME_PAD = 28;

  // Width and height are layout, so only write when the frame has really moved:
  // on a settled stop the lerps converge and the ticker stops touching the DOM.
  const FRAME_EPS = 0.05; // px, under anything visible
  const shownFrame = { x: NaN, y: NaN, w: NaN, h: NaN };
  function applyFrame() {
    const next = { x: frameState.x + driftX, y: frameState.y + driftY, w: frameState.w, h: frameState.h };
    if (Object.keys(next).every(k => Math.abs(next[k] - shownFrame[k]) < FRAME_EPS)) return;
    Object.assign(shownFrame, next);
    gsap.set(vf, { x: next.x, y: next.y, width: next.w, height: next.h });
  }

  const docTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  // Reveal animations hold content translated down inside masks until it's revealed;
  // measuring must ignore that or the frame would hug where the text *will* rise from.
  function translateYWithin(node, root) {
    let dy = 0;
    for (let el = node; el && el !== root.parentElement; el = el.parentElement) {
      const t = getComputedStyle(el).transform;
      if (t && t !== 'none') dy += new DOMMatrixReadOnly(t).m42;
    }
    return dy;
  }

  function unionRect(rects) {
    if (!rects.length) return null;
    const left = Math.min(...rects.map(r => r.left));
    const top = Math.min(...rects.map(r => r.top));
    const right = Math.max(...rects.map(r => r.right));
    const bottom = Math.max(...rects.map(r => r.bottom));
    return { left, top, width: right - left, height: bottom - top };
  }

  // Tight bounds of the rendered text lines under root (block boxes are wider than
  // their ragged lines, so element rects would leave air on the right)
  function textBounds(root) {
    const rects = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const dy = translateYWithin(node.parentElement, root);
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width && r.height) rects.push({ left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy });
      }
    }
    return unionRect(rects);
  }

  function boxBounds(els) {
    return unionRect([...els].map((el) => {
      const r = el.getBoundingClientRect();
      const dy = translateYWithin(el, el);
      return { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy };
    }));
  }

  // Frame rect around a content rect as it will sit in the viewport at stopY.
  // Numbers only: GSAP interpolates digits inside strings, so never tween text here.
  function frameAround(rect, stopY) {
    return {
      x: rect.left - FRAME_PAD,
      y: rect.top + window.scrollY - stopY - FRAME_PAD,
      w: rect.width + FRAME_PAD * 2,
      h: rect.height + FRAME_PAD * 2
    };
  }

  // Runs on every ScrollTrigger refresh (load, fonts, resize), after pins are measured
  function measureLayout() {
    snapClose();
    const W = window.innerWidth;
    const H = window.innerHeight;
    const aboutTop = docTop(section);
    const rects = shots.map(shot => shot.frame?.() ?? null);
    stops = [aboutTop - H, ...shots.map((shot, i) => {
      if (!shot.centre) return docTop(shot.el);
      // Centre the paragraph, but never let the camera leave its part, and never let
      // the paragraph rise higher in the viewport than the first one sits naturally
      // (below the header + the standard gap), which only bites on short viewports.
      const part = shot.el.closest('.about-part');
      const partTop = docTop(part);
      const container = shot.el.parentElement;
      const headroom = container.offsetTop + parseFloat(getComputedStyle(container).paddingTop);
      const paraTop = rects[i].top + window.scrollY;
      const centred = Math.min(paraTop + rects[i].height / 2 - H / 2, paraTop - headroom);
      return Math.max(partTop, Math.min(partTop + part.offsetHeight - H, centred));
    })];
    // Show the frame once the wipe has covered the middle of the screen, not while
    // the contact runway still fills most of it
    frameActiveY = aboutTop - H * 0.35;
    // A frameless last shot (the end) hides the frame halfway through the step onto it
    const last = stops.length - 1;
    frameEndY = shots[shots.length - 1].frame ? Infinity : (stops[last - 1] + stops[last]) / 2;

    // A frameless shot holds the previous shot's frame
    const targets = [];
    rects.forEach((rect, i) => targets.push(rect ? frameAround(rect, stops[i + 1]) : targets[i - 1]));

    // Durations are the scroll distances between stops, so timeline progress maps
    // linearly onto scroll and each move completes exactly as its stop lands.
    if (frameTl) frameTl.kill();
    Object.assign(frameState, targets[0]);
    frameTl = gsap.timeline({ paused: true });
    frameTl.to(frameState, { duration: stops[1] - stops[0] }); // hold on the slate while the wipe plays
    for (let i = 1; i < shots.length; i++) {
      frameTl.to(frameState, { ...targets[i], duration: Math.max(1, stops[i + 1] - stops[i]), ease: shots[i].ease });
    }
    frameTl.progress(frameProgress);

    // The backdrop relights on the same clock: same hold, same durations, so each
    // setup lands as its stop lands. fromTo (not to) so a rebuild never records a
    // half-moved light as a start value. Setups are px, recomputed on every resize.
    const setups = shots.map(shot => lightVars(shot.light, W, H));
    if (lightTl) lightTl.kill();
    lightTl = gsap.timeline({ paused: true });
    for (const name of LIGHT_NAMES) lightTl.set(backdrop.lights[name], setups[0][name], 0);
    lightTl.to({}, { duration: stops[1] - stops[0] });
    for (let i = 1; i < shots.length; i++) {
      const at = lightTl.duration();
      const duration = Math.max(1, stops[i + 1] - stops[i]);
      const ease = shots[i].lightEase || 'sine.inOut';
      for (const name of LIGHT_NAMES) {
        lightTl.fromTo(backdrop.lights[name], setups[i - 1][name],
          { ...setups[i][name], duration, ease, immediateRender: false }, at);
      }
    }
    lightTl.progress(frameProgress);

    // Scroll rail landmarks (GEMINI.md contract): About starts where the wipe lands
    // on the slate (stops[1]); the wipe itself belongs to Contact. One mark per shot
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'about',
        marks: [
          { id: 'about', y: stops[1] },
          ...shots.map((shot, i) => ({ id: shot.mark, y: stops[i + 1] })),
          // The end starts halfway through the step onto it: the paper is half up
          { id: 'end', y: (stops[stops.length - 2] + stops[stops.length - 1]) / 2 }
        ]
      }
    }));
  }
  measureLayout();
  ScrollTrigger.addEventListener('refresh', measureLayout);
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

  let dustLastY = scrollY();

  // Normalise lerps with deltaRatio so frame rate differences don't affect feel
  gsap.ticker.add(() => {
    if (!stops.length) return;
    const dt = gsap.ticker.deltaRatio();
    const y = scrollY();
    const targetProgress = gsap.utils.clamp(0, 1, (y - stops[0]) / (stops[stops.length - 1] - stops[0]));

    // Before the wipe the backdrop and frame are hidden, so once the frame has
    // settled there is nothing to move: the rest of the site doesn't pay for About
    if (wipeProgress <= 0 && Math.abs(targetProgress - frameProgress) < 1e-4) {
      if (frameProgress !== targetProgress) {
        frameProgress = targetProgress;
        frameTl.progress(frameProgress);
        lightTl.progress(frameProgress);
      }
      dustLastY = y;
      return;
    }

    // Scroll moves the camera past the dust, so it parallaxes by depth
    backdrop.dust.nudge(y - dustLastY);
    dustLastY = y;

    vf.classList.toggle('is-active', y >= frameActiveY && y < frameEndY);

    // The frame trails the scroll slightly, like an operator catching the shot;
    // under reduced motion it locks to the scroll, so a cut lands it in one frame
    frameProgress = reduceMotion
      ? targetProgress
      : frameProgress + (targetProgress - frameProgress) * (1 - Math.pow(1 - 0.14, dt));
    frameTl.progress(frameProgress);
    lightTl.progress(frameProgress);

    // The key leans toward the pointer and the ember away from it, like two lamps
    // at different depths. Slower than the frame's drift: lights are heavier than
    // a handheld camera. xPercent composes with the setup's x, so they never fight.
    if (!reduceMotion) {
      const lean = 1 - Math.pow(1 - 0.025, dt);
      leanX += ((mouseX / window.innerWidth - 0.5) - leanX) * lean;
      leanY += ((mouseY / window.innerHeight - 0.5) - leanY) * lean;
      setKeyLeanX(leanX * 6);
      setKeyLeanY(leanY * 5);
      setEmberLeanX(leanX * -3);
      setEmberLeanY(leanY * -2.5);
    }

    if (!vf.classList.contains('is-active')) return;
    if (reduceMotion) {
      applyFrame();
      return;
    }

    const targetDriftX = (mouseX / window.innerWidth - 0.5) * 5;
    const targetDriftY = (mouseY / window.innerHeight - 0.5) * 4;
    const driftFactor = 1 - Math.pow(1 - 0.06, dt);
    driftX += (targetDriftX - driftX) * driftFactor;
    driftY += (targetDriftY - driftY) * driftFactor;

    applyFrame();
  });

  // --------------------------------------------------------------------------
  // 5. Scenes: label rises, then the paragraph line by line (overlapping)
  // --------------------------------------------------------------------------
  // Lines are split with SplitText masks; autoSplit re-splits after fonts load and
  // on resize, so each re-split restores whether that scene has been revealed.
  // Stays revealed once played, matching the runway (LEARNED).
  section.querySelectorAll('.scene-item').forEach((item) => {
    const label = item.querySelector('.scene-slate-header');
    const text = item.querySelector('.scene-serif-text');
    if (!label || !text) return;
    let revealed = false;
    let lines = [];

    SplitText.create(text, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (split) => {
        lines = split.lines;
        gsap.set(lines, { yPercent: revealed ? 0 : 115 });
      }
    });

    ScrollTrigger.create({
      trigger: item,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        revealed = true;
        if (reduceMotion) {
          gsap.set([label, ...lines], { yPercent: 0, y: 0 });
          return;
        }
        gsap.fromTo(label, { yPercent: 125, y: 0 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' });
        // Long, soft tail per line with a short stagger, so lines overlap heavily
        gsap.to(lines, { yPercent: 0, duration: 1.0, ease: 'power4.out', stagger: 0.12, delay: 0.14 });
      }
    });
  });

  // --------------------------------------------------------------------------
  // 6. 2 → 3 Logging: EDL Hairline Dividers & Masked Cell Rise (Revision 4)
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

  // --------------------------------------------------------------------------
  // 7. 3 → 4 Into the Bin: the Skills Graph Grows In (Revision 7)
  // --------------------------------------------------------------------------
  if (skillsGraph) {
    const skillsPart = q('#about-skills');
    // The force sim only ticks while any of the part is on screen
    ScrollTrigger.create({
      trigger: skillsPart,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => skillsGraph.setActive(self.isActive)
    });
    // Grow once, as the step onto this stop is landing (the part's top passing 60%),
    // so the hubs seed just as the frame settles around the stage
    ScrollTrigger.create({
      trigger: skillsPart,
      start: 'top 60%',
      once: true,
      onEnter: () => skillsGraph.play()
    });
  }

  // --------------------------------------------------------------------------
  // 8. The end: thank-you, contact links, the name edge to edge, legal line
  // --------------------------------------------------------------------------
  const closingBody = q('.closing-body');
  const closingLinks = q('.closing-links');
  const closingName = q('.closing-name-text');
  const closingThanks = q('.closing-thanks');
  const closingTagline = q('.closing-tagline');
  const closingSignature = q('.closing-signature');
  if (closingLinks) {
    renderLinkTiles(closingLinks, contactLinks, { srStatus: q('.closing-sr-status'), markers: false });
  }

  // The custom cursor turns dark over this Alabaster stop, as it does on Contact's
  const closingPart = q('#about-tagline');
  const cursorEl = document.getElementById('custom-cursor');
  if (closingPart && cursorEl) {
    closingPart.addEventListener('mouseenter', () => cursorEl.classList.add('is-on-light-bg'));
    closingPart.addEventListener('mouseleave', () => cursorEl.classList.remove('is-on-light-bg'));
  }

  if (closingBody && closingName) {
    // Size the name so it spans the part's content width exactly. Width scales
    // linearly with font-size, so one measure gives the fit.
    const fitClosingName = () => {
      const target = closingName.parentElement.clientWidth;
      const width = closingName.getBoundingClientRect().width;
      if (!target || !width) return;
      const size = parseFloat(getComputedStyle(closingName).fontSize);
      closingName.parentElement.style.setProperty('--closing-name-size', `${(size * target / width).toFixed(2)}px`);
    };

    // Pad the band so there is just room for the j under the baseline, and the
    // same space above the tallest letter. The DOM has no ink bounds, so the
    // canvas measures them in the same font; within the name's line box the
    // baseline sits half the leading plus the font's ascent below the top.
    const measureCtx = document.createElement('canvas').getContext('2d');
    const balanceClosingBand = () => {
      if (!closingSignature || !measureCtx) return;
      const style = getComputedStyle(closingName);
      measureCtx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const m = measureCtx.measureText(closingName.textContent);
      if (!m.fontBoundingBoxAscent) return;
      const lineHeight = parseFloat(style.lineHeight);
      const baseline = (lineHeight + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      // The j's depth plus half the legal line's corner offset (--space-sm / 2,
      // Najah: the full offset was too much), so the j just clears the bottom edge
      const legal = closingSignature.querySelector('.closing-legal');
      const margin = legal ? parseFloat(getComputedStyle(legal).bottom) || 0 : 0;
      const gap = m.actualBoundingBoxDescent + margin / 2;
      // Ink top relative to the line top is baseline - ascent (negative when it
      // pokes above the line box); the line bottom is lineHeight - baseline under it
      closingSignature.style.paddingTop = `${Math.max(0, gap - (baseline - m.actualBoundingBoxAscent)).toFixed(1)}px`;
      closingSignature.style.paddingBottom = `${Math.max(0, gap - (lineHeight - baseline)).toFixed(1)}px`;
    };

    const fitClosing = () => {
      fitClosingName();
      balanceClosingBand();
    };
    fitClosing();
    document.fonts?.ready.then(fitClosing);
    // Measuring forces a layout, so refit once the window has stopped resizing
    let fitTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(fitTimer);
      fitTimer = setTimeout(fitClosing, 120);
    });

    // The name's mask reaches 0.2em below its 0.92em line (the j) and its ink
    // 0.15em above (about.css), so 110% leaves the letter tops peeking into the
    // band as it rises: (0.15 + 0.92 + 0.2) / 0.92 ≈ 138%, rounded up.
    const NAME_HIDDEN = 140;
    let shown = false;
    let chars = [];
    let thanksLines = [];
    let taglineLines = [];
    if (closingThanks) {
      SplitText.create(closingThanks, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'closing-thanks-line',
        autoSplit: true,
        onSplit: (split) => {
          thanksLines = split.lines;
          gsap.set(thanksLines, { yPercent: shown ? 0 : 110 });
        }
      });
    }
    SplitText.create(closingName, {
      type: 'chars,lines',
      mask: 'lines',
      linesClass: 'closing-name-line',
      autoSplit: true,
      onSplit: (split) => {
        chars = split.chars;
        gsap.set(chars, { yPercent: shown ? 0 : NAME_HIDDEN });
      }
    });
    if (closingTagline) {
      SplitText.create(closingTagline, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'closing-tagline-line',
        autoSplit: true,
        onSplit: (split) => {
          taglineLines = split.lines;
          // 120, not 110: the mask's extra 0.25em for descenders (about.css)
          gsap.set(taglineLines, { yPercent: shown ? 0 : 120 });
        }
      });
    }

    // Plays once, as the step onto this stop lands. The rules, dividers and labels
    // are CSS transitions keyed off .is-shown; the letters come up through their
    // mask from the middle out, slow and heavy, under the links as they draw.
    ScrollTrigger.create({
      trigger: q('#about-tagline'),
      start: 'top 60%',
      once: true,
      onEnter: () => {
        shown = true;
        closingBody.classList.add('is-shown');
        if (reduceMotion) {
          gsap.set([...chars, ...thanksLines, ...taglineLines], { yPercent: 0 });
          return;
        }
        // The thank-you opens the sequence: line by line from the top, long
        // soft tails overlapping, while the band and the name build below it
        gsap.to(thanksLines, {
          yPercent: 0,
          duration: 1.2,
          ease: 'power4.out',
          stagger: 0.11
        });
        gsap.to(chars, {
          yPercent: 0,
          duration: 1.5,
          ease: 'expo.out',
          stagger: { each: 0.045, from: 'center' },
          delay: 0.45  // once the red box has mostly risen
        });
        // The P.S. comes last, on the same soft tail as the thank-you
        gsap.to(taglineLines, {
          yPercent: 0,
          duration: 1.0,
          ease: 'power4.out',
          stagger: 0.11,
          delay: 1.1
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. Stepped Scroll: one gesture = one stop, with vertical motion blur
  // --------------------------------------------------------------------------
  // Between stops[0] and the last stop, wheel/keys never scroll freely: they move to
  // the neighbouring stop (see section 4 for how stops are measured).
  const panels = [...section.querySelectorAll(':scope > .about-part')];

  // Owned by About (videos/stills drive the shared #motion-blur filter themselves).
  // Vertical-only stdDeviation makes it a directional blur along the scroll axis.
  const fxDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  fxDefs.setAttribute('class', 'about-fx-defs');
  fxDefs.setAttribute('aria-hidden', 'true');
  fxDefs.innerHTML = `
    <filter id="about-motion-blur" x="0" y="-10%" width="100%" height="120%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0 0" />
    </filter>
    <filter id="about-logo-key" color-interpolation-filters="sRGB">
      <!-- Luma key for the liquid logo, which is on black: alpha comes from brightness,
           weighted to red because the logo is red-gold, so the black goes fully clear,
           the red body stays solid and only the glow's falloff turns translucent.
           A blend mode can't do this here: #about is its own transparent stacking
           context, so lighten would blend with nothing and show the black. -->
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  2.4 1.6 0.6 0 0" />
    </filter>
  `;
  section.appendChild(fxDefs);
  const blurFe = fxDefs.querySelector('feGaussianBlur');

  // Step between shots: a snappy easy-ease. It leaves quickly, then spends the
  // back half gliding in, so the move feels decisive without a lurch.
  CustomEase.create('aboutStep', '0.6, 0, 0.2, 1');
  const STEP = { duration: 1.05, easing: gsap.parseEase('aboutStep') };
  // The wipe gets a softer cubic in-out so the rotating front and slate entrance read
  const WIPE = { duration: 1.2, easing: gsap.parseEase('power2.inOut') };
  // Long jumps (nav link from another section)
  const LONG_JUMP = { duration: 1.8, easing: gsap.parseEase('expo.inOut') };

  const STOP_EPS = 4;          // px tolerance for "at a stop"
  const GESTURE_GAP_MS = 140;  // trackpad momentum keeps firing; a gap means a new gesture
  const HELD_DELTA_MIN = 50;   // px; a wheel notch (100 on Windows) or a live swipe, not a momentum tail
  const LINE_PX = 16;          // deltaMode 1 (Firefox wheel) counts lines
  const MAX_BLUR = 12;         // px stdDeviation at peak velocity
  const BLUR_PER_PX = 0.22;    // blur per px/frame of scroll velocity
  const ARRIVE_LERP = 0.1;     // = Lenis's own wheel lerp in main.js, so arriving glides like a scroll

  let stepping = false;
  let blurring = false;
  let overlayOpen = false;
  let gestureSpent = false;
  let lastWheelAt = 0;
  let lastWheelMag = 0;
  let finishTimer = null;

  window.addEventListener('viewAllStateChange', (e) => { overlayOpen = e.detail.isOpen; });
  window.addEventListener('detailStateChange', (e) => { overlayOpen = e.detail.isOpen; });

  const lastStop = () => stops[stops.length - 1];
  // The EDL's index in stops (stops[0] is the runway's end, so shot i is stop i + 1)
  const edlShot = shots.findIndex(s => s.el === q('#about-edl'));
  const EDL_STOP = edlShot >= 0 ? edlShot + 1 : -1;

  function inLockZone(y, dir) {
    if (!stops.length) return false;
    return dir > 0
      ? y >= stops[0] - STOP_EPS && y < lastStop() - STOP_EPS
      : y > stops[0] + STOP_EPS && y <= lastStop() + STOP_EPS;
  }

  function neighbourStop(y, dir) {
    if (dir > 0) return stops.findIndex(s => s > y + STOP_EPS);
    for (let i = stops.length - 1; i >= 0; i--) {
      if (stops[i] < y - STOP_EPS) return i;
    }
    return -1;
  }

  function nearestStop(y) {
    let best = 0;
    stops.forEach((s, i) => { if (Math.abs(s - y) < Math.abs(stops[best] - y)) best = i; });
    return best;
  }

  function finishStep() {
    clearTimeout(finishTimer);
    stepping = false;
    blurring = false;
    blurFe.setAttribute('stdDeviation', '0 0');
    panels.forEach(p => p.classList.remove('is-stepping'));

    // Snap expand panel shut if we stepped away from EDL stop (Revision 4)
    if (nearestStop(scrollY()) !== EDL_STOP) snapClose();
  }

  function goToStop(index) {
    if (!lenis || index < 0 || index >= stops.length) return;
    const y = scrollY();
    const target = stops[index];
    const from = nearestStop(y);

    stepping = true;

    // Reduced motion cuts to the next stop instead of travelling there: no glide,
    // no blur. The frame and lights follow on the same cut (frame ticker).
    if (reduceMotion) {
      // Fallback first: an immediate scrollTo calls onComplete synchronously,
      // and finishStep clears this timer
      clearTimeout(finishTimer);
      finishTimer = setTimeout(finishStep, 250);
      lenis.scrollTo(target, { immediate: true, lock: true, onComplete: finishStep });
      return;
    }

    let move = STEP;
    if (Math.abs(target - y) > window.innerHeight * 1.5) move = LONG_JUMP;
    else if (index === 0 || (from === 0 && index === 1)) move = WIPE;

    // The wipe copy covers the in-flow panels during the wipe, so blur would be wasted there
    blurring = move !== WIPE;
    if (blurring) panels.forEach(p => p.classList.add('is-stepping'));

    lenis.scrollTo(target, {
      duration: move.duration,
      easing: move.easing,
      lock: true,
      onComplete: finishStep
    });
    // Lenis skips onComplete when it's locked or stopped; never leave the stepper stuck
    clearTimeout(finishTimer);
    finishTimer = setTimeout(finishStep, move.duration * 1000 + 250);
  }

  function step(dir) {
    goToStop(neighbourStop(scrollY(), dir));
  }

  // Capture phase on window runs before Lenis's own wheel listener, so stopping
  // propagation here keeps Lenis from also smooth-scrolling the same gesture.
  window.addEventListener('wheel', (e) => {
    if (overlayOpen || e.ctrlKey) return;
    const dir = Math.sign(e.deltaY);
    if (!dir) return;

    const now = performance.now();
    const sinceLast = now - lastWheelAt;
    lastWheelAt = now;
    const mag = Math.abs(e.deltaY) * (e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? window.innerHeight : 1);
    const prevMag = lastWheelMag;
    lastWheelMag = mag;

    if (!stepping && !inLockZone(scrollY(), dir)) {
      // Arriving at the form: the gesture that brings the page down to stops[0] ends
      // there. Lenis glides toward its target after the wheel stops, so a fling's
      // target would otherwise sail on past the form into the wipe. Clamp it, and
      // count the gesture as spent so its momentum can't fire the first step either;
      // the wipe waits for a fresh gesture. Only from above: past the last stop the
      // target is beyond stops[0] too, and clamping there would rewind the page.
      const arriving = dir > 0 && stops.length && lenis && scrollY() < stops[0]
        && lenis.targetScroll + e.deltaY > stops[0];
      gestureSpent = !!arriving;
      if (!arriving) return;
      e.preventDefault();
      e.stopPropagation();
      lenis.scrollTo(stops[0], { lerp: ARRIVE_LERP });
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (stepping) return;
    // A wheel that never pauses is one endless gesture, so the gap rule alone would
    // step once and then ignore it. Once the step has landed, a gesture still being
    // driven steps again: wheel notches and a live swipe hold their size, while
    // momentum only decays, so a fling's tail still can't fire a second step.
    const held = mag >= HELD_DELTA_MIN && mag >= prevMag;
    if (gestureSpent && sinceLast < GESTURE_GAP_MS && !held) return;
    gestureSpent = true;
    step(dir);
  }, { capture: true, passive: false });

  const KEY_DIR = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
  window.addEventListener('keydown', (e) => {
    let dir = KEY_DIR[e.key];
    if (!dir || overlayOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    // Space presses a focused control (row toggle, graph node, link tile); only
    // with nothing focused does it page
    if (e.key === ' ' && e.target instanceof Element
      && e.target.closest('button, a[href], [role="button"], [tabindex]:not([tabindex="-1"])')) return;
    if (e.key === ' ' && e.shiftKey) dir = -1;

    if (!stepping && !inLockZone(scrollY(), dir)) return;
    e.preventDefault();
    if (stepping || e.repeat) return;
    step(dir);
  });

  // Anything that leaves the page parked between stops inside About (scrollbar drag,
  // Lenis overshooting off the runway into the wipe) settles on the nearest stop.
  ScrollTrigger.addEventListener('scrollEnd', () => {
    if (stepping || overlayOpen || !stops.length) return;
    const y = scrollY();
    if (y <= stops[0] + STOP_EPS || y >= lastStop() - STOP_EPS) return;
    const i = nearestStop(y);
    if (Math.abs(stops[i] - y) > STOP_EPS) goToStop(i);

    // Snap expand panel shut if away from EDL stop
    if (i !== EDL_STOP) snapClose();
  });

  // Velocity-driven blur, once per tick after Lenis has moved
  let lastY = scrollY();
  gsap.ticker.add(() => {
    const y = scrollY();
    const velocity = Math.abs(y - lastY) / gsap.ticker.deltaRatio();
    lastY = y;
    if (!blurring) return;
    const amount = Math.min(MAX_BLUR, velocity * BLUR_PER_PX);
    blurFe.setAttribute('stdDeviation', `0 ${amount.toFixed(1)}`);
  });

  // --------------------------------------------------------------------------
  // 10. Anchor Navigation into About Section
  // --------------------------------------------------------------------------
  document.querySelectorAll('a[href="#about"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (lenis) {
        goToStop(1);
      } else {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

// --------------------------------------------------------------------------
// 11. Film Light: out-of-focus practicals behind the story, plus the flicker
// --------------------------------------------------------------------------
// The backdrop is three huge soft lights (key, ember, fill) on pitch black with a fine
// static grain, sitting *behind* the text. Each shot has its own lighting setup
// (see `light` on the shots in section 4), scrubbed by the same smoothed progress as
// the frame. The flicker is a separate veil *over* the picture, like uneven exposure.
// Only transform and opacity animate on either layer, so both stay on the compositor.
// The grain tile is full strength; .backdrop-grain's own opacity sets how much shows.

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A colour token (a 6-digit hex on :root) as rgba(), for GSAP tweens: GSAP can't
// read var() or color-mix(), so the value comes from the token, never a copy of it
function tokenRGBA(name, alpha = 1) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// The edge ring's light follows the pointer, as on the Stills row: the spot's centre
// is written in the photo's own pixels, so the ring lights nearest the cursor. Only
// while the pointer is over it; the ring is invisible otherwise (about.css).
function initEdgeGlow(photo) {
  if (!photo) return;
  // Measured on the figure: the photo tilts under the pointer (initPhotoTilt), and its
  // own rect would be the slanted outline; the figure's top-left is the photo's, untilted
  const figure = photo.closest('.slate-logo-col') || photo;
  photo.addEventListener('pointermove', (e) => {
    const rect = figure.getBoundingClientRect();
    photo.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    photo.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  });
}

// The photo leans under the pointer like a print pressed in the hand: the part under
// the cursor goes back. Portrait and liquid logo tilt as one plane (the tilt is on
// .slate-photo, which holds both), since moving the logo on its own would pull its
// trails off the photo's corners. The pointer is read on the figure, which never
// tilts: a tilting hover target pulls its edge away from a cursor near the border,
// drops the hover, snaps flat and catches it again, so the edge would flicker.
// Mouse only; off under reduced motion.
const TILT_MAX_Y = 4;          // deg, side to side
const TILT_MAX_X = 3;          // deg, up and down: less, since the photo is wider than tall
const TILT_PERSPECTIVE = 1400; // px: far enough that it reads as a lean, not a card flip
const TILT_FOLLOW = 0.8;       // s, power3.out: trails the pointer with a print's weight
const TILT_RELEASE = 1.2;      // s, expo.out: settles flat slowly, without a spring

function initPhotoTilt(photo) {
  const figure = photo?.closest('.slate-logo-col');
  if (!figure || prefersReducedMotion()) return;
  let toX, toY, release;
  const follow = () => {
    toX = gsap.quickTo(photo, 'rotationX', { duration: TILT_FOLLOW, ease: 'power3.out' });
    toY = gsap.quickTo(photo, 'rotationY', { duration: TILT_FOLLOW, ease: 'power3.out' });
  };
  gsap.set(photo, { transformPerspective: TILT_PERSPECTIVE });
  follow();

  figure.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    // Back before it settled: the follow takes over from wherever the release got to
    if (release) {
      release.kill();
      release = null;
      follow();
    }
    const rect = figure.getBoundingClientRect();
    // -0.5 … 0.5 across the photo; the caption under it is clamped to the bottom edge
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = Math.min((e.clientY - rect.top) / photo.offsetHeight, 1) - 0.5;
    // Pressing away: positive rotationY sends the right side back, positive
    // rotationX the top
    toY(nx * 2 * TILT_MAX_Y);
    toX(-ny * 2 * TILT_MAX_X);
  });

  figure.addEventListener('pointerleave', () => {
    // overwrite kills the follow tweens, so the next hover builds fresh ones
    release = gsap.to(photo, { rotationX: 0, rotationY: 0, duration: TILT_RELEASE, ease: 'expo.out', overwrite: true });
  });
}

// Hovering an experience row holds a photo from that job up beside the pointer.
// It trails the pointer like a print in a hand: eased follow, and a lean into the
// direction it's being dragged that settles as it catches up. It sits right of
// the pointer and swaps to the left near the table's right edge. Moving to another
// row crossfades to the new print (a wipe per row was too busy, Najah). Mouse
// only; reduced motion keeps the photo but drops the trail, lean and wipe.
const PEEK_OFFSET = 36;    // px between the pointer and the print's near edge
const PEEK_FOLLOW = 0.16;  // per-frame catch-up at 60fps: heavier than the cursor
const PEEK_LEAN = 0.045;   // deg of lean per px the print is behind the pointer
const PEEK_LEAN_MAX = 7;   // deg

function initEdlPeek(wrap, list, isBlocked) {
  if (!wrap || !list) return null;
  const reduce = prefersReducedMotion();
  const photoOf = new Map(experience.map(item => [item.id, item.photo]));

  const peek = document.createElement('div');
  peek.className = 'edl-peek';
  peek.setAttribute('aria-hidden', 'true');
  // Two stacked prints so a row change can crossfade: the new one fades up over
  // the old, which then drops out of sight underneath
  const prints = [0, 1].map(() => {
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    peek.appendChild(img);
    return img;
  });
  let front = 0;
  wrap.appendChild(peek);

  const target = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  let rotation = 0;
  let shown = false;
  let currentRow = null;
  let preloaded = false;

  function aim(e) {
    const r = wrap.getBoundingClientRect();
    const w = peek.offsetWidth;
    const h = peek.offsetHeight;
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    target.x = px + PEEK_OFFSET + w > r.width ? px - PEEK_OFFSET - w : px + PEEK_OFFSET;
    target.y = gsap.utils.clamp(0, Math.max(0, r.height - h), py - h / 2);
  }

  function tick() {
    const k = reduce ? 1 : 1 - Math.pow(1 - PEEK_FOLLOW, gsap.ticker.deltaRatio());
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    rotation = reduce ? 0 : gsap.utils.clamp(-PEEK_LEAN_MAX, PEEK_LEAN_MAX, (target.x - pos.x) * PEEK_LEAN);
    gsap.set(peek, { x: pos.x, y: pos.y, rotation });
  }

  function show(row) {
    const src = photoOf.get(row.dataset.id);
    if (!src) return hide();
    if (row === currentRow && shown) return;
    currentRow = row;

    if (shown) {
      // Already up: crossfade, quick enough to keep pace with a pointer
      // running down the list
      const next = 1 - front;
      const incoming = prints[next];
      const outgoing = prints[front];
      front = next;
      incoming.src = src;
      gsap.killTweensOf(prints);
      gsap.set(incoming, { zIndex: 1 });
      gsap.set(outgoing, { zIndex: 0 });
      gsap.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration: reduce ? 0 : 0.22, ease: 'power1.out',
        onComplete: () => gsap.set(outgoing, { opacity: 0 }) });
      return;
    }

    shown = true;
    gsap.killTweensOf(prints);
    prints[front].src = src;
    gsap.set(prints[front], { opacity: 1, zIndex: 1 });
    gsap.set(prints[1 - front], { opacity: 0, zIndex: 0 });
    // Arrives where the pointer is, not trailing in from where it last left
    pos.x = target.x;
    pos.y = target.y;
    gsap.ticker.add(tick);
    gsap.killTweensOf(peek, 'clipPath');
    gsap.set(peek, { visibility: 'visible' });
    if (reduce) {
      gsap.set(peek, { clipPath: 'inset(0% 0% 0% 0%)' });
      return;
    }
    // Only the first appearance wipes, top to bottom (Najah), and leaves the
    // same way. expo.out: the print is there almost at once and the last
    // sliver eases in
    gsap.fromTo(peek, { clipPath: 'inset(0% 0% 100% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'expo.out' });
  }

  function hide() {
    currentRow = null;
    if (!shown) return;
    shown = false;
    gsap.killTweensOf(peek, 'clipPath');
    const done = () => {
      gsap.ticker.remove(tick);
      gsap.set(peek, { visibility: 'hidden' });
    };
    if (reduce) {
      gsap.set(peek, { clipPath: 'inset(100% 0% 0% 0%)' });
      done();
      return;
    }
    // Quicker than it came, and pulled down out of sight like the cells' masks
    gsap.to(peek, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.3, ease: 'power2.in', onComplete: done });
  }

  list.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || isBlocked()) return;
    const row = e.target.closest('.edl-row');
    if (!row || row === currentRow) return;
    if (!preloaded) {
      preloaded = true;
      photoOf.forEach(src => { if (src) new Image().src = src; });
    }
    aim(e);
    show(row);
  });
  list.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && shown) aim(e);
  });
  list.addEventListener('pointerleave', hide);

  return { hide };
}

// Click the portrait and the flash fires. A real flash is near-instant on and decays
// fast with a long tail, so it snaps to full in two frames and fades out on expo.out.
// The frame burns out to Alabaster while its glow spills onto the black around it,
// the way a flash lights the room as well as the subject. Clicks during a firing are
// ignored, so it can't flash more than about once a second (WCAG 2.3.1 allows three).
// Off under reduced motion: no label, no flash.
function initFlash(photo) {
  const flash = photo?.querySelector('.slate-flash');
  if (!flash || prefersReducedMotion()) return;
  photo.setAttribute('data-cursor', 'CLICK');
  let firing = null;
  photo.addEventListener('click', () => {
    if (firing?.isActive()) return;
    firing = gsap.timeline()
      .fromTo(flash, { opacity: 0 }, { opacity: 1, duration: 0.03, ease: 'none' })
      .to(flash, { opacity: 0, duration: 0.9, ease: 'expo.out' }, '+=0.04');
  });
}

// Fixed layer created by JS (appended outside the section, like the wipe copy).
// If one already exists from a previous init, replace it.
function fixedLayer(parent, id, html) {
  document.getElementById(id)?.remove();
  const layer = document.createElement('div');
  layer.id = id;
  layer.className = id;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = html;
  parent.appendChild(layer);
  return layer;
}

function createFilmstock(parent) {
  const layer = fixedLayer(parent, 'about-filmstock', '<div class="filmstock-flicker"></div>');
  return {
    setActive(on) {
      layer.classList.toggle('is-active', on);
    },
    setPaused(on) {
      layer.classList.toggle('is-paused', on);
    },
    setClip(clipPath) {
      if (layer.style.clipPath !== clipPath) layer.style.clipPath = clipPath;
    }
  };
}

const LIGHT_NAMES = ['key', 'ember', 'fill'];

// Each light breathes on its own long loop. The periods share no common factor, so
// the three never line up into a visible cycle; the drift lives on an inner element
// so it adds to the per-shot setup instead of fighting it for `transform`.
const LIGHT_DRIFT = {
  key: { x: '6vw', y: '-4vh', scale: 1.06, duration: 23 },
  ember: { x: '-5vw', y: '5vh', scale: 0.94, duration: 31 },
  fill: { x: '4vw', y: '6vh', scale: 1.08, duration: 37 }
};

// The drift tweens in vw/vh (LIGHT_DRIFT), which GSAP keeps as written. Converted
// here by arithmetic: getProperty's own px conversion measures a temporary
// element, a layout per call.
const VIEWPORT_UNIT = { vw: () => window.innerWidth / 100, vh: () => window.innerHeight / 100, px: () => 1 };
function driftPx(el, prop) {
  const raw = String(gsap.getProperty(el, prop, 'native'));
  const unit = raw.match(/[a-z%]+$/)?.[0] || 'px';
  return (parseFloat(raw) || 0) * (VIEWPORT_UNIT[unit]?.() ?? 1);
}

// How much each lamp lights the dust, from its glow's peak alpha in about.css
// (key 20% Dust Grey, ember 26% Brown Red, fill 8% Alabaster)
const LIGHT_DUST_GAIN = { key: 1, ember: 0.9, fill: 0.45 };

// setup = { key: [x, y, scale, opacity], … } with x/y as fractions of the viewport
function lightVars(setup, W, H) {
  const out = {};
  for (const name of LIGHT_NAMES) {
    const [fx, fy, scale, opacity] = setup[name];
    out[name] = { x: fx * W, y: fy * H, scale, opacity };
  }
  return out;
}

function createBackdrop(parent) {
  const layer = fixedLayer(parent, 'about-backdrop', `
    ${LIGHT_NAMES.map(n => `<div class="backdrop-light is-${n}"><div class="backdrop-glow"></div></div>`).join('')}
    <canvas class="about-dust"></canvas>
    <div class="backdrop-grain"></div>
  `);
  layer.style.setProperty('--grain-tile', `url(${grainTileURL()})`);

  const lights = {};
  const drift = [];
  for (const name of LIGHT_NAMES) {
    lights[name] = layer.querySelector(`.is-${name}`);
    const { duration, ...to } = LIGHT_DRIFT[name];
    drift.push(gsap.to(lights[name].firstElementChild, {
      ...to, duration, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true
    }));
  }

  // The dust reads where each lamp is every frame, so the per-shot relight, the
  // drift and the pointer lean all reach it without being told. Worked out from
  // GSAP's transform values, not getBoundingClientRect: the frame ticker has just
  // written those transforms, so a rect read would force a layout every frame.
  // A light's box is centred on its origin (about.css), so its centre is its x/y
  // plus the lean (xPercent of its own size); scale is about the centre. The glow's
  // drift sits inside the light, so the light's scale applies to it too.
  const sizes = {};
  const measureLights = () => LIGHT_NAMES.forEach((name) => { sizes[name] = lights[name].offsetWidth; });
  measureLights();
  window.addEventListener('resize', measureLights);

  const dust = createDust(layer.querySelector('.about-dust'), {
    reduceMotion: prefersReducedMotion(),
    getLights: () => LIGHT_NAMES.map((name) => {
      const light = lights[name];
      const glow = light.firstElementChild;
      const size = sizes[name];
      const get = gsap.getProperty(light);
      const scale = get('scale');
      return {
        x: get('x') + get('xPercent') / 100 * size + driftPx(glow, 'x') * scale,
        y: get('y') + get('yPercent') / 100 * size + driftPx(glow, 'y') * scale,
        r: size / 2 * scale * gsap.getProperty(glow, 'scale'),
        strength: get('opacity') * LIGHT_DUST_GAIN[name],
        warm: name === 'ember'
      };
    })
  });

  let active = false;
  let paused = false;
  const syncDrift = () => drift.forEach(t => (active && !paused && !prefersReducedMotion() ? t.play() : t.pause()));

  return {
    lights,
    dust,

    // About's pause control: the lamps hold where they are and the dust stops
    setPaused(on) {
      paused = on;
      syncDrift();
      dust.setFrozen(on);
    },

    // Rides in under the wipe copy with the same clip, then drops behind the in-flow
    // section once the wipe lands (the copy and the in-flow slate are pixel-identical
    // at p = 1, so the swap can't be seen).
    setWipe(p, clipPath) {
      const on = p > 0;
      if (on !== active) {
        active = on;
        layer.classList.toggle('is-active', on);
        syncDrift();
        dust.setActive(on);
      }
      const wiping = on && p < 1;
      layer.classList.toggle('is-wiping', wiping);
      const clip = wiping ? clipPath : 'none';
      if (layer.style.clipPath !== clip) layer.style.clipPath = clip;
    }
  };
}
