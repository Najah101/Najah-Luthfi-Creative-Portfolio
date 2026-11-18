// Keyboard focus for the full-screen overlays (All Works, All Stills, the
// video detail, the still viewer). Each is a named dialog: opening moves focus
// in and Tab cycles inside the topmost one; closing hands focus back to
// whatever opened it. Closed, the overlay is inert, so its faded-out controls
// are never tab stops.
//
// Tab is held in, rather than the page behind made inert: inert would also
// stop the pointer, and the scroll rail stays clickable over every overlay.
// aria-modal tells screen readers the page behind is out of play.

const stack = []; // open dialogs, topmost last (the detail opens over All Works)

const FOCUSABLE = 'a[href], button, input, select, textarea, video[controls], [tabindex]';

// checkVisibility() is missing in Safari before 17.4, where calling it threw
// before preventDefault and Tab walked out of the overlay. The fallback asks
// the same two things: laid out at all (no display: none on the way up) and
// not visibility: hidden (inherited, so the computed style already has it).
const isShown = (el) => (el.checkVisibility
  ? el.checkVisibility({ visibilityProperty: true })
  : el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');

function tabbablesIn(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter(el =>
    el.tabIndex >= 0 && !el.disabled && isShown(el));
}

const focus = (el) => el.focus({ preventScroll: true });

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !stack.length) return;
  const { root } = stack[stack.length - 1];
  const list = tabbablesIn(root);
  e.preventDefault();
  if (!list.length) return;
  const at = list.indexOf(document.activeElement);
  // Outside the dialog (focus fell to the body when a tile was rebuilt) →
  // the first stop; otherwise the next one, wrapping at both ends
  const next = at === -1
    ? (e.shiftKey ? list.length - 1 : 0)
    : (at + (e.shiftKey ? -1 : 1) + list.length) % list.length;
  focus(list[next]);
});

// `label` names the dialog, or `labelledBy` points at an element that does.
// `initial()` returns where focus lands on open (each overlay's close X).
export function createDialogFocus(root, { label, labelledBy, initial }) {
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  if (labelledBy) root.setAttribute('aria-labelledby', labelledBy.id);
  else root.setAttribute('aria-label', label);
  root.inert = true;

  let entry = null;

  function open() {
    if (entry) return;
    entry = { root, opener: document.activeElement };
    stack.push(entry);
    root.inert = false;
    const target = initial?.();
    if (target) focus(target);
  }

  function close() {
    if (!entry) return;
    const { opener } = entry;
    stack.splice(stack.indexOf(entry), 1);
    entry = null;
    root.inert = true;
    if (opener && opener !== document.body && opener.isConnected) focus(opener);
  }

  return { open, close };
}
