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

    // Track where the mouse ENTERS
    el.addEventListener('mouseenter', (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Set the ripple's origin point to the mouse coordinates
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      
      const globalCursor = document.getElementById('custom-cursor');
      if (globalCursor) {
        globalCursor.classList.add('is-hovering-btn');
        const textSpan = globalCursor.querySelector('.cursor-text');
        if (textSpan) {
          textSpan.textContent = cursor || 'VIEW';
        }
      }
    });
    
    // Track where the mouse LEAVES
    el.addEventListener('mouseleave', (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Move the ripple's origin point before it shrinks away
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      
      const globalCursor = document.getElementById('custom-cursor');
      if (globalCursor) {
        globalCursor.classList.remove('is-hovering-btn');
      }
    });

    this.innerHTML = '';
    this.appendChild(el);
  }
}
customElements.define('industrial-btn', IndustrialButton);
