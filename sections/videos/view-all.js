import gsap from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

export function initViewAll(lenis) {
  const viewAllBtn = document.getElementById('view-all-btn');
  const viewAllSection = document.getElementById('view-all-works');
  
  if (!viewAllBtn || !viewAllSection) return;

  function openViewAll(e) {
    if (e) e.preventDefault();
    
    // Lock background scroll
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();

    // Notify the app that the view-all section is open
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: true } }));

    // Wipe animation from bottom
    gsap.to(viewAllSection, {
      y: 0,
      duration: 1.2,
      ease: "expo.inOut"
    });
  }

  // Attach to window so the nav logo can trigger it
  window.closeViewAll = function(e) {
    if (e) e.preventDefault();
    
    // Unlock background scroll
    document.body.style.overflow = '';
    if (lenis) lenis.start();

    // Notify the app that the view-all section is closed
    window.dispatchEvent(new CustomEvent('viewAllStateChange', { detail: { isOpen: false } }));

    // Wipe animation back down
    gsap.to(viewAllSection, {
      y: "100%",
      duration: 1.2,
      ease: "expo.inOut"
    });
  };

  viewAllBtn.addEventListener('click', openViewAll);

  // Filtering Logic
  const filterPills = document.querySelectorAll('.filter-pill');
  const gridItems = document.querySelectorAll('.view-all-grid .grid-item');
  
  if (filterPills.length > 0 && gridItems.length > 0) {
    let activeFilters = new Set();

    filterPills.forEach(pill => {
      // 1. Structure the pill for the ripple effect
      const text = pill.textContent;
      pill.innerHTML = `<span class="pill-text">${text}</span>`;
      
      const ripple = document.createElement('span');
      ripple.classList.add('pill-ripple');
      pill.appendChild(ripple);

      pill.addEventListener('click', (e) => {
        // Find click coordinates relative to the pill
        const rect = pill.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Update the origin point of the ripple
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;

        const filter = pill.getAttribute('data-filter');
        
        // Toggle active state
        if (activeFilters.has(filter)) {
          activeFilters.delete(filter);
          pill.classList.remove('active');
        } else {
          activeFilters.add(filter);
          pill.classList.add('active');
        }

        // Capture current state of grid items
        const state = Flip.getState(gridItems);

        // Filter items
        gridItems.forEach(item => {
          const itemCategories = item.getAttribute('data-categories') ? item.getAttribute('data-categories').split(',') : [];
          
          let shouldShow = false;
          if (activeFilters.size === 0) {
            shouldShow = true; // Show all if no filters selected
          } else {
            // OR logic: true if item has at least one of the active filters
            shouldShow = itemCategories.some(cat => activeFilters.has(cat));
          }

          if (shouldShow) {
            item.style.display = '';
          } else {
            item.style.display = 'none';
          }
        });

        // Animate the layout change
        Flip.from(state, {
          duration: 0.8,
          ease: 'power3.inOut',
          absolute: true, // Prevents layout jumping during removal
          stagger: 0.02,
          onEnter: elements => gsap.fromTo(elements, 
            { opacity: 0, scale: 0.8 }, 
            { opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' }
          ),
          onLeave: elements => gsap.to(elements, 
            { opacity: 0, scale: 0.8, duration: 0.8, ease: 'power3.inOut' }
          )
        });
      });
    });
  }
}
