import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initContact(lenis) {
  const stack = document.getElementById('stills-contact-stack');
  const track = document.querySelector('.horizontal-track');
  const stills = document.getElementById('stills');
  const contact = document.getElementById('contact');
  
  if (!stack || !track || !stills || !contact) return;

  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // 1. Dynamic 75% Text Overlap Runway Layout & Dynamic Accent Curve
  // --------------------------------------------------------------------------
  const runway = document.querySelector('.typographic-runway');
  const beats = document.querySelectorAll('.runway-beat');
  const curvePath = document.querySelector('.runway-curve-path');
  let curveTotalLength = 0;

  function calculateRunwayCurve() {
    if (!runway || !curvePath || beats.length < 4) return;

    const beat1 = beats[0];
    const beat2 = beats[1];
    const beat3 = beats[2];
    const beat4 = beats[3];

    // Measure vertical positions relative to runway
    const H = runway.clientHeight || window.innerHeight;

    // Symmetric Y heights: gentle amplitude for "little highs and lows"
    // Center is yMid = 50vh. amp is 18vh.
    // yTop = yMid - amp (32vh from top); yBottom = yMid + amp (32vh from bottom)
    // Distance from screen top and bottom edges is exactly identical (32vh).
    const yMid = H * 0.5;
    const amp = H * 0.18;
    const yTop = yMid - amp;
    const yBottom = yMid + amp;

    // Measure exact horizontal bounds of all 4 beats to guarantee zero text collision
    const b1_left = beat1.offsetLeft;
    const b1_right = b1_left + beat1.offsetWidth;

    const b2_left = beat2.offsetLeft;
    const b2_right = b2_left + beat2.offsetWidth;

    const b3_left = beat3.offsetLeft;
    const b3_right = b3_left + beat3.offsetWidth;

    const b4_left = beat4.offsetLeft;
    const b4_right = b4_left + beat4.offsetWidth;

    const totalWidth = runway.offsetWidth;

    // Waypoints for smooth organic wave weaving through the open clearances:
    // x0: Left edge of Alabaster runway panel
    // x1: Gentle glide under Beat 1 before ascending
    // xCrest1: Cresting above Beat 2 in open top space between Beat 1 & Beat 3
    // xTrough2: Troughing under Beat 3 in open bottom space between Beat 2 & Beat 4
    // xCrest2: Cresting above Beat 4 in open top space after Beat 3
    // xEnd: Smooth horizontal exit into the Contact form section at yMid
    const x0 = 0;
    const x1 = b1_left + beat1.offsetWidth * 0.35;
    const xCrest1 = (b1_right + b3_left) * 0.5;
    const xTrough2 = (b2_right + b4_left) * 0.5;
    const xCrest2 = (b3_right + b4_right) * 0.5;
    const xEnd = totalWidth;

    // Control handle ratio for horizontal tangents at peaks/troughs (C1 smooth continuous)
    const k = 0.44;

    const d = [];

    // 1. Start at (0, yBottom) and glide calmly under Beat 1
    d.push(`M ${x0.toFixed(1)},${yBottom.toFixed(1)}`);
    d.push(`L ${x1.toFixed(1)},${yBottom.toFixed(1)}`);

    // 2. Ascend smoothly into Crest 1 above Beat 2 (horizontal tangents at both ends)
    const dx1 = xCrest1 - x1;
    d.push(`C ${(x1 + dx1 * k).toFixed(1)},${yBottom.toFixed(1)} ${(xCrest1 - dx1 * k).toFixed(1)},${yTop.toFixed(1)} ${xCrest1.toFixed(1)},${yTop.toFixed(1)}`);

    // 3. Descend smoothly into Trough 2 under Beat 3 (horizontal tangents at both ends)
    const dx2 = xTrough2 - xCrest1;
    d.push(`C ${(xCrest1 + dx2 * k).toFixed(1)},${yTop.toFixed(1)} ${(xTrough2 - dx2 * k).toFixed(1)},${yBottom.toFixed(1)} ${xTrough2.toFixed(1)},${yBottom.toFixed(1)}`);

    // 4. Ascend smoothly into Crest 2 above Beat 4 (horizontal tangents at both ends)
    const dx3 = xCrest2 - xTrough2;
    d.push(`C ${(xTrough2 + dx3 * k).toFixed(1)},${yBottom.toFixed(1)} ${(xCrest2 - dx3 * k).toFixed(1)},${yTop.toFixed(1)} ${xCrest2.toFixed(1)},${yTop.toFixed(1)}`);

    // 5. Descend gracefully from Crest 2 to exit at (xEnd, yMid)
    const dx4 = xEnd - xCrest2;
    d.push(`C ${(xCrest2 + dx4 * k).toFixed(1)},${yTop.toFixed(1)} ${(xEnd - dx4 * k).toFixed(1)},${yMid.toFixed(1)} ${xEnd.toFixed(1)},${yMid.toFixed(1)}`);

    curvePath.setAttribute('d', d.join(' '));

    // Update length for scroll-driven trim animation
    curveTotalLength = curvePath.getTotalLength();
    curvePath.style.strokeDasharray = `${curveTotalLength}`;
    updateRunwayCurveTrim();
  }

  function updateRunwayCurveTrim() {
    if (!curvePath || curveTotalLength === 0 || !runway) return;

    const runwayRect = runway.getBoundingClientRect();
    const screenWidth = window.innerWidth;

    // Animate the line drawing tip at 75% of screen width
    const targetScreenX = screenWidth * 0.75;
    const drawnDistance = targetScreenX - runwayRect.left;

    let progress = drawnDistance / runway.offsetWidth;
    progress = Math.max(0, Math.min(1, progress));

    const offset = curveTotalLength * (1 - progress);
    curvePath.style.strokeDashoffset = `${offset.toFixed(1)}px`;
  }

  function layoutRunwayBeats() {
    if (!runway || beats.length === 0) return;

    const startX = window.innerWidth * 0.12; // Start at 12vw
    let currentX = startX;

    beats.forEach((beat, index) => {
      beat.style.left = `${currentX}px`;

      // Measure the exact rendered width of the full text line
      const textEl = beat.querySelector('h2, p') || beat;
      const lineWidth = textEl.offsetWidth;

      // Next text starts at 75% along this line's length
      // Beat 4 ("talk to me." + "[ 03 // DISCOURSE ]") starts at 90% to give clean clearance for the '[' tag
      if (index < beats.length - 1) {
        const overlap = (index === 2) ? 0.90 : 0.75;
        currentX += lineWidth * overlap;
      } else {
        currentX += lineWidth;
      }
    });

    // Distance between "talk to me" and the end of section (where red line stops) cut in half (0.125 * innerWidth)
    const cushion = window.innerWidth * 0.125;
    const totalWidth = Math.ceil(currentX + cushion);
    runway.style.width = `${totalWidth}px`;

    // Recalculate accent curve trajectory to match new positions
    calculateRunwayCurve();
  }

  layoutRunwayBeats();

  if (document.fonts) {
    document.fonts.ready.then(() => {
      layoutRunwayBeats();
      ScrollTrigger.refresh();
      onScrollUpdate();
    });
  }

  // --------------------------------------------------------------------------
  // 2. Scroll-Triggered Text Mask (Reveal Once) & Scroll-Interactive Underline
  // --------------------------------------------------------------------------
  const allRevealItems = [
    ...document.querySelectorAll('.runway-beat'),
    document.querySelector('#contact')
  ].filter(Boolean);

  // Text Mask Reveal: animates in the first time and stays revealed
  function checkTextReveals() {
    allRevealItems.forEach(item => {
      if (item.dataset.revealed === 'true') return;

      const rect = item.getBoundingClientRect();
      const isVisible = rect.left < window.innerWidth * 0.90 && rect.right > 0;

      if (isVisible) {
        item.dataset.revealed = 'true';
        const maskContents = item.querySelectorAll('.mask-box > *');
        gsap.to(maskContents, {
          y: '0%',
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out'
        });
      }
    });
  }

  // Underlines for "small,", "BIG", and "talk to me": Scroll interactive when the word is completely shown on screen
  const underlineItems = [
    {
      word: document.querySelector('.runway-beat.beat-2 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-2 .trim-line'),
      isActive: false
    },
    {
      word: document.querySelector('.runway-beat.beat-3 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-3 .trim-line'),
      isActive: false
    },
    {
      word: document.querySelector('.runway-beat.beat-4 .underlined-word'),
      underline: document.querySelector('.runway-beat.beat-4 .trim-line'),
      isActive: false
    }
  ].filter(item => item.word && item.underline);

  function checkUnderlines() {
    const screenWidth = window.innerWidth;

    underlineItems.forEach(item => {
      const rect = item.word.getBoundingClientRect();

      // When the word is completely shown on screen (entire right edge is inside viewport)
      if (rect.right <= screenWidth - 10) {
        if (!item.isActive) {
          item.isActive = true;
          gsap.to(item.underline, {
            scaleX: 1,
            duration: 0.55,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        }
      } else if (rect.right > screenWidth + 30) {
        // When scrolled backward and the word moves back off-screen to the right
        if (item.isActive) {
          item.isActive = false;
          gsap.to(item.underline, {
            scaleX: 0,
            duration: 0.35,
            ease: 'power2.in',
            overwrite: 'auto'
          });
        }
      }
    });
  }

  function onScrollUpdate() {
    checkTextReveals();
    checkUnderlines();
    updateRunwayCurveTrim();
  }

  // --------------------------------------------------------------------------
  // 3. Horizontal Camera Pan & Pinned Track Scrub
  // --------------------------------------------------------------------------
  const getScrollAmount = () => -(track.scrollWidth - window.innerWidth);

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: stack,
      start: 'top top',
      end: '+=420%', // Generous cinematic scroll distance
      scrub: 0.8,
      pin: true,
      invalidateOnRefresh: true,
      onUpdate: () => {
        onScrollUpdate();
      }
    }
  });

  // Stills parallax: while the runway slides over it, stills is held back by this
  // fraction of the pan, so it drifts left slower than the runway arrives. The runway
  // is opaque and later in the DOM, so it covers what stills leaves behind. The lag
  // is capped at one viewport of pan: by then the runway covers the whole screen.
  const STILLS_LAG = 0.45;

  // Track translates uniformly — camera dolly across the world
  tl.to(track, {
    x: getScrollAmount,
    ease: 'none',
    duration: 10,
    onUpdate: () => {
      const panX = -gsap.getProperty(track, 'x');
      const lead = Math.max(0, stills.offsetWidth - window.innerWidth);
      const overlap = gsap.utils.clamp(0, window.innerWidth, panX - lead);
      gsap.set(stills, { x: overlap * STILLS_LAG });
    }
  }, 0);

  // Initial check once DOM is ready
  onScrollUpdate();

  // Recalculate layout and scroll amounts on resize
  window.addEventListener('resize', () => {
    layoutRunwayBeats();
    ScrollTrigger.refresh();
    onScrollUpdate();
  });

  // --------------------------------------------------------------------------
  // 4. Cursor Adaptation over Alabaster Grey Background
  // --------------------------------------------------------------------------
  const lightPanels = document.querySelectorAll('.typographic-runway, #contact');
  const cursor = document.getElementById('custom-cursor');

  if (cursor) {
    lightPanels.forEach(panel => {
      panel.addEventListener('mouseenter', () => {
        cursor.classList.add('is-on-light-bg');
      });
      panel.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-on-light-bg');
      });
    });
  }

  // --------------------------------------------------------------------------
  // 5. Seamless Anchor Navigation for Pinned Runway
  // --------------------------------------------------------------------------
  document.querySelectorAll('a[href="#contact"], industrial-btn[href="#contact"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (tl.scrollTrigger) {
        const targetScroll = tl.scrollTrigger.end;
        if (lenis) {
          lenis.scrollTo(targetScroll, { duration: 1.8 });
        } else {
          window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        }
      }
    });
  });

  document.querySelectorAll('a[href="#stills"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (tl.scrollTrigger) {
        const targetScroll = tl.scrollTrigger.start;
        if (lenis) {
          lenis.scrollTo(targetScroll, { duration: 1.5 });
        } else {
          window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        }
      }
    });
  });

  // Scroll rail landmarks (GEMINI.md contract). The track pans linearly over the pin,
  // so a track offset converts straight to scroll y. `runway`: the Alabaster runway's
  // left edge reaches the rail at the right edge (the rail switches to dark ink).
  // `contact`: the stills section has fully left the frame. `contact-form`: the pin's
  // end, form fully on screen (where the rail's Contact item lands).
  const RAIL_INSET = 24;
  ScrollTrigger.addEventListener('refresh', () => {
    const st = tl.scrollTrigger;
    const stills = document.getElementById('stills');
    if (!st || !stills) return;
    const pan = track.scrollWidth - window.innerWidth;
    const toY = (offset) => st.start + (pan > 0 ? gsap.utils.clamp(0, 1, offset / pan) : 0) * (st.end - st.start);
    window.dispatchEvent(new CustomEvent('scrollMarks', {
      detail: {
        owner: 'contact',
        marks: [
          { id: 'stills', y: st.start },
          { id: 'runway', y: toY(stills.offsetWidth - window.innerWidth + RAIL_INSET) },
          { id: 'contact', y: toY(stills.offsetWidth) },
          { id: 'contact-form', y: st.end }
        ]
      }
    }));
  });

  // --------------------------------------------------------------------------
  // 6. Mad Libs Input Sanitization & Interactivity
  // --------------------------------------------------------------------------
  // Removed custom paste/keydown handlers since native <input type="text">
  // naturally handles single-line constraints and strips rich-text pasting.

  // --------------------------------------------------------------------------
  // 7. Mock Submit Animation (Tomato Jam Radial Wipe)
  // --------------------------------------------------------------------------
  const form = document.getElementById('contact-form');
  const successState = document.querySelector('.contact-success-state');
  
  // Create or reuse wipe overlay
  let wipe = document.querySelector('.contact-wipe');
  if (!wipe) {
    wipe = document.createElement('div');
    wipe.className = 'contact-wipe';
    document.body.appendChild(wipe);
  }

  if (form && successState) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Initiate radial mask expansion
      gsap.set(wipe, { opacity: 1, '--r': '0%' });
      
      const wipeTl = gsap.timeline();
      
      wipeTl.to(wipe, {
        '--r': '150%',
        duration: 1.2,
        ease: 'power3.inOut'
      })
      .add(() => {
        // Swap form for the success transmission state at the peak of the wipe
        form.style.opacity = '0';
        form.style.pointerEvents = 'none';
        successState.classList.add('active');
      }, "-=0.55")
      .to(wipe, {
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out'
      }, "+=0.15");
    });
  }
}
