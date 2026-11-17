// --------------------------------------------------------------------------
// Layout mode: 'desktop' or 'mobile' (GEMINI.md, cross-section interface)
// --------------------------------------------------------------------------
// The site is composed for a desktop with a mouse. Phones and tablets get the
// same story with touch-native interactions and stacked layouts: swipes for the
// carousel and the viewers, the About stops scrolled freely, the contact form in
// the page's own flow so the on-screen keyboard can't knock a pinned track out
// of line. One decision, made at import before any section inits, written as
// data-layout on <html> so each section's CSS reads the same answer its JS does.
//
// Mobile = a narrow window (phones, portrait and landscape; tablets in portrait)
// or a touch-only device that can't hover (tablets in landscape). A desktop
// window dragged across the line reloads: every section measures and builds its
// motion for one layout, and rebuilding all of them live is a lot of risk for a
// resize nobody makes on purpose.
//
// ?layout=mobile|desktop forces one for testing (remembered in localStorage;
// ?layout=auto clears it).

const STORAGE_KEY = 'layout-mode';
export const MOBILE_QUERY = '(max-width: 1024px), (hover: none) and (pointer: coarse)';

function readOverride() {
  const param = new URLSearchParams(window.location.search).get('layout');
  try {
    if (param === 'auto') localStorage.removeItem(STORAGE_KEY);
    else if (param === 'mobile' || param === 'desktop') localStorage.setItem(STORAGE_KEY, param);
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'mobile' || stored === 'desktop') return stored;
  } catch {
    // Storage blocked (private window): the URL still decides for this load
    if (param === 'mobile' || param === 'desktop') return param;
  }
  return null;
}

const override = readOverride();
const query = window.matchMedia(MOBILE_QUERY);
const mode = override ?? (query.matches ? 'mobile' : 'desktop');
document.documentElement.dataset.layout = mode;

if (!override) {
  query.addEventListener('change', (e) => {
    if ((e.matches ? 'mobile' : 'desktop') !== mode) window.location.reload();
  });
}

export function layoutMode() {
  return mode;
}

export function isMobileLayout() {
  return mode === 'mobile';
}
