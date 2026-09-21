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
  // 1. Dynamic 75% Text Overlap Runway Layout
  // --------------------------------------------------------------------------
  const runway = document.querySelector('.typographic-runway');
  const beats = document.querySelectorAll('.runway-beat');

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
      if (index < beats.length - 1) {
        currentX += lineWidth * 0.75;
      } else {
        currentX += lineWidth;
      }
    });

    // Ensure runway width fits all beats plus breathing room before the form
    const cushion = window.innerWidth * 0.25; // 25vw breathing room
    const totalWidth = Math.ceil(currentX + cushion);
    runway.style.width = `${totalWidth}px`;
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

  // Track translates uniformly — camera dolly across the world
  tl.to(track, {
    x: getScrollAmount,
    ease: 'none',
    duration: 10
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

  // --------------------------------------------------------------------------
  // 6. Mad Libs Input Sanitization & Interactivity
  // --------------------------------------------------------------------------
  const inputs = document.querySelectorAll('.inline-input');
  
  inputs.forEach(input => {
    // Strip rich formatting on paste
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
      const cleanText = text.replace(/[\r\n\v]+/g, ' ').trim();
      document.execCommand('insertText', false, cleanText);
    });

    // Prevent enter key from inserting newlines
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      }
    });
  });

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
