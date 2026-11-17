class IndustrialButton extends HTMLElement {
  connectedCallback() {
    if (this.querySelector('.industrial-btn')) return;
    const href = this.getAttribute('href');
    const type = this.getAttribute('type');
    const text = this.innerHTML.trim() || 'CLICK HERE';
    const cursor = this.getAttribute('data-cursor');
    
    // Determine whether to render an <a> or a <button>
    const el = href ? document.createElement('a') : document.createElement('button');
    if (href) el.href = href;
    if (type) el.type = type;
    el.className = 'industrial-btn';
    if (cursor) el.setAttribute('data-cursor', cursor);
    
    // Inject the internal structure and animated arrow SVG
    el.innerHTML = `
      <div class="btn-content">
        <span class="btn-text">${text}</span>
        <span class="btn-arrow">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animated-arrow">
            <path class="arrow-line" d="M0,12 L22,12" />
            <path class="arrow-head-1" d="M22,12 L14,4" />
            <path class="arrow-head-2" d="M22,12 L14,20" />
          </svg>
        </span>
      </div>
    `;
    
    // Create and inject the ripple element inside the button
    const ripple = document.createElement('span');
    ripple.classList.add('btn-ripple');
    el.appendChild(ripple);

    // Puts the ripple's origin under the pointer. Mouse and rect are in screen px,
    // but left/top are in the button's own px, which a zoomed ancestor (the hero
    // scales its buttons with zoom) shrinks: divide the zoom back out.
    const placeRipple = (e) => {
      const rect = el.getBoundingClientRect();
      const zoom = el.currentCSSZoom || 1;
      ripple.style.left = `${(e.clientX - rect.left) / zoom}px`;
      ripple.style.top = `${(e.clientY - rect.top) / zoom}px`;
    };

    // Grows from where the mouse enters, shrinks back towards where it leaves
    el.addEventListener('mouseenter', placeRipple);
    el.addEventListener('mouseleave', placeRipple);
    // A finger never enters: the press is the fill on a touch screen (CSS
    // :active, mobile layout), so it grows from where the finger lands
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') placeRipple(e); });

    this.innerHTML = '';
    this.appendChild(el);
  }
}
customElements.define('industrial-btn', IndustrialButton);

// Mobile Safari only applies :active (the press state above) once some touch
// listener exists on the page; an empty passive one is enough and costs nothing
document.addEventListener('touchstart', () => {}, { passive: true });
