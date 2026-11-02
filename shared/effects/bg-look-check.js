// --------------------------------------------------------------------------
// Dev-only switch for the background's Phase 10.4b/c look check
// --------------------------------------------------------------------------
// Imported only under import.meta.env.DEV (interactive-bg.js), so the build
// never ships it. A small panel, bottom left, flips the liquid background's
// resolution, grain source and frame rate live, so the looks can be compared
// while scrolling. Delete this file once Najah has picked.

const STORE_KEY = 'bg-look-check';

const ROWS = [
  { key: 'scale', label: 'Resolution', options: [[1, 'Full'], [0.5, 'Half'], [0.35, '0.35']] },
  { key: 'grain', label: 'Grain', options: [['shader', 'Shader'], ['css', 'CSS layer']] },
  { key: 'fps', label: 'Frame rate', options: [[0, 'Every frame'], [60, '60'], [30, '30']] },
];

const PRESETS = [
  ['Old', { scale: 1, grain: 'shader', fps: 0 }],
  ['Half + 60', { scale: 0.5, grain: 'css', fps: 60 }],
  ['Half + 30', { scale: 0.5, grain: 'css', fps: 30 }],
];

const CSS = `
.bg-look { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; padding: 10px 12px;
  background: rgb(20 20 20 / 0.88); color: #eee; font: 11px/1.4 var(--font-mono, monospace);
  border: 1px solid rgb(255 255 255 / 0.15); display: grid; gap: 6px; user-select: none; }
.bg-look.is-folded > :not(.bg-look-head) { display: none; }
.bg-look-head { display: flex; justify-content: space-between; gap: 16px; cursor: pointer; }
.bg-look-row { display: flex; align-items: center; gap: 4px; }
.bg-look-row > span { width: 72px; opacity: 0.6; }
.bg-look button { font: inherit; color: inherit; background: none; padding: 2px 6px;
  border: 1px solid rgb(255 255 255 / 0.2); cursor: pointer; }
.bg-look button[aria-pressed="true"] { background: #eee; color: #111; }
`;

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function save(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch { /* private window: the panel still works, it just forgets */ }
}

export function mountBgLookCheck({ look, setLook, drawRate }) {
  const stored = load();
  if (stored.look) setLook(stored.look);
  window.__bgLookCheck = { look, setLook }; // for scripted screenshots

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const panel = document.createElement('div');
  panel.className = 'bg-look';
  panel.classList.toggle('is-folded', !!stored.folded);
  panel.innerHTML = `<div class="bg-look-head"><b>BACKGROUND 10.4</b><span data-rate></span></div>`;
  const rate = panel.querySelector('[data-rate]');
  const buttons = [];

  function refresh() {
    for (const { b, match } of buttons) b.setAttribute('aria-pressed', String(match()));
  }

  function pick(next) {
    setLook(next);
    save({ ...load(), look: { ...look } });
    refresh();
  }

  function addRow(label, options) {
    const row = document.createElement('div');
    row.className = 'bg-look-row';
    row.innerHTML = `<span>${label}</span>`;
    for (const [text, next, match] of options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => pick(next));
      buttons.push({ b, match });
      row.append(b);
    }
    panel.append(row);
  }

  addRow('Preset', PRESETS.map(([text, preset]) => [
    text, preset, () => ROWS.every(({ key }) => look[key] === preset[key]),
  ]));
  for (const { key, label, options } of ROWS) {
    addRow(label, options.map(([value, text]) => [text, { [key]: value }, () => look[key] === value]));
  }

  panel.querySelector('.bg-look-head').addEventListener('click', () => {
    panel.classList.toggle('is-folded');
    save({ ...load(), folded: panel.classList.contains('is-folded') });
  });

  document.body.append(panel);
  refresh();

  // Draws in the last second: 0 while something opaque covers the background
  setInterval(() => { rate.textContent = `${drawRate()} draws/s`; }, 500);
}
