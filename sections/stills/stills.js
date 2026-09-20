import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initStills(lenis) {
  const stillsSection = document.querySelector('.stills-section');
  const canvas = document.getElementById('stills-canvas');
  if (!stillsSection || !canvas) return;

  // Setup Tooltip
  const tooltip = document.createElement('div');
  tooltip.className = 'stills-tooltip';
  document.body.appendChild(tooltip);

  const scene = new THREE.Scene();
  
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const imagePaths = [
    '/stills/Generated Image (4).jpg',
    '/stills/Generated Image (5).jpg',
    '/stills/Generated Image (6).jpg',
    '/stills/Generated Image (7).jpg',
    '/stills/Generated Image (8).jpg',
    '/stills/Generated Image (9).jpg',
    '/stills/Generated Image (10).jpg',
    '/stills/Generated Image (11).jpg',
    '/stills/Generated Image (12).jpg',
    '/stills/Generated Image (13).jpg',
    '/stills/Pixel Stretch (1).jpg',
    '/stills/Pixel Stretch (2).jpg',
    '/stills/Pixel Stretch (3).jpg',
    '/stills/Pixel Stretch (4).png',
    '/stills/Pixel Stretch (5).png'
  ];

  const textureLoader = new THREE.TextureLoader();
  const geometry = new THREE.PlaneGeometry(2.8, 3.73); // Smaller, refined scale
  const cards = [];

  // Extended fan out for the Unveil table-spread look
  const curveOffsetX = 2.4;
  const curveOffsetY = 1.0;
  const curveOffsetZ = -4.5; // Deeper Z spacing

  const vertexShader = `
    varying vec2 vUv;
    varying vec3 vWorldPosition;
    void main() {
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const fragmentShader = `
    uniform sampler2D map;
    uniform float opacity;
    uniform vec3 cameraPos;
    
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      // Rounded Corners SDF
      vec2 p = vUv * 2.0 - 1.0;
      float aspect = 2.8 / 3.73;
      p.x *= aspect;
      
      vec2 size = vec2(aspect, 1.0);
      float radius = 0.04;
      vec2 d = abs(p) - (size - radius);
      float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
      
      // Anti-aliased edge
      float alphaCorner = smoothstep(0.015, -0.015, dist);
      
      // Distance Fade - fades cards smoothly into the background as they get further
      float distToCam = distance(vWorldPosition, cameraPos);
      float alphaFade = clamp(1.0 - (distToCam - 14.0) / 22.0, 0.0, 1.0);
      
      vec4 texColor = texture2D(map, vUv);
      
      gl_FragColor = vec4(texColor.rgb, texColor.a * opacity * alphaCorner * alphaFade);
    }
  `;

  imagePaths.forEach((path, i) => {
    const texture = textureLoader.load(path);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        map: { value: texture },
        opacity: { value: 0.9 },
        cameraPos: { value: camera.position }
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false 
    });

    const mesh = new THREE.Mesh(geometry, material);
    
    // Position cards sequentially forming the fan
    mesh.position.x = i * curveOffsetX;
    mesh.position.y = i * curveOffsetY;
    mesh.position.z = i * curveOffsetZ; 

    // Slight rotation to face inward towards the camera
    mesh.rotation.y = -0.12;
    mesh.rotation.x = -0.04;
    mesh.rotation.z = (Math.random() - 0.5) * 0.04; 
    
    mesh.userData = {
      title: path.split('/').pop().split('.')[0].toUpperCase(),
      duration: 'N/A',
      categories: 'Stills',
      basePosition: mesh.position.clone(),
      baseRotation: mesh.rotation.clone()
    };

    scene.add(mesh);
    cards.push(mesh);
  });

  const cameraOffsetX = 1.8;
  const cameraOffsetY = 0.5;
  const cameraOffsetZ = 12.0; 
  
  camera.position.set(cameraOffsetX, cameraOffsetY, cameraOffsetZ);

  // GSAP ScrollTrigger for Pinning and Progress
  let scrollProgress = 0;
  
  ScrollTrigger.create({
    trigger: stillsSection,
    start: 'top top',
    end: '+=600%', // Slower, smoother flight
    pin: true,
    scrub: 1, 
    onUpdate: (self) => {
      scrollProgress = self.progress;
    }
  });

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-9999, -9999);
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let hoveredCard = null;

  window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    targetMouseX = (e.clientX - window.innerWidth / 2) / window.innerWidth;
    targetMouseY = (e.clientY - window.innerHeight / 2) / window.innerHeight;
    
    // Update tooltip position
    if (hoveredCard) {
      tooltip.style.left = e.clientX + 20 + 'px';
      tooltip.style.top = e.clientY + 20 + 'px';
    }
  });

  window.addEventListener('click', () => {
    if (hoveredCard) {
      const mockItem = document.createElement('div');
      mockItem.dataset.title = hoveredCard.userData.title;
      mockItem.dataset.duration = hoveredCard.userData.duration;
      mockItem.dataset.categories = hoveredCard.userData.categories;
      
      const img = document.createElement('img');
      img.src = hoveredCard.material.uniforms.map.value.image ? hoveredCard.material.uniforms.map.value.image.src : '';
      mockItem.appendChild(img);

      window.dispatchEvent(new CustomEvent('open-video-detail', { 
        detail: { item: mockItem } 
      }));
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function animate() {
    requestAnimationFrame(animate);

    const virtualIndex = scrollProgress * (cards.length + 1.5);
    
    const cameraBaseX = virtualIndex * curveOffsetX;
    const cameraBaseY = virtualIndex * curveOffsetY;
    const cameraBaseZ = virtualIndex * curveOffsetZ; 

    const targetX = cameraBaseX + cameraOffsetX;
    const targetY = cameraBaseY + cameraOffsetY;
    const targetZ = cameraBaseZ + cameraOffsetZ;

    camera.position.x += (targetX - camera.position.x) * 0.08;
    camera.position.y += (targetY - camera.position.y) * 0.08;
    camera.position.z += (targetZ - camera.position.z) * 0.08;

    currentMouseX += (targetMouseX - currentMouseX) * 0.1;
    currentMouseY += (targetMouseY - currentMouseY) * 0.1;
    camera.rotation.y = -currentMouseX * 0.15;
    camera.rotation.x = -currentMouseY * 0.15;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(cards);

    cards.forEach(card => {
      // Pass updated camera position to shader for distance fading
      card.material.uniforms.cameraPos.value.copy(camera.position);
      card.material.uniforms.opacity.value += (0.9 - card.material.uniforms.opacity.value) * 0.1;
      card.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
    });

    if (intersects.length > 0) {
      document.body.style.cursor = 'pointer';
      if (hoveredCard !== intersects[0].object) {
        hoveredCard = intersects[0].object;
        tooltip.innerText = hoveredCard.userData.title;
        tooltip.style.opacity = '1';
      }
      
      hoveredCard.material.uniforms.opacity.value += (1.0 - hoveredCard.material.uniforms.opacity.value) * 0.15;
      hoveredCard.scale.lerp(new THREE.Vector3(1.04, 1.04, 1.04), 0.15);
      
      hoveredCard.position.z += (hoveredCard.userData.basePosition.z + 0.4 - hoveredCard.position.z) * 0.1;
      hoveredCard.position.x += (hoveredCard.userData.basePosition.x - 0.1 - hoveredCard.position.x) * 0.1;
    } else {
      document.body.style.cursor = 'default';
      hoveredCard = null;
      tooltip.style.opacity = '0';
      
      cards.forEach(card => {
        card.position.z += (card.userData.basePosition.z - card.position.z) * 0.1;
        card.position.x += (card.userData.basePosition.x - card.position.x) * 0.1;
      });
    }

    renderer.render(scene, camera);
  }

  animate();
}
