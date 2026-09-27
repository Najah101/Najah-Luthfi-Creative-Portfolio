import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { experience, skills } from '../../shared/content/about.js';

gsap.registerPlugin(ScrollTrigger, Flip);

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
  // 3. Hard Cut: Contact Runway → Part 1 Slate (0ms, no tween)
  // --------------------------------------------------------------------------
  let cutSlate = null;
  if (aboutSlate) {
    const existingCutSlate = document.getElementById('about-cut-slate');
    if (existingCutSlate) existingCutSlate.remove();

    cutSlate = document.createElement('div');
    cutSlate.id = 'about-cut-slate';
    cutSlate.className = 'about-cut-slate';
    cutSlate.setAttribute('aria-hidden', 'true');

    // Clone the in-flow slate to ensure 100% identical dimensions & sub-pixel alignment
    const slateClone = aboutSlate.cloneNode(true);
    slateClone.removeAttribute('id');
    slateClone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    cutSlate.appendChild(slateClone);

    const app = document.getElementById('app') || document.body;
    app.appendChild(cutSlate);

    // Hard cut ScrollTrigger:
    // When section enters bottom of viewport ('top bottom'), cutSlate instantly replaces
    // the Alabaster contact section. It stays fixed for 100vh until section reaches 'top top',
    // at which point cutSlate hides and hands over seamlessly to the identical in-flow slate.
    const cutTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'top top',
      invalidateOnRefresh: true,
      onEnter: () => {
        gsap.set(cutSlate, { display: 'flex', pointerEvents: 'auto' });
      },
      onLeave: () => {
        gsap.set(cutSlate, { display: 'none', pointerEvents: 'none' });
      },
      onEnterBack: () => {
        gsap.set(cutSlate, { display: 'flex', pointerEvents: 'auto' });
      },
      onLeaveBack: () => {
        gsap.set(cutSlate, { display: 'none', pointerEvents: 'none' });
      },
      onUpdate: (self) => {
        if (self.progress > 0 && self.progress < 1) {
          if (cutSlate.style.display !== 'flex') {
            gsap.set(cutSlate, { display: 'flex', pointerEvents: 'auto' });
          }
        } else {
          if (cutSlate.style.display !== 'none') {
            gsap.set(cutSlate, { display: 'none', pointerEvents: 'none' });
          }
        }
      }
    });

    // Sync initial state
    if (cutTrigger.progress > 0 && cutTrigger.progress < 1) {
      gsap.set(cutSlate, { display: 'flex', pointerEvents: 'auto' });
    } else {
      gsap.set(cutSlate, { display: 'none', pointerEvents: 'none' });
    }
  }

  // --------------------------------------------------------------------------
  // 4. Travelling Viewfinder Frame & Timecode Scrubbing
  // --------------------------------------------------------------------------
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

  const app = document.getElementById('app') || document.body;
  app.appendChild(vf);

  const tcVal = vf.querySelector('.tc-val');
  const targetLabelEl = vf.querySelector('.viewfinder-target-name');
  const inFlowTc = section.querySelector('.slate-tc');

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
    const cutTc = document.querySelector('#about-cut-slate .slate-tc');
    if (cutTc) cutTc.textContent = tcStr;
  }

  // Handheld camera operator drift toward mouse pointer
  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let driftX = 0;
  let driftY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  const frameState = { x: 0, y: 0, w: 320, h: 240, label: 'TAKE 01 // LOGO' };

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

  // Normalise lerp with deltaRatio so frame rate differences don't affect feel
  gsap.ticker.add(() => {
    if (!vf.classList.contains('is-active')) return;

    const targetDriftX = (mouseX / window.innerWidth - 0.5) * 12;
    const targetDriftY = (mouseY / window.innerHeight - 0.5) * 8;

    const dt = gsap.ticker.deltaRatio();
    const factor = 1 - Math.pow(1 - 0.06, dt);

    driftX += (targetDriftX - driftX) * factor;
    driftY += (targetDriftY - driftY) * factor;

    applyFrame();
  });

  let frameTl = null;

  function measureAndBuildTimeline() {
    if (frameTl) {
      if (frameTl.scrollTrigger) frameTl.scrollTrigger.kill();
      frameTl.kill();
    }

    const W = window.innerWidth;
    const H = window.innerHeight;

    const logoEl = section.querySelector('.about-logo');
    const scene1El = section.querySelector('.scene-1');
    const scene2El = section.querySelector('.scene-2');
    const scene3El = section.querySelector('.scene-3');
    const edlEl = section.querySelector('.edl-table-wrap');
    const skillsEl = section.querySelector('.skills-cluster');

    const getBounds = (el, fallbackW, fallbackH) => {
      if (!el) return { left: (W - fallbackW) * 0.5, width: fallbackW, height: fallbackH };
      const r = el.getBoundingClientRect();
      return { left: r.left, width: r.width, height: r.height };
    };

    const logoB = getBounds(logoEl, 440, 240);
    const s1B = getBounds(scene1El, 600, 220);
    const s2B = getBounds(scene2El, 560, 220);
    const s3B = getBounds(scene3El, 580, 220);
    const edlB = getBounds(edlEl, 1080, 360);
    const skillsB = getBounds(skillsEl, 1100, 380);

    const pad = 28;

    const targets = {
      logo: {
        x: Math.max(16, logoB.left - pad),
        y: Math.max(16, (H - logoB.height) * 0.5),
        w: Math.min(W - 32, logoB.width + pad * 2),
        h: Math.min(H - 32, logoB.height + pad * 2),
        label: 'TAKE 01 // LOGO'
      },
      scene1: {
        x: Math.max(16, s1B.left - pad),
        y: Math.max(16, (H - s1B.height) * 0.5 - 10),
        w: Math.min(W - 32, s1B.width + pad * 2),
        h: Math.min(H - 32, s1B.height + pad * 2),
        label: 'SC 01 // INDIA'
      },
      scene2: {
        x: Math.max(16, s2B.left - pad),
        y: Math.max(16, (H - s2B.height) * 0.5 - 10),
        w: Math.min(W - 32, s2B.width + pad * 2),
        h: Math.min(H - 32, s2B.height + pad * 2),
        label: 'SC 02 // UK'
      },
      scene3: {
        x: Math.max(16, s3B.left - pad),
        y: Math.max(16, (H - s3B.height) * 0.5 - 10),
        w: Math.min(W - 32, s3B.width + pad * 2),
        h: Math.min(H - 32, s3B.height + pad * 2),
        label: 'SC 03 // THE CUT'
      },
      edl: {
        x: Math.max(16, edlB.left - pad),
        y: Math.max(16, (H - edlB.height) * 0.5 - 10),
        w: Math.min(W - 32, edlB.width + pad * 2),
        h: Math.min(H - 32, edlB.height + pad * 2),
        label: 'EDL // 4-EVENT CMX'
      },
      skills: {
        x: Math.max(16, skillsB.left - pad),
        y: Math.max(16, (H - skillsB.height) * 0.5 - 10),
        w: Math.min(W - 32, skillsB.width + pad * 2),
        h: Math.min(H - 32, skillsB.height + pad * 2),
        label: 'BIN // TOOLKIT'
      },
      letterbox: {
        x: 32,
        y: Math.max(16, (H - Math.min(H * 0.7, (W - 64) / 2.39)) * 0.5),
        w: W - 64,
        h: Math.min(H * 0.7, (W - 64) / 2.39),
        label: 'MASTER // 2.39:1'
      }
    };

    Object.assign(frameState, targets.logo);
    applyFrame();

    frameTl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.8,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          if (self.isActive) {
            vf.classList.add('is-active');
          } else {
            vf.classList.remove('is-active');
          }
        },
        onUpdate: (self) => {
          updateTimecode(self.progress);
          applyFrame();
        }
      }
    });

    // 1. Hold on Logo during slate (100vh)
    frameTl.to(frameState, { duration: 1.4 });

    // 2. 1 → 2 Reframe: lets go of logo, tightens onto SC 01 (slow ease-in-out)
    frameTl.to(frameState, {
      ...targets.scene1,
      duration: 0.8,
      ease: 'power2.inOut'
    });

    // 3. Between scenes: SC 01 → SC 02 (sharp ease-out)
    frameTl.to(frameState, {
      ...targets.scene2,
      duration: 0.8,
      ease: 'power3.out'
    });

    // 4. Between scenes: SC 02 → SC 03 (sharp ease-out)
    frameTl.to(frameState, {
      ...targets.scene3,
      duration: 0.8,
      ease: 'power3.out'
    });

    // 5. 2 → 3 Logging: widens around EDL (100vh)
    frameTl.to(frameState, {
      ...targets.edl,
      duration: 1.6,
      ease: 'power2.inOut'
    });

    // 6. 3 → 4 Into the bin: collapses around cluster (100vh, light overshoot)
    frameTl.to(frameState, {
      ...targets.skills,
      duration: 1.5,
      ease: 'back.out(1.2)'
    });

    // 7. 4 → 5 Letterbox → fade out (100vh, heavy ease-in, slowest move)
    frameTl.to(frameState, {
      ...targets.letterbox,
      duration: 1.6,
      ease: 'power3.in'
    });
  }

  measureAndBuildTimeline();

  window.addEventListener('resize', measureAndBuildTimeline);
  if (document.fonts) {
    document.fonts.ready.then(() => {
      measureAndBuildTimeline();
      ScrollTrigger.refresh();
    });
  }

  // --------------------------------------------------------------------------
  // 5. Scene-by-Scene Mask-Box Slide Up (Standard Text Animation)
  // --------------------------------------------------------------------------
  const sceneItems = section.querySelectorAll('.scene-item');
  sceneItems.forEach((item) => {
    const maskContents = item.querySelectorAll('.mask-box > *');
    if (!maskContents.length) return;

    ScrollTrigger.create({
      trigger: item,
      start: 'top 80%',
      onEnter: () => {
        gsap.to(maskContents, {
          y: '0%',
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          overwrite: 'auto'
        });
      }
      // Stays revealed; no onLeaveBack cutting opacity to 0 on scroll up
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
  // 9. Anchor Navigation into About Section
  // --------------------------------------------------------------------------
  document.querySelectorAll('a[href="#about"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(section, { duration: 1.8 });
      } else {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}
