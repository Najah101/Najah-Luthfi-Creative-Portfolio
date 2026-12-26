// --------------------------------------------------------------------------
// Fullscreen fragment shader on a canvas, in raw WebGL
// --------------------------------------------------------------------------
// The site's two shaders (the liquid background, All Stills' grid) are each one
// full-screen fragment shader, which is all this draws: one screen quad, no
// index buffer, no camera. It replaced Three.js, which shipped a third of the
// JS bundle for that one quad.
//
// Matches what Three did, so the picture is the same pixel for pixel (checked
// by rendering both side by side, 2026-11-01): the same quad (QUAD), the same
// context attributes (alpha, premultiplied, no MSAA, default GPU choice), the
// canvas sized like WebGLRenderer.setSize (backing store floored to size ×
// pixel ratio, CSS size in px), `precision highp float` prepended, and no
// colour-space conversion (Three's ShaderMaterial adds none either).
//
//   const fx = createFullscreenShader(canvas, { fragment, uniforms: { uTime: 0, uMouse: [0.5, 0.5] } });
//   fx.resize(); fx.set('uTime', t); fx.render();
//
// The fragment source gets `varying vec2 vUv` (0..1, origin bottom left) and
// declares its own uniforms. Uniform values are numbers (float) or arrays of
// 2–4 numbers (vec2–vec4). `textures` maps sampler2D names to an image source
// (the hero intro passes its <video>); each render() uploads the source's
// current picture, top row at vUv.y = 1, colour as is (straight, not
// premultiplied). A source with no picture yet is skipped. A lost context draws
// nothing (the CSS background under the canvas shows) until the browser
// restores it, then rebuilds.

const VERTEX = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

// Two triangles in THREE.PlaneGeometry's own order. One big triangle covers the
// screen as well, but it interpolates vUv with different rounding, and the
// background's grain (a sin hash of vUv) amplifies the last bit into a
// different noise pattern. This order reproduces Three's pattern exactly.
const QUAD = new Float32Array([-1, 1, -1, -1, 1, 1, -1, -1, 1, -1, 1, 1]);

const UNIFORM_SETTERS = ['uniform1f', 'uniform2fv', 'uniform3fv', 'uniform4fv'];

export function createFullscreenShader(canvas, { fragment, uniforms = {}, textures = {}, maxPixelRatio = 2 }) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false, // a screen quad has no edges on screen; shaders anti-alias themselves
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  const values = { ...uniforms };
  let program = null;
  let locations = {};
  let samplers = [];
  let lost = !gl;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(`fullscreen-shader: ${gl.getShaderInfoLog(shader)}`);
    }
    return shader;
  }

  function build() {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `precision highp float;\nvarying vec2 vUv;\n${fragment}`));
    gl.bindAttribLocation(program, 0, 'position');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`fullscreen-shader: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    locations = {};
    for (const name of Object.keys(values)) locations[name] = gl.getUniformLocation(program, name);

    // One texture unit per sampler. Clamped, linear and no mipmaps: WebGL 1
    // allows nothing else on a texture whose sides aren't powers of two.
    samplers = Object.entries(textures).map(([name, source], unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
      return { source, texture, unit };
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // A video before its first frame (readyState < HAVE_CURRENT_DATA) has nothing
  // to upload, and texImage2D would throw or upload black
  function uploadTextures() {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); // vUv's origin is bottom left
    for (const { source, texture, unit } of samplers) {
      if (source.readyState !== undefined && source.readyState < 2) continue;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
  }

  function upload(name) {
    const loc = locations[name];
    if (!loc) return;
    const v = values[name];
    if (typeof v === 'number') gl.uniform1f(loc, v);
    else gl[UNIFORM_SETTERS[v.length - 1]](loc, v);
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // asks the browser to restore it
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    program = null; // the old one died with the context; render() rebuilds
    render();
  });

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * ratio);
    canvas.height = Math.floor(h * ratio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    if (!lost) gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // Compiled on the first draw, not at creation, as Three did: the background
  // is created at load but first draws only once the hero's sky clears, and
  // compiling its looping shader up front blocked the hero's first paint (LCP
  // 4.8 → 9.7 s at 6× CPU)
  function render() {
    if (lost) return;
    if (!program) build();
    for (const name in values) upload(name);
    uploadTextures();
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  return {
    // Arrays are copied (into the stored one, so a per-frame set allocates
    // nothing), so callers can keep mutating their own
    set(name, value) {
      const cur = values[name];
      if (typeof value === 'number') values[name] = value;
      else if (Array.isArray(cur) && cur.length === value.length) for (let i = 0; i < value.length; i++) cur[i] = value[i];
      else values[name] = [...value];
    },
    render,
    resize,
    // No WebGL (blocked, or no GPU): render() draws nothing, so a caller with
    // no other way to show its picture checks this first
    supported: Boolean(gl),
    destroy() {
      if (!lost) gl.getExtension('WEBGL_lose_context')?.loseContext();
      lost = true;
    },
  };
}
