// About slate workbench: the live slate on its own, with the liquid logo's scale
// and the portrait's opacity. Values go into about.css's `.slate-logo-col` custom
// properties, so Copy values gives a block to paste over the defaults there.
import { mediaUrl } from '/shared/media/video-playback.js';

// Keyed to the spread layout: values saved for earlier layouts don't apply
const STORAGE_KEY = 'about-slate-spread';
const section = document.getElementById('about');

// Lift the slate out of the live page so the markup is never copied by hand
const html = await (await fetch('/index.html')).text();
const liveSlate = new DOMParser().parseFromString(html, 'text/html').getElementById('about-slate');
const slate = document.importNode(liveSlate, true);
section.appendChild(slate);

const logo = slate.querySelector('.about-logo');
logo.setAttribute('src', mediaUrl(logo.dataset.mediaKey));
logo.play().catch(() => {});

// ---- Controls ---------------------------------------------------------------
const saved = (() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; }
})();
const values = {};
const inputs = [];

const bind = (id, apply) => {
  const input = document.getElementById(id);
  const readout = input.parentElement.querySelector('output');
  const read = () => {
    if (input.type === 'checkbox') return input.checked;
    return input.tagName === 'SELECT' ? input.value : Number(input.value);
  };
  const defaultValue = read();
  if (id in saved) {
    if (input.type === 'checkbox') input.checked = saved[id];
    else input.value = saved[id];
  }
  const run = () => {
    const v = read();
    values[id] = v;
    if (readout) readout.textContent = input.type === 'checkbox' ? (v ? 'on' : 'off') : input.value;
    apply(v);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(values)); } catch { /* private window */ }
  };
  input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', run);
  inputs.push({ input, defaultValue, run });
  run();
};

const media = slate.querySelector('.slate-logo-col');
bind('logo-scale', (v) => media.style.setProperty('--logo-scale', v));
bind('portrait-opacity', (v) => media.style.setProperty('--portrait-opacity', v));
bind('headline-serif', (v) => slate.style.setProperty('--slate-headline-font', v ? 'var(--font-display)' : 'var(--font-body)'));
bind('logo-outline', (v) => slate.classList.toggle('slate-logo-outline', v));

// Copies the CSS to paste over the `.slate-logo-col` defaults in about.css
const copyButton = document.getElementById('copy-values');
copyButton.addEventListener('click', async () => {
  const lines = [
    '.slate-logo-col {',
    `  --logo-scale: ${values['logo-scale']};`,
    `  --portrait-opacity: ${values['portrait-opacity']};`,
    '}',
  ];
  if (!values['headline-serif']) lines.push('.slate-headline { --slate-headline-font: var(--font-body); }');
  const text = lines.join('\n');
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'Copied';
  } catch {
    // Clipboard blocked (non-secure context or permission): show it to copy by hand.
    window.prompt('Copy these values:', text);
  }
  setTimeout(() => { copyButton.textContent = 'Copy values'; }, 1400);
});

document.getElementById('reset-values').addEventListener('click', () => {
  inputs.forEach(({ input, defaultValue, run }) => {
    if (input.type === 'checkbox') input.checked = defaultValue;
    else input.value = defaultValue;
    run();
  });
});

// ?clean starts with the panel hidden (for screenshots)
if (new URLSearchParams(location.search).has('clean')) document.querySelector('.slate-controls').classList.add('is-hidden');

window.addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') document.querySelector('.slate-controls').classList.toggle('is-hidden');
});
