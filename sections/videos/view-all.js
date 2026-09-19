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

  // Global State for Grid
  const gridItems = document.querySelectorAll('.view-all-grid .grid-item');
  const filterPills = document.querySelectorAll('.filter-pill');
  const sortToggle = document.querySelector('.sort-toggle:not(.aspect-toggle)');
  const aspectToggle = document.querySelector('.aspect-toggle');
  
  if (gridItems.length === 0) return;

  const gridContainer = document.querySelector('.view-all-grid');
  let itemsArray = Array.from(gridItems);
  
  let activeFilters = new Set();
  let activeAspect = 'default';

  // Centralized Grid Update
  function updateGrid(state) {
    itemsArray.forEach(item => {
      const itemCategories = item.getAttribute('data-categories') ? item.getAttribute('data-categories').split(',') : [];
      const itemAspect = item.getAttribute('data-aspect-ratio');
      
      let categoryMatch = false;
      if (activeFilters.size === 0) {
        categoryMatch = true;
      } else {
        categoryMatch = itemCategories.some(cat => activeFilters.has(cat));
      }

      let aspectMatch = true;
      if (activeAspect !== 'default') {
        aspectMatch = (itemAspect === activeAspect);
      }

      if (categoryMatch && aspectMatch) {
        item.style.display = '';
      } else {
        item.style.display = 'none';
      }
    });

    Flip.from(state, {
      duration: 0.8,
      ease: 'power3.inOut',
      absolute: true, // Prevents layout jumping
      stagger: 0.02,
      onEnter: elements => gsap.fromTo(elements, 
        { opacity: 0, scale: 0.8 }, 
        { opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' }
      ),
      onLeave: elements => gsap.to(elements, 
        { opacity: 0, scale: 0.8, duration: 0.8, ease: 'power3.inOut' }
      )
    });
  }

  // 1. Category Filtering
  if (filterPills.length > 0) {
    filterPills.forEach(pill => {
      const text = pill.textContent;
      pill.innerHTML = `<span class="pill-text">${text}</span>`;
      const ripple = document.createElement('span');
      ripple.classList.add('pill-ripple');
      pill.appendChild(ripple);

      pill.addEventListener('click', (e) => {
        const rect = pill.getBoundingClientRect();
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;

        const filter = pill.getAttribute('data-filter');
        if (activeFilters.has(filter)) {
          activeFilters.delete(filter);
          pill.classList.remove('active');
        } else {
          activeFilters.add(filter);
          pill.classList.add('active');
        }

        const state = Flip.getState(itemsArray);
        updateGrid(state);
      });
    });
  }

  // 2. Aspect Ratio Filtering
  if (aspectToggle) {
    aspectToggle.addEventListener('click', () => {
      let currentState = aspectToggle.getAttribute('data-aspect-state');
      let nextState = 'default';
      
      if (currentState === 'default') {
        nextState = '16:9';
      } else if (currentState === '16:9') {
        nextState = '9:16';
      } else {
        nextState = 'default';
      }
      
      aspectToggle.setAttribute('data-aspect-state', nextState);
      activeAspect = nextState;
      
      const state = Flip.getState(itemsArray);
      updateGrid(state);
    });
  }

  // 3. Duration Sorting
  if (sortToggle) {
    sortToggle.addEventListener('click', () => {
      let currentState = sortToggle.getAttribute('data-sort-state');
      let nextState = 'none';
      
      if (currentState === 'none') {
        nextState = 'asc';
      } else if (currentState === 'asc') {
        nextState = 'desc';
      } else if (currentState === 'desc') {
        nextState = 'none';
      }

      sortToggle.setAttribute('data-sort-state', nextState);

      const state = Flip.getState(itemsArray);

      itemsArray.sort((a, b) => {
        if (nextState === 'asc') {
          return parseInt(a.getAttribute('data-duration')) - parseInt(b.getAttribute('data-duration'));
        } else if (nextState === 'desc') {
          return parseInt(b.getAttribute('data-duration')) - parseInt(a.getAttribute('data-duration'));
        } else {
          return parseInt(a.getAttribute('data-original-index')) - parseInt(b.getAttribute('data-original-index'));
        }
      });

      // Physically reorder DOM nodes
      itemsArray.forEach(item => gridContainer.appendChild(item));

      // Trigger Flip
      updateGrid(state);
    });
  }
}
