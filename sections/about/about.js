import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { experience, skills } from '../../shared/content/about.js';

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, CustomEase);

export function initAbout(lenis) {
  const section = document.getElementById('about');
  if (!section) return;

  const aboutSlate = section.querySelector('#about-slate');
  const edlList = section.querySelector('.edl-list');
  const skillsCluster = section.querySelector('.skills-cluster');

  // --------------------------------------------------------------------------
  // 1. Populate EDL (Experience) & Split-Wipe Expand Panel (Revision 4)
  // --------------------------------------------------------------------------
  const listContainer = section.querySelector('.edl-list-container');
  const expandPanel = section.querySelector('#edl-expand-panel');
  const topLine = section.querySelector('.edl-split-line.line-top');
  const bottomLine = section.querySelector('.edl-split-line.line-bottom');
  const countEl = section.querySelector('.edl-entry-count');

  if (countEl) {
    countEl.textContent = `ENTRIES: ${String(experience.length).padStart(2, '0')}`;
  }

  let isPanelOpen = false;
  let isAnimating = false;
  let activeRowIndex = -1;
  let activeToggleBtn = null;
  let openTl = null;
  let closeTl = null;
  let activeSplit = null;

  function snapClose() {
    if (!isPanelOpen) return;
    isPanelOpen = false;
    isAnimating = false;
    if (openTl) openTl.kill();
    if (closeTl) closeTl.kill();
    if (activeSplit) {
      activeSplit.revert();
      activeSplit = null;
    }
    if (expandPanel) {
      expandPanel.style.visibility = 'hidden';
      expandPanel.setAttribute('aria-hidden', 'true');
      expandPanel.style.clipPath = 'none';
    }
    if (topLine) gsap.set(topLine, { opacity: 0, y: 0, height: 1, backgroundColor: 'rgba(230, 232, 230, 0.24)' });
    if (bottomLine) gsap.set(bottomLine, { opacity: 0, y: 0, height: 1, backgroundColor: 'rgba(230, 232, 230, 0.24)' });

    if (activeToggleBtn) {
      activeToggleBtn.setAttribute('aria-expanded', 'false');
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
        expandPanel.style.visibility = 'hidden';
        expandPanel.setAttribute('aria-hidden', 'true');
        expandPanel.style.clipPath = 'none';
        gsap.set([topLine, bottomLine], { opacity: 0, height: 1, backgroundColor: 'rgba(230, 232, 230, 0.24)' });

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
  }

  function openExpand(item, index, row) {
    if (isPanelOpen || isAnimating || !listContainer || !expandPanel) return;
    isAnimating = true;
    isPanelOpen = true;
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

    expandPanel.innerHTML = `
      <div class="edl-expand-inner">
        <div class="edl-expand-header" role="button" tabindex="0" aria-label="Close ${item.org} details">
          <span class="edl-marker edl-marker-in" aria-hidden="true">[</span>
          <div class="edl-expand-header-cells" data-cursor="CLOSE">
            <span class="col-org">${item.org}</span>
            <span class="col-time">${timeStr}</span>
            <span class="col-role">${item.role}</span>
          </div>
          ${item.link ? `
            <a class="edl-expand-link" 
               href="${item.link}" 
               target="_blank" 
               rel="noopener noreferrer" 
               data-cursor="OPEN" 
               aria-label="${item.org} link">
              <span>↗</span>
            </a>
          ` : `
            <span class="edl-row-empty" aria-hidden="true"></span>
          `}
          <span class="edl-marker edl-marker-out" aria-hidden="true">]</span>
        </div>
        <div class="edl-expand-body">
          <div class="edl-expand-desc-wrap">
            <p class="edl-expand-desc">${item.description}</p>
          </div>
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

    expandPanel.setAttribute('aria-label', `${item.org} experience details`);
    expandPanel.setAttribute('aria-hidden', 'false');
    expandPanel.style.visibility = 'visible';

    // Top line starts at rowTop as 1px hairline
    gsap.set(topLine, { y: rowTop, opacity: 1, height: 1, backgroundColor: 'rgba(230, 232, 230, 0.24)' });

    // Bottom line takes over from row's red trim line at (rowBottom - 1.5px) with 1.5px height and #A32D29 red
    // It sits at z-index: 10 directly over the row's bottom hairline and red trim line with zero visual jump
    gsap.set(bottomLine, {
      y: rowBottom - 1.5,
      opacity: 1,
      height: 1.5,
      backgroundColor: '#A32D29'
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
        backgroundColor: 'rgba(230, 232, 230, 0.24)',
        duration: bottomDur,
        ease: 'power2.in'
      }, bottomDelay);
      openTl.to(clipState, { bottom: 0, duration: bottomDur, ease: 'power3.inOut', onUpdate: applyClip }, bottomDelay);
    } else {
      gsap.set(bottomLine, { y: H - 1 });
      openTl.to(bottomLine, {
        backgroundColor: 'rgba(230, 232, 230, 0.24)',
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
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isPanelOpen) {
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

      const cellsHtml = `
        <span class="edl-cell-mask col-org">
          <span class="edl-cell-inner">${item.org}</span>
        </span>
        <span class="edl-cell-mask col-time">
          <span class="edl-cell-inner">${timeStr}</span>
        </span>
        <span class="edl-cell-mask col-role">
          <span class="edl-cell-inner">${item.role}</span>
        </span>
      `;

      let actionHtml = '';
      if (item.link) {
        actionHtml = `
          <a class="edl-row-link" 
             href="${item.link}" 
             target="_blank" 
             rel="noopener noreferrer" 
             data-cursor="OPEN" 
             aria-label="${item.org} link">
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

  // --------------------------------------------------------------------------
  // 2. Populate Skills Cubes in 3 Rows (AI / Core / Craft) with GSAP Flip Hover (Revision 5)
  // --------------------------------------------------------------------------
  if (skillsCluster) {
    skillsCluster.innerHTML = `
      <div class="skill-row skill-row-ai" data-group="ai"></div>
      <div class="skill-row skill-row-core" data-group="core"></div>
      <div class="skill-row skill-row-craft" data-group="craft"></div>
    `;

    const aiRowEl = skillsCluster.querySelector('.skill-row-ai');
    const coreRowEl = skillsCluster.querySelector('.skill-row-core');
    const craftRowEl = skillsCluster.querySelector('.skill-row-craft');

    const rowMap = {
      ai: aiRowEl,
      core: coreRowEl,
      craft: craftRowEl
    };

    skills.forEach((skill) => {
      const targetRow = rowMap[skill.group] || coreRowEl;
      const cube = document.createElement('div');
      cube.className = 'skill-cube';
      cube.dataset.skillId = skill.id;

      let visualHtml = '';
      if (skill.icon) {
        visualHtml = `<span class="skill-icon" style="-webkit-mask-image: url('${skill.icon}'); mask-image: url('${skill.icon}');"></span>`;
      } else {
        visualHtml = `<span class="skill-abbr">${skill.abbr || ''}</span>`;
      }

      cube.innerHTML = `
        <div class="skill-cube-inner">
          <div class="skill-cube-content">
            <div class="skill-visual">${visualHtml}</div>
            <span class="skill-name">${skill.name}</span>
          </div>
        </div>
      `;

      targetRow.appendChild(cube);
    });

    // Row-scoped Flip hover that kills the previous Flip to eliminate any glitching/looping
    const activeRowFlips = new Map();
    const allRows = [aiRowEl, coreRowEl, craftRowEl].filter(Boolean);

    allRows.forEach((rowEl) => {
      const cubesInRow = rowEl.querySelectorAll('.skill-cube');

      cubesInRow.forEach((cube) => {
        cube.addEventListener('mouseenter', () => {
          const state = Flip.getState(cubesInRow);

          const runningTween = activeRowFlips.get(rowEl);
          if (runningTween) {
            runningTween.kill();
          }

          cubesInRow.forEach(c => {
            if (c !== cube) c.classList.remove('is-expanded');
          });
          cube.classList.add('is-expanded');

          const tween = Flip.from(state, {
            duration: 0.38,
            ease: 'power3.out',
            absolute: false,
            onComplete: () => {
              if (activeRowFlips.get(rowEl) === tween) {
                activeRowFlips.delete(rowEl);
              }
            }
          });
          activeRowFlips.set(rowEl, tween);
        });

        cube.addEventListener('mouseleave', () => {
          const state = Flip.getState(cubesInRow);

          const runningTween = activeRowFlips.get(rowEl);
          if (runningTween) {
            runningTween.kill();
          }

          cube.classList.remove('is-expanded');

          const tween = Flip.from(state, {
            duration: 0.3,
            ease: 'power2.inOut',
            absolute: false,
            onComplete: () => {
              if (activeRowFlips.get(rowEl) === tween) {
                activeRowFlips.delete(rowEl);
              }
            }
          });
          activeRowFlips.set(rowEl, tween);
        });
      });
    });
  }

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
  // .has-backdrop drops the flat Cod Gray so the lit backdrop shows through; without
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
    const logo = slateClone.querySelector('.about-logo');
    const lead = slateClone.querySelector('.slate-lead-text');

    // autoSplit re-splits the lines after fonts load and on resize; returning the
    // timeline lets SplitText kill the old one, and we restore the wipe's progress.
    SplitText.create(lead, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (split) => {
        const tl = gsap.timeline({ paused: true });
        // The whole frame drifts up into place under the wipe
        tl.fromTo(slateClone, { y: '12vh' }, { y: 0, duration: 1, ease: 'power2.out' }, 0);
        tl.fromTo(logo,
          { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 16 },
          { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.42, ease: 'power3.out' }, 0.1);
        tl.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 0.34, ease: 'power4.out', stagger: 0.07 }, 0.24);
        tl.fromTo(specBits, { yPercent: 110 }, { yPercent: 0, duration: 0.3, ease: 'expo.out', stagger: 0.035 }, 0.48);
        tl.fromTo(headerBits, { yPercent: 110 }, { yPercent: 0, duration: 0.26, ease: 'back.out(1.4)', stagger: 0.08 }, 0.66);
        tl.progress(wipeProgress);
        slateReveal = tl;
        return tl;
      }
    });
  }

  function setWipe(p) {
    wipeProgress = p;
    if (slateReveal) slateReveal.progress(p);

    // visibility (not display) so the copy keeps its layout and SplitText can measure it
    const visible = p > 0 && p < 1;
    const visibility = visible ? 'visible' : 'hidden';
    if (cutSlate.style.visibility !== visibility) {
      cutSlate.style.visibility = visibility;
      wipeEdge.style.visibility = visibility;
    }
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
  // 4. Shots, Stops, Travelling Viewfinder Frame & Timecode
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
    { el: aboutSlate, frame: textOf('.slate-intro-col'), label: 'TAKE 01 // SLATE',
      // key high behind the logo, ember banked low right, all a touch dim
      light: { key: [0.2, 0.18, 1, 0.8], ember: [0.88, 0.95, 0.8, 0.5], fill: [0.62, 0.08, 0.8, 0.3] } },
    { el: q('.scene-1'), centre: true, frame: textOf('.scene-1'), label: 'SC 01 // INDIA', ease: 'power2.inOut',  // reframe
      // warm: the ember swells up into the frame
      light: { key: [0.08, 0.1, 0.9, 0.45], ember: [0.7, 0.62, 1.25, 1], fill: [0.35, 0.92, 0.8, 0.25] } },
    { el: q('.scene-2'), centre: true, frame: textOf('.scene-2'), label: 'SC 02 // UK', ease: 'power3.out',  // cut on action
      // cool: the ember sinks out, the grey key takes over
      light: { key: [0.76, 0.3, 1.15, 1], ember: [1.05, 1.05, 0.7, 0.3], fill: [0.2, 0.7, 0.9, 0.4] } },
    { el: q('.scene-3'), centre: true, frame: textOf('.scene-3'), label: 'SC 03 // THE CUT', ease: 'expo.out',
      // both lights meet behind the text
      light: { key: [0.44, 0.36, 1, 0.8], ember: [0.58, 0.62, 1, 0.8], fill: [0.5, 0.08, 0.7, 0.3] } },
    { el: q('#about-edl'), frame: () => boxBounds([q('.edl-table-wrap')]), label: `EXPERIENCE // ${String(experience.length).padStart(2, '0')} ENTRIES`, ease: 'power2.inOut',  // logging
      // pulled back and low so the mono columns read cleanly
      light: { key: [0.5, 1.08, 1.2, 0.45], ember: [0.08, 1.1, 0.9, 0.35], fill: [0.92, -0.05, 0.8, 0.2] } },
    { el: q('#about-skills'), frame: () => boxBounds([q('.skills-cluster')]), label: 'BIN // TOOLKIT', ease: 'back.out(1.2)',  // into the bin
      // one soft pool under the cluster
      light: { key: [0.5, 0.52, 0.7, 0.7], ember: [0.5, 0.6, 0.55, 0.6], fill: [0.5, 0.45, 0.5, 0.2] } },
    { el: q('#about-tagline'), frame: textOf('.tagline-editorial'), label: 'MASTER // 2.39:1', ease: 'power3.in',  // letterbox
      // fading out with the picture; a heavy ease-in like the letterbox itself
      lightEase: 'power3.in',
      light: { key: [0.5, 0.5, 0.6, 0.1], ember: [0.5, 0.55, 0.5, 0.18], fill: [0.5, 0.5, 0.4, 0] } }
  ];

  // stops[0] = where the contact runway's pin ends (#about's top at the viewport
  // bottom, measured from About's side); stops[1..] = one per shot.
  let stops = [];
  let frameActiveY = Infinity;

  const existingVf = document.getElementById('about-viewfinder');
  if (existingVf) existingVf.remove();

  const vf = document.createElement('div');
  vf.id = 'about-viewfinder';
  vf.className = 'about-viewfinder';
  vf.setAttribute('aria-hidden', 'true');

  vf.innerHTML = `
    <div class="viewfinder-header">
      <div class="viewfinder-status">
        <span class="viewfinder-rec-dot"></span>
        <span class="viewfinder-rec-text">REC</span>
      </div>
      <div class="viewfinder-timecode">
        <span class="tc-val">00:00:00:00</span>
      </div>
      <div class="viewfinder-fps">24 FPS</div>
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

    <div class="viewfinder-footer">
      <span class="viewfinder-aspect">2.39 : 1 CINE</span>
      <span class="viewfinder-target-name">TAKE 01 // LOGO</span>
    </div>
  `;

  app.appendChild(vf);

  const tcVal = vf.querySelector('.tc-val');
  const targetLabelEl = vf.querySelector('.viewfinder-target-name');
  const inFlowTc = section.querySelector('.slate-tc');
  const cutTc = cutSlate.querySelector('.slate-tc');

  // Timecode calculation (00:03:24:18 at 24 FPS)
  const TOTAL_FRAMES = 4914;
  function updateTimecode(progress) {
    const clamped = Math.min(1, Math.max(0, progress));
    const currentFrame = Math.floor(clamped * TOTAL_FRAMES);

    const ff = currentFrame % 24;
    const totalSec = Math.floor(currentFrame / 24);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60);
    const hh = Math.floor(mm / 60);

    const tcStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;

    if (tcVal) tcVal.textContent = tcStr;
    if (inFlowTc) inFlowTc.textContent = tcStr;
    if (cutTc) cutTc.textContent = tcStr;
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

  const frameState = { x: 0, y: 0, w: 320, h: 240, label: 'TAKE 01 // SLATE' };
  let frameTl = null;
  let lightTl = null;
  let frameProgress = 0;

  // Backdrop pointer lean (percent of each light's own size), set once per tick
  const reduceMotion = prefersReducedMotion();
  let leanX = 0;
  let leanY = 0;
  const setKeyLeanX = gsap.quickSetter(backdrop.lights.key, 'xPercent');
  const setKeyLeanY = gsap.quickSetter(backdrop.lights.key, 'yPercent');
  const setEmberLeanX = gsap.quickSetter(backdrop.lights.ember, 'xPercent');
  const setEmberLeanY = gsap.quickSetter(backdrop.lights.ember, 'yPercent');
  const FRAME_PAD = 28;

  function applyFrame() {
    gsap.set(vf, {
      x: frameState.x + driftX,
      y: frameState.y + driftY,
      width: frameState.w,
      height: frameState.h
    });
    if (targetLabelEl && targetLabelEl.textContent !== frameState.label) {
      targetLabelEl.textContent = frameState.label;
    }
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
  // Numbers only: GSAP interpolates digits inside strings, so the label is set
  // separately from the nearest stop instead of being tweened.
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
    const rects = shots.map(shot => shot.frame());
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

    const targets = shots.map((shot, i) => frameAround(rects[i], stops[i + 1]));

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
  }
  measureLayout();
  ScrollTrigger.addEventListener('refresh', measureLayout);
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

  // Normalise lerps with deltaRatio so frame rate differences don't affect feel
  gsap.ticker.add(() => {
    if (!stops.length) return;
    const dt = gsap.ticker.deltaRatio();
    const y = scrollY();

    vf.classList.toggle('is-active', y >= frameActiveY);

    // The frame trails the scroll slightly, like an operator catching the shot
    const targetProgress = gsap.utils.clamp(0, 1, (y - stops[0]) / (stops[stops.length - 1] - stops[0]));
    frameProgress += (targetProgress - frameProgress) * (1 - Math.pow(1 - 0.14, dt));
    frameTl.progress(frameProgress);
    lightTl.progress(frameProgress);
    updateTimecode(frameProgress);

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

    let shotIndex = 0;
    for (let i = 1; i < shots.length; i++) {
      if (Math.abs(stops[i + 1] - y) < Math.abs(stops[shotIndex + 1] - y)) shotIndex = i;
    }
    frameState.label = shots[shotIndex].label;

    if (!vf.classList.contains('is-active')) return;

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
  // 7. 3 → 4 Into the Bin: Skills Cubes Centre-Out Drop-In (Revision 5)
  // --------------------------------------------------------------------------
  const skillCubes = skillsCluster ? [...skillsCluster.querySelectorAll('.skill-cube')] : [];
  if (skillCubes.length > 0 && skillsCluster) {
    const innerWrappers = skillCubes.map(c => c.querySelector('.skill-cube-inner')).filter(Boolean);
    gsap.set(innerWrappers, { y: -36, opacity: 0, scale: 0.85 });

    ScrollTrigger.create({
      trigger: section.querySelector('#about-skills'),
      start: 'top 75%',
      once: true,
      onEnter: () => {
        const coreRow = skillsCluster.querySelector('.skill-row-core');
        const aiRow = skillsCluster.querySelector('.skill-row-ai');
        const craftRow = skillsCluster.querySelector('.skill-row-craft');

        const coreInners = coreRow ? [...coreRow.querySelectorAll('.skill-cube-inner')] : [];
        const aiInners = aiRow ? [...aiRow.querySelectorAll('.skill-cube-inner')] : [];
        const craftInners = craftRow ? [...craftRow.querySelectorAll('.skill-cube-inner')] : [];

        const tl = gsap.timeline();

        // 1. Core row first, from middle cube outward
        coreInners.forEach((inner, i) => {
          const dist = Math.abs(i - (coreInners.length - 1) / 2);
          const delay = dist * 0.055;
          tl.to(inner, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.52,
            ease: 'back.out(1.5)'
          }, delay);
        });

        // 2. AI and Craft rows together, staggered from center outward
        const outerStart = 0.12;
        aiInners.forEach((inner, i) => {
          const dist = Math.abs(i - (aiInners.length - 1) / 2);
          const delay = outerStart + dist * 0.045;
          tl.to(inner, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: 'back.out(1.4)'
          }, delay);
        });

        craftInners.forEach((inner, i) => {
          const dist = Math.abs(i - (craftInners.length - 1) / 2);
          const delay = outerStart + dist * 0.045;
          tl.to(inner, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: 'back.out(1.4)'
          }, delay);
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 8. 4 → 5 Cinema Widescreen Tagline & Fade Out (Closing wipe removed)
  // --------------------------------------------------------------------------
  const cinemaLetterbox = section.querySelector('.cinema-letterbox');
  const barTop = section.querySelector('.letterbox-bar.bar-top');
  const barBottom = section.querySelector('.letterbox-bar.bar-bottom');
  const fadeoutFooter = section.querySelector('.about-fadeout-footer');

  if (cinemaLetterbox && barTop && barBottom) {
    const letterboxTl = gsap.timeline({
      scrollTrigger: {
        trigger: cinemaLetterbox,
        start: 'top 65%',
        end: 'bottom bottom',
        scrub: 1.0,
        invalidateOnRefresh: true,
      }
    });

    // 1. Matte bars frame tagline in 2.39:1 widescreen band (stays open; closing wipe removed)
    letterboxTl.to([barTop, barBottom], {
      height: '10vh',
      ease: 'power2.out',
      duration: 1.5
    });

    if (fadeoutFooter) {
      letterboxTl.fromTo(fadeoutFooter,
        { opacity: 0.4 },
        { opacity: 1, duration: 1.0, ease: 'power2.out' },
        '-=0.8'
      );
    }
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
  const MAX_BLUR = 12;         // px stdDeviation at peak velocity
  const BLUR_PER_PX = 0.22;    // blur per px/frame of scroll velocity

  let stepping = false;
  let blurring = false;
  let overlayOpen = false;
  let gestureSpent = false;
  let lastWheelAt = 0;
  let finishTimer = null;

  window.addEventListener('viewAllStateChange', (e) => { overlayOpen = e.detail.isOpen; });
  window.addEventListener('detailStateChange', (e) => { overlayOpen = e.detail.isOpen; });

  const lastStop = () => stops[stops.length - 1];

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
    const edlShotIdx = shots.findIndex(s => s.el === q('#about-edl'));
    const edlStopIndex = edlShotIdx >= 0 ? edlShotIdx + 1 : -1;
    if (nearestStop(scrollY()) !== edlStopIndex) {
      snapClose();
    }
  }

  function goToStop(index) {
    if (!lenis || index < 0 || index >= stops.length) return;
    const y = scrollY();
    const target = stops[index];
    const from = nearestStop(y);

    let move = STEP;
    if (Math.abs(target - y) > window.innerHeight * 1.5) move = LONG_JUMP;
    else if (index === 0 || (from === 0 && index === 1)) move = WIPE;

    stepping = true;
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

    if (!stepping && !inLockZone(scrollY(), dir)) {
      gestureSpent = false;
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (stepping || (gestureSpent && sinceLast < GESTURE_GAP_MS)) return;
    gestureSpent = true;
    step(dir);
  }, { capture: true, passive: false });

  const KEY_DIR = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
  window.addEventListener('keydown', (e) => {
    let dir = KEY_DIR[e.key];
    if (!dir || overlayOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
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
    const edlShotIdx = shots.findIndex(s => s.el === q('#about-edl'));
    const edlStopIndex = edlShotIdx >= 0 ? edlShotIdx + 1 : -1;
    if (i !== edlStopIndex) {
      snapClose();
    }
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
// The backdrop is three huge soft lights (key, ember, fill) on Cod Gray with a fine
// static grain, sitting *behind* the text. Each shot has its own lighting setup
// (see `light` on the shots in section 4), scrubbed by the same smoothed progress as
// the frame. The flicker is a separate veil *over* the picture, like uneven exposure.
// Only transform and opacity animate on either layer, so both stay on the compositor.
const GRAIN_TILE_PX = 256;

// One tile of black/white specks with random alpha; the layer's own opacity sets the
// strength. Mixed signs keep it neutral: it breaks up banding in the gradient
// without washing it grey.
function grainTileURL() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRAIN_TILE_PX;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(GRAIN_TILE_PX, GRAIN_TILE_PX);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    const c = v > 0.5 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
    img.data[i + 3] = Math.abs(v - 0.5) * 2 * 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  let active = false;

  return {
    lights,

    // Rides in under the wipe copy with the same clip, then drops behind the in-flow
    // section once the wipe lands (the copy and the in-flow slate are pixel-identical
    // at p = 1, so the swap can't be seen).
    setWipe(p, clipPath) {
      const on = p > 0;
      if (on !== active) {
        active = on;
        layer.classList.toggle('is-active', on);
        drift.forEach(t => (on && !prefersReducedMotion() ? t.play() : t.pause()));
      }
      const wiping = on && p < 1;
      layer.classList.toggle('is-wiping', wiping);
      const clip = wiping ? clipPath : 'none';
      if (layer.style.clipPath !== clip) layer.style.clipPath = clip;
    }
  };
}
