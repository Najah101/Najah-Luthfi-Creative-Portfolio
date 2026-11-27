import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { createFilmstock, createBackdrop } from './film-light.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

// The front's two ends: each covers 1 - (1 - p)^k of the screen. The right end leads
// (bigger k), so the gap between the two is the tilt.
const LEFT_K = 1.3;
const RIGHT_K = 3.2;

// Wipe progress at which the front's right end (where the scroll rail sits) has
// risen to `f` of the viewport height from the top: solve (1 - p)^RIGHT_K = f.
export function wipeProgressAtRightEdge(f) {
  return 1 - Math.pow(f, 1 / RIGHT_K);
}

// Plays the angled wipe from the contact runway onto the slate, and creates the
// backdrop and filmstock layers whose clips it drives. Returns them, plus the wipe's
// progress (0 before it starts, 1 once it has landed).
export function initSlateWipe({ section, app, aboutSlate, liquidLogo }) {
  // --------------------------------------------------------------------------
  // Angled Wipe: Contact Runway → Part 1 Slate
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

  // Created before the first setWipe() call, which drives their clips (film-light.js).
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

    const left = 1 - Math.pow(1 - p, LEFT_K);  // trails: barely ahead of the scroll
    const right = 1 - Math.pow(1 - p, RIGHT_K); // leads: the gap between the two is the tilt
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

  return { filmstock, backdrop, progress: () => wipeProgress };
}
