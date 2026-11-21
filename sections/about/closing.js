import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { contactLinks } from '../../shared/content/contact-links.js';
import { renderLinkTiles } from '../../shared/components/link-tile.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export function initClosing(section, { reduceMotion }) {
  const q = (sel) => section.querySelector(sel);

  // --------------------------------------------------------------------------
  // The end: thank-you, contact links, the name edge to edge, legal line
  // --------------------------------------------------------------------------
  const closingBody = q('.closing-body');
  const closingLinks = q('.closing-links');
  const closingName = q('.closing-name-text');
  const closingThanks = q('.closing-thanks');
  const closingTagline = q('.closing-tagline');
  const closingSignature = q('.closing-signature');
  // The year comes from the visitor's clock so the © line never goes stale;
  // the HTML keeps a year for the moment before this runs
  const closingYear = q('.closing-year');
  if (closingYear) closingYear.textContent = String(new Date().getFullYear());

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
}
