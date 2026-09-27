import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { experience, skills } from '../../shared/content/about.js';

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, CustomEase);

// SVG line glyphs in currentColor for skills with null abbr (GEMINI.md contract)
const SKILL_ICONS = {
  'colour-grading': `
    <svg class="skill-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-label="Colour Grading Vectorscope">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2 2" />
      <line x1="3" y1="12" x2="21" y2="12" stroke-dasharray="2 2" />
      <rect x="9.5" y="9.5" width="5" height="5" transform="rotate(45 12 12)" />
    </svg>
  `,
  'sound-design': `
    <svg class="skill-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-label="Sound Design Waveform">
      <line x1="3" y1="12" x2="3" y2="12" stroke-width="2" />
      <line x1="6" y1="8" x2="6" y2="16" />
      <line x1="9" y1="5" x2="9" y2="19" />
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="15" y1="6" x2="15" y2="18" />
      <line x1="18" y1="9" x2="18" y2="15" />
      <line x1="21" y1="12" x2="21" y2="12" stroke-width="2" />
    </svg>
  `
};

export function initAbout(lenis) {
  const section = document.getElementById('about');
  if (!section) return;

  const aboutSlate = section.querySelector('#about-slate');
  const edlList = section.querySelector('.edl-list');
  const skillsCluster = section.querySelector('.skills-cluster');

  // --------------------------------------------------------------------------
  // 1. Populate EDL (Edit Decision List) from experience data
  // --------------------------------------------------------------------------
  if (edlList) {
    edlList.innerHTML = '';
    experience.forEach((item, index) => {
      const row = document.createElement('li');
      row.className = 'edl-row';

      const eventNum = String(index + 1).padStart(3, '0');
      const timeStr = `${item.start} → ${item.end ? item.end : 'NOW'}`;

      const innerContent = `
        <span class="edl-marker edl-marker-in" aria-hidden="true">[</span>
        <span class="edl-col col-num">${eventNum}</span>
        <span class="edl-col col-org">${item.org}</span>
        <span class="edl-col col-time">${timeStr}</span>
        <span class="edl-col col-role">${item.role}</span>
        <span class="edl-col col-action">${item.link ? '↗' : ''}</span>
        <span class="edl-marker edl-marker-out" aria-hidden="true">]</span>
      `;

      if (item.link) {
        const link = document.createElement('a');
        link.className = 'edl-row-inner edl-row-link';
        link.href = item.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.dataset.cursor = 'OPEN';
        link.innerHTML = innerContent;
        row.appendChild(link);
      } else {
        const div = document.createElement('div');
        div.className = 'edl-row-inner';
        div.innerHTML = innerContent;
        row.appendChild(div);
      }

      // Red draw line for logging animation (scaleX per LEARNED)
      const drawLine = document.createElement('div');
      drawLine.className = 'edl-draw-line';
      row.appendChild(drawLine);

      edlList.appendChild(row);
    });
  }

  // --------------------------------------------------------------------------
  // 2. Populate Skills Cluster from skills data (with GSAP Flip hover)
  // --------------------------------------------------------------------------
  if (skillsCluster) {
    skillsCluster.innerHTML = '';
    skills.forEach((skill) => {
      const tile = document.createElement('div');
      tile.className = 'skill-tile';
      tile.dataset.skillId = skill.id;

      let visualHtml = '';
      if (skill.abbr) {
        visualHtml = `<span class="skill-abbr">${skill.abbr}</span>`;
      } else if (skill.icon && SKILL_ICONS[skill.icon]) {
        visualHtml = SKILL_ICONS[skill.icon];
      }

      tile.innerHTML = `
        <div class="skill-tile-content">
          <div class="skill-visual">${visualHtml}</div>
          <span class="skill-name">${skill.name}</span>
        </div>
      `;

      // Flip expansion on hover pushing neighbours aside (LEARNED: don't set width on Flip items)
      tile.addEventListener('mouseenter', () => {
        const allTiles = skillsCluster.querySelectorAll('.skill-tile');
        const state = Flip.getState(allTiles);
        tile.classList.add('is-expanded');
        Flip.from(state, {
          duration: 0.38,
          ease: 'power3.out',
          absolute: false
        });
      });

      tile.addEventListener('mouseleave', () => {
        const allTiles = skillsCluster.querySelectorAll('.skill-tile');
        const state = Flip.getState(allTiles);
        tile.classList.remove('is-expanded');
        Flip.from(state, {
          duration: 0.32,
          ease: 'power3.out',
          absolute: false
        });
      });

      skillsCluster.appendChild(tile);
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
    if (!visible) return;

    const left = 1 - Math.pow(1 - p, 1.3);  // trails: barely ahead of the scroll
    const right = 1 - Math.pow(1 - p, 3.2); // leads: the gap between the two is the tilt
    const yL = ((1 - left) * 100).toFixed(3);
    const yR = ((1 - right) * 100).toFixed(3);
    cutSlate.style.clipPath = `polygon(0 ${yL}%, 100% ${yR}%, 100% 100%, 0 100%)`;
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
  const q = (sel) => section.querySelector(sel);
  const textOf = (sel) => () => textBounds(q(sel));
  const shots = [
    { el: aboutSlate, frame: textOf('.slate-intro-col'), label: 'TAKE 01 // SLATE' },
    { el: q('.scene-1'), centre: true, frame: textOf('.scene-1'), label: 'SC 01 // INDIA', ease: 'power2.inOut' },  // reframe
    { el: q('.scene-2'), centre: true, frame: textOf('.scene-2'), label: 'SC 02 // UK', ease: 'power3.out' },       // cut on action
    { el: q('.scene-3'), centre: true, frame: textOf('.scene-3'), label: 'SC 03 // THE CUT', ease: 'expo.out' },
    { el: q('#about-edl'), frame: () => boxBounds([q('.edl-table-wrap')]), label: 'EDL // 4-EVENT CMX', ease: 'power2.inOut' },  // logging
    { el: q('#about-skills'), frame: () => boxBounds(section.querySelectorAll('.skill-tile')), label: 'BIN // TOOLKIT', ease: 'back.out(1.2)' },  // into the bin
    { el: q('#about-tagline'), frame: textOf('.tagline-editorial'), label: 'MASTER // 2.39:1', ease: 'power3.in' }  // letterbox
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
  let frameProgress = 0;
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
    updateTimecode(frameProgress);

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
  // 6. 2 → 3 Logging: EDL Red Draw Lines and Text Reveal
  // --------------------------------------------------------------------------
  const edlRows = edlList ? edlList.querySelectorAll('.edl-row') : [];
  if (edlRows.length > 0 && edlList) {
    ScrollTrigger.create({
      trigger: edlList,
      start: 'top 75%',
      onEnter: () => {
        edlRows.forEach((row, i) => {
          const line = row.querySelector('.edl-draw-line');
          const inner = row.querySelector('.edl-row-inner');
          const delay = i * 0.16;

          // Line ~0.6 s linear (PLAN.md)
          if (line) {
            gsap.fromTo(line,
              { scaleX: 0 },
              { scaleX: 1, duration: 0.6, ease: 'none', delay, overwrite: 'auto' }
            );
          }

          // Text ~0.3 s (PLAN.md)
          if (inner) {
            gsap.fromTo(inner,
              { opacity: 0, y: 6 },
              { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', delay: delay + 0.35, overwrite: 'auto' }
            );
          }
        });
      },
      onLeaveBack: () => {
        edlRows.forEach((row) => {
          const line = row.querySelector('.edl-draw-line');
          const inner = row.querySelector('.edl-row-inner');
          if (line) gsap.set(line, { scaleX: 0 });
          if (inner) gsap.set(inner, { opacity: 0, y: 6 });
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 7. 3 → 4 Into the Bin: Skills Cluster Slide Up
  // --------------------------------------------------------------------------
  const skillTiles = skillsCluster ? skillsCluster.querySelectorAll('.skill-tile') : [];
  if (skillTiles.length > 0 && skillsCluster) {
    ScrollTrigger.create({
      trigger: skillsCluster,
      start: 'top 75%',
      onEnter: () => {
        gsap.fromTo(skillTiles,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            stagger: 0.04,
            overwrite: 'auto'
          }
        );
      }
      // Stays revealed; no onLeaveBack cutting opacity to 0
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
