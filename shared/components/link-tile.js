import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import './link-tile.css';
import { isMobileLayout } from '../layout/layout-mode.js';

gsap.registerPlugin(CustomEase);

// ----------------------------------------------------------------------------
// Link tiles: one cell per contact link, with corner markers and the shared line
// wipe (label → value on hover). Contact's grid and About's last stop both build
// them from shared/content/contact-links.js; each section sets ink, size and
// the lines between cells.
// ----------------------------------------------------------------------------
const CURSOR_LABEL = { mailto: 'COPY', tel: 'CALL' };
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// Appends one tile per link to `container` and returns them in order.
// `className` adds the section's own class; `srStatus` is the live region that
// announces "Email address copied"; `markers: false` leaves out the corner squares.
export function renderLinkTiles(container, links, { className = '', srStatus = null, markers = true } = {}) {
  return links.map((link) => {
    const scheme = link.href.split(':')[0];
    const external = scheme.startsWith('http');

    const tile = document.createElement('a');
    tile.className = `link-tile wipe-host ${className}`.trim();
    tile.href = link.href;
    tile.dataset.cursor = link.copy ? 'COPY' : (CURSOR_LABEL[scheme] ?? 'OPEN');
    if (external) {
      tile.target = '_blank';
      tile.rel = 'noopener noreferrer';
    }
    tile.innerHTML = `
      ${markers ? CORNERS.map((c) => `<span class="link-tile-marker ${c}" aria-hidden="true"></span>`).join('') : ''}
      <div class="wipe-stage">
        <div class="scale-wrap">
          <div class="text-layer layer-default">
            <span class="link-tile-text is-label"></span>
          </div>
          <div class="text-layer layer-hover">
            <span class="link-tile-text is-value"></span>
          </div>
        </div>
      </div>
    `;
    tile.querySelector('.is-label').textContent = link.label;
    tile.querySelector('.is-value').textContent = link.value;
    container.appendChild(tile);

    // On a phone a tap on Email opens the mail app, as every other site's does;
    // copying it there hides the address and leaves the visitor a paste to do
    if (link.copy && !isMobileLayout()) initCopyTile(tile, link.value, srStatus);
    return tile;
  });
}

// The copy tile's GSAP bounce and wipe match the CSS hover's curves, so both
// read the same tokens. "cubic-bezier(a, b, c, d)" → "a,b,c,d" for CustomEase.
// Created on first use, not at import: the token stylesheet has to be applied first.
let easesReady = false;
function ensureEases() {
  if (easesReady) return;
  const tokenEase = (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).match(/-?[\d.]+/g).join(',');
  CustomEase.create('tileBounce', tokenEase('--ease-tile-bounce'));
  CustomEase.create('tileWipe', tokenEase('--ease-out-quart'));
  easesReady = true;
}

// Reduced motion: jump an animation to its end. progress(1) still fires its
// callbacks, so state stays in step.
const settle = (anim) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) anim.progress(1);
  return anim;
};

// ----------------------------------------------------------------------------
// Copy tile: copies its value on click instead of following the link.
// mailto does nothing visible for anyone without a mail app set up (Gmail in
// a browser), so the click copies; the href stays for the fallback and for
// right-click "Copy email address".
// The swap to 'Copied' and back uses the same stationary top-to-bottom
// line-wipe and 0.88 scale bounce as the tile hover.
// ----------------------------------------------------------------------------
function initCopyTile(tile, value, srStatus) {
  if (!navigator.clipboard?.writeText || !value) return;
  ensureEases();

  const scaleWrap = tile.querySelector('.scale-wrap');
  const layerHover = tile.querySelector('.layer-hover');
  let currentSpan = layerHover.querySelector('.link-tile-text');

  const originalText = currentSpan.textContent;
  let currentText = originalText;
  let restoreTimer = null;
  let activeTl = null;

  const playBounce = () => {
    const isHovered = tile.matches(':hover, :focus-visible');
    const targetScale = isHovered ? 0.88 : 1;
    const dipScale = targetScale * 0.86;
    settle(gsap.fromTo(
      scaleWrap,
      { scale: dipScale },
      {
        scale: targetScale,
        duration: 0.51,
        ease: 'tileBounce',
        overwrite: 'auto',
        onComplete: () => gsap.set(scaleWrap, { clearProps: 'transform' }),
      }
    ));
  };

  const makeSpan = (text) => {
    const span = document.createElement('span');
    span.className = 'link-tile-text is-value';
    span.textContent = text;
    return span;
  };

  const transitionTo = (newText, animateBounce = true) => {
    if (activeTl) {
      activeTl.kill();
      activeTl = null;
      const extraSpans = layerHover.querySelectorAll('.link-tile-text');
      extraSpans.forEach((s, idx) => {
        if (idx < extraSpans.length - 1) s.remove();
      });
      currentSpan = layerHover.querySelector('.link-tile-text');
    }

    if (currentText === newText) {
      if (animateBounce) playBounce();
      return;
    }

    const nextSpan = makeSpan(newText);

    // Both texts stack in the layer while one wipes over the other (link-tile.css)
    currentSpan.classList.add('is-swapping');
    nextSpan.classList.add('is-swapping');
    gsap.set(currentSpan, { clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.set(nextSpan, { clipPath: 'inset(0% 0% 100% 0%)' });
    layerHover.appendChild(nextSpan);

    if (animateBounce) playBounce();

    activeTl = gsap.timeline({
      onComplete: () => {
        currentSpan.remove();
        currentSpan = nextSpan;
        currentText = newText;
        activeTl = null;
        nextSpan.classList.remove('is-swapping');
        gsap.set(nextSpan, { clearProps: 'clipPath' });
      },
    });

    activeTl
      .to(currentSpan, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.51, ease: 'tileWipe' }, 0)
      .to(nextSpan, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.51, ease: 'tileWipe' }, 0);

    settle(activeTl);
  };

  const restore = () => {
    restoreTimer = null;
    if (tile.matches(':hover, :focus-visible')) {
      transitionTo(originalText, true);
    } else {
      if (activeTl) {
        activeTl.kill();
        activeTl = null;
      }
      layerHover.innerHTML = '';
      currentSpan = makeSpan(originalText);
      layerHover.appendChild(currentSpan);
      currentText = originalText;
    }
    if (srStatus) srStatus.textContent = '';
  };

  const showCopied = () => {
    if (restoreTimer) restoreTimer.kill();
    transitionTo('Copied', true);
    if (srStatus) srStatus.textContent = 'Email address copied';
    restoreTimer = gsap.delayedCall(1.6, restore);
  };

  tile.addEventListener('click', (e) => {
    e.preventDefault();
    navigator.clipboard.writeText(value)
      .then(showCopied)
      .catch(() => {
        window.location.href = tile.href;
      });
  });
}
