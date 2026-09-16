import * as THREE from 'three';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  
  varying vec2 vUv;

  float bayer4x4(vec2 p) {
      vec2 p4 = floor(mod(p, 4.0));
      float x = p4.x;
      float y = p4.y;
      
      float m = 
          (y==0.0 && x==0.0) ? 0.0/16.0 :
          (y==0.0 && x==1.0) ? 8.0/16.0 :
          (y==0.0 && x==2.0) ? 2.0/16.0 :
          (y==0.0 && x==3.0) ? 10.0/16.0 :
          (y==1.0 && x==0.0) ? 12.0/16.0 :
          (y==1.0 && x==1.0) ? 4.0/16.0 :
          (y==1.0 && x==2.0) ? 14.0/16.0 :
          (y==1.0 && x==3.0) ? 6.0/16.0 :
          (y==2.0 && x==0.0) ? 3.0/16.0 :
          (y==2.0 && x==1.0) ? 11.0/16.0 :
          (y==2.0 && x==2.0) ? 1.0/16.0 :
          (y==2.0 && x==3.0) ? 9.0/16.0 :
          (y==3.0 && x==0.0) ? 15.0/16.0 :
          (y==3.0 && x==1.0) ? 7.0/16.0 :
          (y==3.0 && x==2.0) ? 13.0/16.0 :
          5.0/16.0;
      return m;
  }

  float luminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    float lum = luminance(texel.rgb);

    // Calculate distance to mouse for the flashlight effect
    // uMouse is passed as pixel coordinates
    vec2 p = gl_FragCoord.xy;
    float dist = distance(p, uMouse);
    
    // Flashlight logic: brighter near mouse, darker further away
    // We adjust the luminance
    float radius = uResolution.y * 0.4; // Flashlight radius based on screen height
    float falloff = smoothstep(radius, 0.0, dist);
    
    // Boost luminance near mouse
    float adjustedLum = clamp(lum + (falloff * 0.5) - (1.0 - falloff) * 0.4, 0.0, 1.0);

    // Apply Bayer Matrix Thresholding
    // We can scale the bayer size by dividing gl_FragCoord to make dots bigger/smaller
    float ditherScale = 2.0; 
    float dither = bayer4x4(gl_FragCoord.xy / ditherScale);
    
    vec3 outColor = (adjustedLum < dither) ? vec3(0.0) : vec3(1.0);
    
    gl_FragColor = vec4(outColor, 1.0);
  }
`;

export class DitherMaterial extends THREE.ShaderMaterial {
  constructor() {
    super({
      uniforms: {
        tDiffuse: { value: null },
        uResolution: { value: new THREE.Vector2() },
        uMouse: { value: new THREE.Vector2(-9999, -9999) } // default offscreen
      },
      vertexShader,
      fragmentShader
    });
  }
}
