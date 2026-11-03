// --------------------------------------------------------------------------
// Dev-only switch for the About dust's Phase 10.8c look check
// --------------------------------------------------------------------------
// Imported only under import.meta.env.DEV (film-light.js), so the build never
// ships it. A small panel, bottom left, sets the dust canvas's pixel density
// live (2× is today's look), so it can be compared while scrolling About.
// Delete this file once Najah has picked.

const STORE_KEY = 'dust-look-check';
const OPTIONS = [[2, '2× (today)'], [1.5, '1.5×'], [1, '1×']];

const CSS = `
.dust-look { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; padding: 10px 12px;
  background: rgb(20 20 20 / 0.88); color: #eee; font: 11px/1.4 var(--font-mono, monospace);
  border: 1px solid rgb(255 255 255 / 0.15); display: grid; gap: 6px; user-select: none; }
.dust-look.is-folded > :not(.dust-look-head) { display: none; }
.dust-look-head { cursor: pointer; }
.dust-look-row { display: flex; gap: 4px; }
.dust-look button { font: inherit; color: inherit; background: none; padding: 2px 6px;
  border: 1px solid rgb(255 255 255 / 0.2); cursor: pointer; }
.dust-look button[aria-pressed="true"] { background: #eee; color: #111; }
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
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...load(), ...state }));
  } catch { /* private window: the panel still works, it just forgets */ }
}

export function mountDustLookCheck(dust) {
  const stored = load();
  let ratio = stored.ratio ?? 2;
  dust.setMaxPixelRatio(ratio);
  window.__dustLookCheck = (r) => pick(r); // for scripted screenshots

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const panel = document.createElement('div');
  panel.className = 'dust-look';
  panel.classList.toggle('is-folded', !!stored.folded);
  panel.innerHTML = `<b class="dust-look-head">ABOUT DUST 10.8c</b><div class="dust-look-row"></div>`;
  const row = panel.querySelector('.dust-look-row');

  const buttons = OPTIONS.map(([value, text]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', () => pick(value));
    row.append(b);
    return [value, b];
  });

  function pick(value) {
    ratio = value;
    dust.setMaxPixelRatio(value);
    save({ ratio: value });
    for (const [v, b] of buttons) b.setAttribute('aria-pressed', String(v === ratio));
  }

  panel.querySelector('.dust-look-head').addEventListener('click', () => {
    panel.classList.toggle('is-folded');
    save({ folded: panel.classList.contains('is-folded') });
  });

  document.body.append(panel);
  pick(ratio);
}
