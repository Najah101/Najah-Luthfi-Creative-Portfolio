// Import assets so Vite bundles them correctly
import bgUrl from '../../resources/Hero BG/Layers/BG.png';
import starsUrl from '../../resources/Hero BG/Layers/Stars.png';
import moonUrl from '../../resources/Hero BG/Layers/Moon.png';
import distantCloudsUrl from '../../resources/Hero BG/Layers/Distant CloudS.png';
import midCloudsUrl from '../../resources/Hero BG/Layers/Midground Clouds.png';
import mainCloudUrl from '../../resources/Hero BG/Layers/Main Cloud.png';
import foreCloudsUrl from '../../resources/Hero BG/Layers/Foreground Clouds.png';

export function initHero(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const layerData = [
    { url: bgUrl, z: 0, speed: 0.01 },             // L1 SKY
    { url: starsUrl, z: 5, speed: 0.05 },          // L2 STARS
    { url: moonUrl, z: 10, speed: 0.05 },          // L2 MOON
    { url: distantCloudsUrl, z: 20, speed: 0.15 }, // L3 FAR CLOUDS
    { url: mainCloudUrl, z: 30, speed: 0.3 },      // L4 MAIN CLOUD TOWER
    { url: midCloudsUrl, z: 40, speed: 0.6 },      // L5 MIDGROUND CLOUDS
    { url: foreCloudsUrl, z: 50, speed: 1.2 }      // L6 FOREGROUND CLOUDS
  ];

  const layers = [];

  layerData.forEach((layer) => {
    const el = document.createElement('div');
    el.classList.add('hero-layer');
    el.style.backgroundImage = `url("${layer.url}")`;
    el.style.zIndex = layer.z;
    container.appendChild(el);
    layers.push({ el, speed: layer.speed });
  });

  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  // Mask logic variables
  const hitArea = document.querySelector('.hero-text-hit-area');
  const baseTitle = document.querySelector('.base-title');
  const blurredTitleWrapper = document.querySelector('.blurred-title-wrapper');
  const matteContainer = document.querySelector('.hero-matte-container');
  const customCursor = document.getElementById('custom-cursor');
  
  let targetMaskRadius = 0;
  let currentMaskRadius = 0;
  let localMouseX = window.innerWidth / 2;
  let localMouseY = window.innerHeight / 2;
  let currentLocalX = window.innerWidth / 2;
  let currentLocalY = window.innerHeight / 2;

  window.addEventListener('mousemove', (e) => {
    // Normalize mouse position to range -0.5 to 0.5
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
    
    if (hitArea) {
      const rect = hitArea.getBoundingClientRect();
      localMouseX = e.clientX - rect.left;
      localMouseY = e.clientY - rect.top;
    }
  }, { passive: true });

  if (hitArea) {
    hitArea.addEventListener('mouseenter', () => {
      targetMaskRadius = 43; // 86px diameter circle
      if (customCursor) customCursor.classList.add('is-hovering-text');
    });
    
    hitArea.addEventListener('mouseleave', () => {
      targetMaskRadius = 0;
      if (customCursor) customCursor.classList.remove('is-hovering-text');
    });
  }

  function animate() {
    requestAnimationFrame(animate);

    // Smooth linear interpolation (lerp)
    currentX += (mouseX - currentX) * 0.05;
    currentY += (mouseY - currentY) * 0.05;

    layers.forEach(layer => {
      // Move layers opposite to mouse direction for 3D effect
      // Higher speed = closer to camera = moves more
      const xPos = currentX * layer.speed * -40;
      const yPos = currentY * layer.speed * -40;
      layer.el.style.transform = `translate3d(${xPos}px, ${yPos}px, 0)`;
    });

    if (hitArea && baseTitle && matteContainer) {
      currentMaskRadius += (targetMaskRadius - currentMaskRadius) * 0.15;
      currentLocalX += (localMouseX - currentLocalX) * 0.15;
      currentLocalY += (localMouseY - currentLocalY) * 0.15;

      if (currentMaskRadius > 0.1) {
        // Crisp base text hides inside circle (R) but is fully visible everywhere else
        const baseMask = `radial-gradient(circle at ${currentLocalX}px ${currentLocalY}px, transparent ${currentMaskRadius}px, black ${currentMaskRadius + 1}px)`;
        
        // Blurred text is visible ONLY between R and R+25 (creates the glowing blurred halo)
        const blurredMask = `radial-gradient(circle at ${currentLocalX}px ${currentLocalY}px, transparent ${currentMaskRadius}px, black ${currentMaskRadius + 5}px, transparent ${currentMaskRadius + 25}px)`;
        
        // Matte text is visible ONLY inside R
        const matteMask = `radial-gradient(circle at ${currentLocalX}px ${currentLocalY}px, black ${currentMaskRadius - 2}px, transparent ${currentMaskRadius}px)`;
        
        baseTitle.style.webkitMaskImage = baseMask;
        baseTitle.style.maskImage = baseMask;
        
        if (blurredTitleWrapper) {
          blurredTitleWrapper.style.webkitMaskImage = blurredMask;
          blurredTitleWrapper.style.maskImage = blurredMask;
          blurredTitleWrapper.style.opacity = 1;
        }

        matteContainer.style.webkitMaskImage = matteMask;
        matteContainer.style.maskImage = matteMask;
        matteContainer.style.opacity = 1;

      } else {
        baseTitle.style.webkitMaskImage = 'none';
        baseTitle.style.maskImage = 'none';
        matteContainer.style.opacity = 0;
        if (blurredTitleWrapper) blurredTitleWrapper.style.opacity = 0;
      }
    }
  }

  animate();
}
