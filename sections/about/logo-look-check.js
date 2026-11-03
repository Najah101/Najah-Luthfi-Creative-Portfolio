// --------------------------------------------------------------------------
// Dev-only switch for the liquid logo's Phase 10.8a look check
// --------------------------------------------------------------------------
// Imported only under import.meta.env.DEV (about.js), so the build never ships
// it. A small panel, bottom left, flips the logo between the MP4 keyed live by
// the SVG filter (today) and the WebM that carries its own alpha, so the edges
// can be compared over the photo and over the black. Delete this file once
// Najah has picked.

const STORE_KEY = 'logo-look-check';
const OPTIONS = [[false, 'MP4 + filter (today)'], [true, 'Alpha WebM']];

const CSS = `
.logo-look { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; padding: 10px 12px;
  background: rgb(20 20 20 / 0.88); color: #eee; font: 11px/1.4 var(--font-mono, monospace);
  border: 1px solid rgb(255 255 255 / 0.15); display: grid; gap: 6px; user-select: none; }
.logo-look.is-folded > :not(.logo-look-head) { display: none; }
.logo-look-head { cursor: pointer; }
.logo-look-row { display: flex; gap: 4px; }
.logo-look button { font: inherit; color: inherit; background: none; padding: 2px 6px;
  border: 1px solid rgb(255 255 255 / 0.2); cursor: pointer; }
.logo-look button[aria-pressed="true"] { background: #eee; color: #111; }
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

export function mountLogoLookCheck(liquidLogo) {
  const stored = load();
  window.__logoLookCheck = (on) => pick(on); // for scripted screenshots

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const panel = document.createElement('div');
  panel.className = 'logo-look';
  panel.classList.toggle('is-folded', !!stored.folded);
  panel.innerHTML = `<b class="logo-look-head">LIQUID LOGO 10.8a</b><div class="logo-look-row"></div>`;
  const row = panel.querySelector('.logo-look-row');

  const buttons = OPTIONS.map(([value, text]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', () => pick(value));
    row.append(b);
    return [value, b];
  });

  function pick(on) {
    liquidLogo.setAlpha(on);
    save({ alpha: on });
    for (const [v, b] of buttons) b.setAttribute('aria-pressed', String(v === on));
  }

  panel.querySelector('.logo-look-head').addEventListener('click', () => {
    panel.classList.toggle('is-folded');
    save({ folded: panel.classList.contains('is-folded') });
  });

  document.body.append(panel);
  // Today's look unless the alpha one was picked last time
  pick(stored.alpha ?? false);
}
