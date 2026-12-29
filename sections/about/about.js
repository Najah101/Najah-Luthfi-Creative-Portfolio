import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { skills, skillAreas } from '../../shared/content/about.js';
import { createSkillsGraph } from './skills-graph.js';
import { initSkillsList } from './skills-list.js';
import { createLiquidLogo } from './liquid-logo.js';
import { initExperienceLog } from './experience-log.js';
import { initSlateWipe, wipeProgressAtRightEdge } from './slate-wipe.js';
import { initSlatePhoto } from './slate-photo.js';
import { createViewfinder } from './viewfinder.js';
import { textBounds, boxBounds } from './content-bounds.js';
import { initClosing } from './closing.js';
import { initStepper } from './stepper.js';
import { initPrivacySheet } from './privacy-sheet.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

// About's conductor: builds each part through its module, holds the shot list,
// measures the stops on every refresh and wires the modules to each other.
export function initAbout(lenis) {
  const section = document.getElementById('about');
  if (!section) return;

  const aboutSlate = section.querySelector('#about-slate');
  const skillsStage = section.querySelector('.skills-graph-stage');
  const reduceMotion = prefersReducedMotion();
  const app = document.getElementById('app') || document.body;
  const q = (sel) => section.querySelector(sel);
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  // The liquid logo is added before the wipe clones the slate, so this copy keeps
  // the one pair of videos and the clone's are dropped (liquid-logo.js).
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

  // Experience: EDL rows, split-wipe expand panel, hover photo (Revision 4)
  const experienceLog = initExperienceLog(section, { reduceMotion });

  // Skills Knowledge Graph (Revision 7): built here, grown in further down.
  // The mobile layout has a list in its place, which needs nothing more from here
  if (skillsStage && isMobileLayout()) initSkillsList(skillsStage, { skills, areas: skillAreas });
  const skillsGraph = skillsStage && !isMobileLayout()
    ? createSkillsGraph(skillsStage, { skills, areas: skillAreas, reduceMotion })
    : null;
  const skillsCount = section.querySelector('.skills-count');
  if (skillsGraph && skillsCount) skillsCount.textContent = skillsGraph.countText;

  // Angled wipe from the contact runway onto the slate; it creates the backdrop and
  // filmstock it clips
  const { filmstock, backdrop, progress: wipeProgress } = initSlateWipe({ section, app, aboutSlate, liquidLogo });

  // After the wipe has copied the slate, so the copy carries neither label nor click
  initSlatePhoto(aboutSlate?.querySelector('.slate-photo'));

  // --------------------------------------------------------------------------
  // Shots & Stops
  // --------------------------------------------------------------------------
  // A shot is one place the stepper lands and what the frame hugs there. Panel shots
  // land with the panel's top at the top of the viewport; the three story paragraphs
  // share one tall part and land with each paragraph as close to the vertical
  // centre as the part allows.
  // `frame` returns the content's untransformed rect in viewport coordinates: text
  // shots hug the actual glyph lines, box shots hug the listed elements.
  // Each shot's ease is the frame's move *into* that shot.
  // `light` is the backdrop's lighting setup at that shot (film-light.js): per light
  // [x, y, scale, opacity], x/y as fractions of the viewport (centre of the light).
  // `lightEase` is the relight *into* that shot; default is a lamp being walked over.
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
  // The EDL's index in stops (stops[0] is the runway's end, so shot i is stop i + 1)
  const edlShot = shots.findIndex(s => s.el === q('#about-edl'));
  const EDL_STOP = edlShot >= 0 ? edlShot + 1 : -1;

  const viewfinder = createViewfinder({
    app, section, backdrop, reduceMotion,
    getScrollY: scrollY,
    getWipeProgress: wipeProgress,
    // REC: everything that moves on its own holds
    onPause: (paused) => {
      liquidLogo.setPaused(paused);
      backdrop.setPaused(paused);
      filmstock.setPaused(paused);
      skillsGraph?.setDrift(!paused);
    },
    // Focusing REC while the frame is hidden steps into the nearest framed shot
    onRecFocus: () => {
      if (!stepper.isIdle() || !stops.length) return;
      const y = scrollY();
      if (y < frameActiveY) stepper.goToStop(1);
      else if (y >= frameEndY) stepper.goToStop(stops.length - 2);
    }
  });

  const docTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  // Runs on every ScrollTrigger refresh (load, fonts, resize), after pins are measured
  function measureLayout() {
    experienceLog.snapClose();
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
    // The end starts halfway through the step onto it, the paper half up the screen.
    // On the mobile layout the part before it can run past a screen (the skills list),
    // so it's counted back from the end's stop there, not from the middle of the two
    const last = stops.length - 1;
    const endY = Math.max((stops[last - 1] + stops[last]) / 2, stops[last] - H / 2);
    // A frameless last shot (the end) hides the frame there
    frameEndY = shots[shots.length - 1].frame ? Infinity : endY;

    viewfinder.build({ stops, rects, shots, activeY: frameActiveY, endY: frameEndY });

    // Scroll rail landmarks (GEMINI.md contract): About starts where the wipe lands
    // on the slate (stops[1]); the wipe itself belongs to Contact. One mark per shot
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'about',
        marks: [
          // The wipe's front has covered the rail's middle (it sits on the right
          // edge, vertically centred), so the rail turns dark here, long before the
          // wipe lands: its right end leads. The wipe scrubs over the H before aboutTop
          { id: 'about-wipe', y: aboutTop - H + wipeProgressAtRightEdge(0.5) * H },
          { id: 'about', y: stops[1] },
          ...shots.map((shot, i) => ({ id: shot.mark, y: stops[i + 1] })),
          { id: 'end', y: endY }
        ]
      }
    }));
  }
  measureLayout();
  ScrollTrigger.addEventListener('refresh', measureLayout);
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

  // --------------------------------------------------------------------------
  // Scenes: label rises, then the paragraph line by line (overlapping)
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
  // 3 → 4 Into the Bin: the Skills Graph Grows In (Revision 7)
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

  // The end: thank-you, contact links, the name edge to edge, legal line
  initClosing(section, { reduceMotion });

  // --------------------------------------------------------------------------
  // SVG filters About owns
  // --------------------------------------------------------------------------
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

  // Stepped scroll between the stops. The expand panel snaps shut whenever the page
  // settles anywhere but the EDL's stop (Revision 4).
  const stepper = initStepper({
    section, lenis, reduceMotion,
    getStops: () => stops,
    blurFe: fxDefs.querySelector('feGaussianBlur'),
    onLand: (index) => { if (index !== EDL_STOP) experienceLog.snapClose(); },
    // Mobile: scrolled freely, not stepped (stepper.js)
    free: isMobileLayout()
  });

  // The © line's Privacy link slides the policy up over the end
  initPrivacySheet({
    link: section.querySelector('.closing-legal-link'),
    lenis, reduceMotion,
    onToggle: (isOpen) => stepper.setOverlay('privacy', isOpen),
  });
}
