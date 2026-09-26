import { initCursor } from './shared/cursor/cursor.js';
import gsap from 'gsap';

// Initialize the site's custom cursor
initCursor();

// Light background cursor adaptation
const cursor = document.getElementById('custom-cursor');
if (cursor) {
  cursor.classList.add('is-on-light-bg');
}

const root = document.documentElement;

// --------------------------------------------------------------------------
// 1. Line Height Slider Control
// --------------------------------------------------------------------------
const lineHeightSlider = document.getElementById('line-height-slider');
const lineHeightVal = document.getElementById('line-height-val');

if (lineHeightSlider && lineHeightVal) {
  lineHeightSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    lineHeightVal.textContent = `${val}px`;
    root.style.setProperty('--wipe-line-height', `${val}px`);
  });
}

// --------------------------------------------------------------------------
// 2. Wipe Direction Selector
// --------------------------------------------------------------------------
const dirButtons = document.querySelectorAll('.dir-btn');
const contactItems = document.querySelectorAll('.contact-info-item');

function setDirection(dir) {
  dirButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-dir') === dir);
  });

  contactItems.forEach(item => {
    item.classList.remove('direction-top-down', 'direction-bottom-up', 'direction-curtain', 'direction-left-right');
    item.classList.add(`direction-${dir}`);
  });
}

dirButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    setDirection(btn.getAttribute('data-dir'));
  });
});

// Set default direction: top to bottom
setDirection('top-down');


// --------------------------------------------------------------------------
// 4. Bounce Physics Presets & Controls (Preserved from user feedback)
// --------------------------------------------------------------------------
const presetButtons = document.querySelectorAll('.preset-btn');
const scaleSlider = document.getElementById('scale-slider');
const scaleVal = document.getElementById('scale-val');
const durationSlider = document.getElementById('duration-slider');
const durationVal = document.getElementById('duration-val');
const slowMoBtn = document.getElementById('slow-mo-btn');

let currentPreset = 'snappy';

const PRESETS = {
  snappy: {
    scale: 0.88,
    duration: 0.44,
    ease: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
  },
  deep: {
    scale: 0.84,
    duration: 0.52,
    ease: 'cubic-bezier(0.34, 1.85, 0.64, 1)'
  },
  subtle: {
    scale: 0.92,
    duration: 0.36,
    ease: 'cubic-bezier(0.34, 1.35, 0.64, 1)'
  },
  gsap: {
    scale: 0.88,
    duration: 0.58,
    isGsap: true
  }
};

let gsapCleanupFns = [];

function enableGsapPhysics(targetScale = 0.88, duration = 0.58) {
  disableGsapPhysics();
  
  document.querySelectorAll('.scale-wrap').forEach(wrap => {
    wrap.style.transition = 'none';
    const parent = wrap.closest('.contact-info-item');
    if (!parent) return;

    const onEnter = () => {
      gsap.to(wrap, {
        scale: targetScale,
        duration: duration,
        ease: 'elastic.out(1, 0.45)',
        overwrite: 'auto'
      });
    };

    const onLeave = () => {
      gsap.to(wrap, {
        scale: 1,
        duration: duration * 0.9,
        ease: 'elastic.out(1, 0.45)',
        overwrite: 'auto'
      });
    };

    parent.addEventListener('mouseenter', onEnter);
    parent.addEventListener('mouseleave', onLeave);

    gsapCleanupFns.push(() => {
      parent.removeEventListener('mouseenter', onEnter);
      parent.removeEventListener('mouseleave', onLeave);
      wrap.style.transition = '';
      gsap.set(wrap, { scale: 1 });
    });
  });
}

function disableGsapPhysics() {
  gsapCleanupFns.forEach(fn => fn());
  gsapCleanupFns = [];
}

function applyPreset(presetKey) {
  currentPreset = presetKey;
  const config = PRESETS[presetKey];
  if (!config) return;

  presetButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-preset') === presetKey);
  });

  if (scaleSlider && scaleVal) {
    scaleSlider.value = config.scale;
    scaleVal.textContent = config.scale.toFixed(2);
  }

  if (durationSlider && durationVal) {
    durationSlider.value = config.duration;
    durationVal.textContent = `${config.duration.toFixed(2)}s`;
  }

  root.style.setProperty('--bounce-scale', config.scale);
  root.style.setProperty('--bounce-duration', `${config.duration}s`);
  root.style.setProperty('--wipe-duration', `${config.duration}s`);
  if (config.ease) {
    root.style.setProperty('--bounce-ease', config.ease);
  }

  if (config.isGsap) {
    enableGsapPhysics(config.scale, config.duration);
  } else {
    disableGsapPhysics();
  }
}

presetButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    applyPreset(btn.getAttribute('data-preset'));
  });
});

if (scaleSlider && scaleVal) {
  scaleSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    scaleVal.textContent = val.toFixed(2);
    root.style.setProperty('--bounce-scale', val);
    presetButtons.forEach(b => b.classList.remove('active'));
    if (currentPreset === 'gsap') {
      enableGsapPhysics(val, parseFloat(durationSlider.value));
    }
  });
}

if (durationSlider && durationVal) {
  durationSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    durationVal.textContent = `${val.toFixed(2)}s`;
    root.style.setProperty('--bounce-duration', `${val}s`);
    root.style.setProperty('--wipe-duration', `${val}s`);
    presetButtons.forEach(b => b.classList.remove('active'));
    if (currentPreset === 'gsap') {
      enableGsapPhysics(parseFloat(scaleSlider.value), val);
    }
  });
}

// Slow Motion Toggle
if (slowMoBtn) {
  slowMoBtn.addEventListener('click', () => {
    const isSlow = document.body.classList.toggle('slow-mo');
    slowMoBtn.classList.toggle('active', isSlow);
    slowMoBtn.textContent = isSlow ? 'Slow-Mo: Active' : 'Slow-Mo: 25%';
  });
}

// Initialize default preset
applyPreset('snappy');
