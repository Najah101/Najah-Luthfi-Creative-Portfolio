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
  
  let textBounds = null;
  let imageWidth = 0;
  let imageHeight = 0;

  if (heroImage && customCursor) {
    if (heroImage.complete) {
      setupHitTest();
    } else {
      heroImage.addEventListener('load', setupHitTest);
    }

    function setupHitTest() {
      const canvas = document.createElement('canvas');
      imageWidth = heroImage.naturalWidth;
      imageHeight = heroImage.naturalHeight;
      
      if (imageWidth === 0 || imageHeight === 0) return;

      canvas.width = imageWidth;
      canvas.height = imageHeight;
      
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(heroImage, 0, 0);
      
      try {
        const data = ctx.getImageData(0, 0, imageWidth, imageHeight).data;
        let minX = imageWidth, maxX = 0, minY = imageHeight, maxY = 0;
        let found = false;
        
        for (let y = 0; y < imageHeight; y++) {
          for (let x = 0; x < imageWidth; x++) {
            const alpha = data[(y * imageWidth + x) * 4 + 3];
            if (alpha > 10) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              found = true;
            }
          }
        }
        
        if (found) {
          textBounds = { minX, maxX, minY, maxY };
        }
      } catch (e) {
        console.warn("Could not read image data for bounding box calculation.", e);
      }
    }
  }

  function animate() {
    requestAnimationFrame(animate);

    // Bounding box hit-testing
    if (textBounds && heroImage && customCursor) {
      const rect = heroImage.getBoundingClientRect();
      
      if (rawMouseX >= rect.left && rawMouseX <= rect.right && 
          rawMouseY >= rect.top && rawMouseY <= rect.bottom) {
          
        const scaleX = imageWidth / rect.width;
        const scaleY = imageHeight / rect.height;
        
        const localX = Math.floor((rawMouseX - rect.left) * scaleX);
        const localY = Math.floor((rawMouseY - rect.top) * scaleY);
        
        if (localX >= textBounds.minX && localX <= textBounds.maxX && 
            localY >= textBounds.minY && localY <= textBounds.maxY) {
          customCursor.classList.add('is-hovering-text');
          if (heroHitArea) heroHitArea.classList.add('is-hovering');
        } else {
          customCursor.classList.remove('is-hovering-text');
          if (heroHitArea) heroHitArea.classList.remove('is-hovering');
        }
      } else {
        customCursor.classList.remove('is-hovering-text');
        if (heroHitArea) heroHitArea.classList.remove('is-hovering');
      }
    }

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
