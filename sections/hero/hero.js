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

  let rawMouseX = window.innerWidth / 2;
  let rawMouseY = window.innerHeight / 2;
  let maskX = rawMouseX;
  let maskY = rawMouseY;

  window.addEventListener('mousemove', (e) => {
    rawMouseX = e.clientX;
    rawMouseY = e.clientY;
    // Normalize mouse position to range -0.5 to 0.5
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
  }, { passive: true });

  const heroImage = document.querySelector('.hero-image-title');
  const customCursor = document.getElementById('custom-cursor');
  const heroHitArea = document.querySelector('.hero-text-hit-area');
  
  if (heroHitArea && customCursor) {
    heroHitArea.addEventListener('mouseenter', () => {
      customCursor.classList.add('is-hovering-text');
      heroHitArea.classList.add('is-hovering');
    });
    heroHitArea.addEventListener('mouseleave', () => {
      customCursor.classList.remove('is-hovering-text');
      customCursor.classList.remove('is-revealed-cursor');
      heroHitArea.classList.remove('is-hovering');
      heroHitArea.classList.remove('is-revealed'); // Revert when leaving hover area
    });

    heroHitArea.addEventListener('click', () => {
      const isRevealed = heroHitArea.classList.toggle('is-revealed');
      if (isRevealed) {
        customCursor.classList.add('is-revealed-cursor');
        customCursor.classList.add('is-hovering-text'); // Ensure it stays a circle
      } else {
        customCursor.classList.remove('is-revealed-cursor');
      }
    });
  }

  function updateImageHeight() {
    if (heroImage) {
      document.body.style.setProperty('--hero-image-height', `${heroImage.offsetHeight}px`);
    }
  }
  window.addEventListener('resize', updateImageHeight, { passive: true });
  if (heroImage) {
    if (heroImage.complete) {
      updateImageHeight();
    } else {
      heroImage.addEventListener('load', updateImageHeight);
    }
  }

  function animate() {
    requestAnimationFrame(animate);

    // Smooth linear interpolation (lerp)
    currentX += (mouseX - currentX) * 0.05;
    currentY += (mouseY - currentY) * 0.05;

    if (heroHitArea) {
      maskX += (rawMouseX - maskX) * 0.15;
      maskY += (rawMouseY - maskY) * 0.15;

      const rect = heroHitArea.getBoundingClientRect();
      const localX = maskX - rect.left;
      const localY = maskY - rect.top;
      heroHitArea.style.setProperty('--mouse-x', `${localX}px`);
      heroHitArea.style.setProperty('--mouse-y', `${localY}px`);
    }

    layers.forEach(layer => {
      // Move layers opposite to mouse direction for 3D effect
      // Higher speed = closer to camera = moves more
      const xPos = currentX * layer.speed * -40;
      const yPos = currentY * layer.speed * -40;
      layer.el.style.transform = `translate3d(${xPos}px, ${yPos}px, 0)`;
    });


  }

  animate();
}
