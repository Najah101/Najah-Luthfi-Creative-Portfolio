// Empty filter result: one mono line where the tiles were, with the way back.
// Shared by Works and Stills View All, so both answer an empty filter the same
// way. Each overlay decides when its grid is empty and what the action does.
//
// `action` is a label (a plain underlined button is made for it) or a ready
// element, so Works can reuse its own CLEAR ALL (n) control here.
import gsap from 'gsap';
import './empty-note.css';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function createEmptyNote(root, { text, action, onAction }) {
  const note = document.createElement('div');
  note.className = 'empty-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  note.innerHTML = '<span class="empty-note-mask"><span class="empty-note-line"></span></span>';
  const line = note.querySelector('.empty-note-line');
  line.textContent = text;

  let button = action;
  if (typeof action === 'string') {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'empty-note-action';
    button.dataset.cursor = action;
    button.textContent = action;
  }
  button.addEventListener('click', onAction);
  note.appendChild(button);
  root.appendChild(note);

  let shown = false;

  function show() {
    if (shown) return;
    shown = true;
    note.hidden = false;
    gsap.killTweensOf([note, line, button]);
    gsap.set(note, { opacity: 1 });
    if (reduceMotion.matches) {
      gsap.fromTo([line, button], { opacity: 0 }, { opacity: 1, duration: 0.3 });
      return;
    }
    // Waits for the outgoing tiles (0.6s) to mostly clear, then the line
    // rises through its mask like a slate card, the action a beat behind.
    gsap.fromTo(line, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power4.out', delay: 0.45 });
    gsap.fromTo(button, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out', delay: 0.75 });
  }

  // Quick and plain: the incoming tiles are the event, not the note leaving.
  function hide() {
    if (!shown) return;
    shown = false;
    gsap.killTweensOf([note, line, button]);
    gsap.to(note, {
      opacity: 0,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => { note.hidden = true; },
    });
  }

  return { show, hide };
}
