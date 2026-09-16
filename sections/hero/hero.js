import * as THREE from 'three';
import { DitherMaterial } from '../../shared/dither/DitherMaterial.js';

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

  const width = window.innerWidth;
  const height = window.innerHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.z = 100;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const textureLoader = new THREE.TextureLoader();
  const layerData = [
    { url: bgUrl, z: 0 },
    { url: starsUrl, z: 5 },
    { url: moonUrl, z: 10 },
    { url: distantCloudsUrl, z: 20 },
    { url: midCloudsUrl, z: 35 },
    { url: mainCloudUrl, z: 50 },
    { url: foreCloudsUrl, z: 70 }
  ];

  const planes = [];

  layerData.forEach((layer) => {
    textureLoader.load(layer.url, (texture) => {
      const aspect = texture.image.width / texture.image.height;
      const vFov = camera.fov * Math.PI / 180;
      const visibleHeight = 2 * Math.tan(vFov / 2) * (camera.position.z - layer.z);
      // Make it slightly larger to allow parallax scrolling
      const planeHeight = visibleHeight * 1.3; 
      const planeWidth = planeHeight * aspect;

      const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight);
      const material = new THREE.MeshBasicMaterial({ 
        map: texture, 
        transparent: true 
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.z = layer.z;
      
      mesh.userData = { zIndex: layer.z };
      scene.add(mesh);
      planes.push(mesh);
    });
  });

  // Post-processing setup for Dither
  const renderTarget = new THREE.WebGLRenderTarget(width, height);
  const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const orthoScene = new THREE.Scene();
  
  const ditherMaterial = new DitherMaterial();
  ditherMaterial.uniforms.tDiffuse.value = renderTarget.texture;
  ditherMaterial.uniforms.uResolution.value.set(width, height);
  
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ditherMaterial);
  orthoScene.add(quad);

  // Mouse tracking
  const mouse = new THREE.Vector2(-9999, -9999);
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = window.innerHeight - e.clientY;
  });

  let scrollY = window.scrollY;
  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
  });

  function animate() {
    requestAnimationFrame(animate);

    planes.forEach(plane => {
      const depth = 100 - plane.userData.zIndex;
      // Parallax effect
      plane.position.y = (scrollY / depth) * 1.5; 
    });

    ditherMaterial.uniforms.uMouse.value.lerp(mouse, 0.1);

    renderer.setRenderTarget(renderTarget);
    renderer.clear();
    renderer.render(scene, camera);

    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(orthoScene, orthoCamera);
  }

  animate();

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderTarget.setSize(w, h);
    ditherMaterial.uniforms.uResolution.value.set(w, h);
  });
}
