// Hero layers pipeline: masters in hero-layers/ → web sizes in resources/Hero BG/Layers/.
//
//   npm run media:hero              encode new or changed masters
//   npm run media:hero -- --force   re-encode everything
//
// hero-layers/ is Najah's gitignored master folder (5504×3072 upscales, ~35 MB). The
// cloud and star masters come from image generators that can't draw transparency, so
// they arrive on white and are keyed here. Each layer becomes three WebP files that
// hero.js picks between by screen size:
//   <slug>-1920.webp   1080p screens and 1080p laptops at 125% scaling
//   <slug>-2560.webp   1x screens up to ~2560 device px
//   <slug>-3840.webp   Retina laptops, 4K and anything wider
//
// Most of each cloud, star and moon frame is transparent, and a full frame still
// costs full-frame decode memory (the moon is 0.3% of its frame). So each layer is
// cropped to its painted box after resizing, and the box goes into layers.json,
// which hero.js reads to put the crop back exactly where it sat in the frame.
//
// The title lockup rides along: its master is resources/Najah Luthfi.png (the brand
// file, kept in git), shown at up to 800 CSS px, so 1600 covers 2x screens and 2400
// the sharpest; index.html picks between them with srcset. Not cropped.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MASTER_DIR = 'hero-layers';
const OUT_DIR = 'resources/Hero BG/Layers';
const WIDTHS = [1920, 2560, 3840];
const QUALITY = 85; // the halftone dots smear below ~80
const BOXES_FILE = path.join(OUT_DIR, 'layers.json');
// Transparent pixels kept around each crop. The browser's image filter reads a
// couple of pixels past each sample, and past the image's edge it repeats the edge
// pixel; with clear pixels there, the rim samples exactly as it did in the full frame.
const CROP_MARGIN = 4;
// WebP codes 16 px macroblocks. A crop starting off that grid cuts every block
// differently and the halftone dots come out of the lossy encode visibly changed;
// on the grid they match the full-frame encode.
const MACROBLOCK = 16;
const alignDown = (v) => Math.floor(v / MACROBLOCK) * MACROBLOCK;

// key: 'none'   opaque, encode as is (the sky)
//      'alpha'  master already has transparency (the moon)
//      'flood'  clouds: remove the white connected to the image border
//      'global' remove white everywhere: the stars (tiny separate shapes) and the
//               distant clouds, whose enclosed white gaps are sky showing through
const LAYERS = [
  // avif: also encode an AVIF at this quality, served first with the WebP as fallback.
  // Only the sky: AVIF is half the WebP's size on its smooth gradient and closer to
  // the source (mean error 0.54 vs 0.94), but on the clouds' halftone dots it needs
  // quality ~75–80 to match WebP 85, where it is no smaller (10.7d, 2026-11-02)
  { master: 'BG.jpg', slug: 'sky', key: 'none', avif: 60 },
  { master: 'Stars.jpg', slug: 'stars', key: 'global' },
  { master: 'Moon.png', slug: 'moon', key: 'alpha' },
  { master: 'Distant Clouds.jpg', slug: 'distant-clouds', key: 'global' },
  { master: 'Main Clouds.jpg', slug: 'main-cloud', key: 'flood' },
  { master: 'Midground Clouds.jpg', slug: 'midground-clouds', key: 'flood' },
  { master: 'Foreground Clouds.jpg', slug: 'foreground-clouds', key: 'flood' },
  // No spaces in the output folder: srcset splits its URLs on whitespace
  { master: 'Najah Luthfi.png', slug: 'title', key: 'alpha', masterDir: 'resources', outDir: 'resources/hero-title', widths: [1600, 2400], crop: false,
    // The lockup's soft blurred edges hide compression: Najah compared 85/90 against
    // this at real size on the sky (2026-11-02) and saw no difference; half the bytes
    quality: 65, alphaQuality: 50 }
];

// Distance from white = how far the darkest channel sits below 255. Measured on the
// masters: the background is within 8 of white (upscaler grain, faint tile seams ≤3),
// the clouds' cream highlights sit 20–30 off it.
const CLEAR = 6;       // at or below: fully transparent
const FLOOD = 14;      // clouds: the border flood spreads through anything below this
const SOLID = 20;      // stars: at or above this, fully opaque
const MIN_ISLAND = 400; // clouds: solid specks smaller than this (px) are grain, not art
// The clouds' cream highlight, sampled from the main cloud. White the flood can't reach
// is a real highlight, but pure white beside cream glows on the night sky, so it's
// tinted toward this, fading out by PAPER_FADE so darker ink is left alone.
const PAPER = [250, 240, 226];
const PAPER_FADE = [4, 24];

const force = process.argv.includes('--force');
const isFresh = (out, master) => existsSync(out) && statSync(out).mtimeMs >= statSync(master).mtimeMs;

function distances(rgb, n) {
  const dist = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 3;
    dist[p] = Math.max(255 - rgb[i], 255 - rgb[i + 1], 255 - rgb[i + 2]);
  }
  return dist;
}

// Clouds. Background = near-white reachable from the image border, so white enclosed
// by a cloud stays solid instead of punching a hole through to the sky; the cream
// highlights stop the flood. Then any small solid component left floating in the
// background is upscaler grain and goes clear.
function floodAlpha(dist, w, h) {
  const n = w * h;
  const bg = new Uint8Array(n); // 0 cloud, 1 background, 2 removed speck
  const stack = new Int32Array(n);
  let top = 0;
  const seed = q => { if (!bg[q] && dist[q] < FLOOD) { bg[q] = 1; stack[top++] = q; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (top) {
    const q = stack[--top], x = q % w;
    if (x > 0) seed(q - 1);
    if (x < w - 1) seed(q + 1);
    if (q >= w) seed(q - w);
    if (q < n - w) seed(q + w);
  }

  // Each component is walked to the end before it's judged: stopping early at
  // MIN_ISLAND leaves the rest unvisited, and it gets misread as many small specks
  const seen = new Uint8Array(n);
  const members = new Int32Array(n);
  for (let p = 0; p < n; p++) {
    if (bg[p] || seen[p]) continue;
    let count = 0;
    top = 0; stack[top++] = p; seen[p] = 1;
    while (top) {
      const q = stack[--top], x = q % w;
      members[count++] = q;
      const visit = r => { if (!bg[r] && !seen[r]) { seen[r] = 1; stack[top++] = r; } };
      if (x > 0) visit(q - 1);
      if (x < w - 1) visit(q + 1);
      if (q >= w) visit(q - w);
      if (q < n - w) visit(q + w);
    }
    if (count < MIN_ISLAND) for (let k = 0; k < count; k++) bg[members[k]] = 2;
  }

  // The background ramps CLEAR..FLOOD, which anti-aliases the rim; the rest is solid
  const alpha = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    alpha[p] = bg[p] === 2 ? 0 : bg[p] ? ramp(dist[p], CLEAR, FLOOD) : 1;
  }
  return alpha;
}

function globalAlpha(dist, n) {
  const alpha = new Float32Array(n);
  for (let p = 0; p < n; p++) alpha[p] = ramp(dist[p], CLEAR, SOLID);
  return alpha;
}

const ramp = (d, lo, hi) => Math.min(1, Math.max(0, (d - lo) / (hi - lo)));

// A soft edge pixel was drawn over white: C = a·F + (1 − a)·255. Solving for F takes
// the white back out; left in, the rim glows pale against the night sky.
// Multiply toward PAPER, like the same ink printed on cream stock
function tintEnclosedWhite(rgb, dist, alpha, n) {
  for (let p = 0; p < n; p++) {
    if (alpha[p] < 1) continue;
    const w = 1 - ramp(dist[p], PAPER_FADE[0], PAPER_FADE[1]);
    if (w === 0) continue;
    const i = p * 3;
    for (let c = 0; c < 3; c++) rgb[i + c] = Math.round(rgb[i + c] * (1 - w + w * PAPER[c] / 255));
  }
}

function unblendFromWhite(rgb, alpha, n) {
  const rgba = Buffer.alloc(n * 4);
  for (let p = 0; p < n; p++) {
    const a = alpha[p], i = p * 3, o = p * 4;
    rgba[o + 3] = Math.round(a * 255);
    if (a === 0) continue;
    for (let c = 0; c < 3; c++) {
      rgba[o + c] = Math.max(0, Math.min(255, Math.round((rgb[i + c] - (1 - a) * 255) / a)));
    }
  }
  return rgba;
}

async function keyed(layer, masterPath) {
  if (layer.key === 'none' || layer.key === 'alpha') return sharp(masterPath);
  const { data, info } = await sharp(masterPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const dist = distances(data, n);
  const alpha = layer.key === 'flood' ? floodAlpha(dist, w, h) : globalAlpha(dist, n);
  if (layer.key === 'flood') tintEnclosedWhite(data, dist, alpha, n);
  return sharp(unblendFromWhite(data, alpha, n), { raw: { width: w, height: h, channels: 4 } });
}

// Smallest box holding every pixel with any alpha, plus CROP_MARGIN, in the resized
// image's pixels. Measured after the resize, so the crop's edges sit on the same
// pixel grid as the full frame and the browser samples identical pixels.
async function paintedBox(resized) {
  const { data, info } = await resized.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let left = w, top = h, right = -1, bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!data[(y * w + x) * 4 + 3]) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return { frame: [w, h], box: [0, 0, w, h] }; // nothing painted: keep the frame
  left = Math.max(0, alignDown(left - CROP_MARGIN));
  top = Math.max(0, alignDown(top - CROP_MARGIN));
  right = Math.min(w - 1, right + CROP_MARGIN);
  bottom = Math.min(h - 1, bottom + CROP_MARGIN);
  return { frame: [w, h], box: [left, top, right - left + 1, bottom - top + 1] };
}

// { [slug]: { [width]: { frame: [w, h], box: [x, y, w, h] } } }, kept for layers
// this run skips as up to date
const boxes = existsSync(BOXES_FILE) ? JSON.parse(readFileSync(BOXES_FILE, 'utf8')) : {};

let encoded = 0;
for (const layer of LAYERS) {
  const masterPath = path.join(layer.masterDir ?? MASTER_DIR, layer.master);
  if (!existsSync(masterPath)) { console.warn(`missing master: ${masterPath}`); continue; }
  const outDir = layer.outDir ?? OUT_DIR;
  mkdirSync(outDir, { recursive: true });
  const outs = (layer.widths ?? WIDTHS).map(width => ({
    width,
    file: path.join(outDir, `${layer.slug}-${width}.webp`),
    avifFile: layer.avif ? path.join(outDir, `${layer.slug}-${width}.avif`) : null
  }));
  const crop = layer.crop !== false;
  // Only the missing or stale files: adding a width or a format leaves the committed
  // encodes byte-for-byte as they are (the sky's WebPs predate the current settings)
  const stale = file => force || !isFresh(file, masterPath);
  const todo = outs.filter(o => stale(o.file) || (o.avifFile && stale(o.avifFile)) ||
    (crop && !boxes[layer.slug]?.[o.width]));
  if (!todo.length) continue;

  const image = await keyed(layer, masterPath);
  // One materialised RGBA buffer, resized per width (sharp premultiplies alpha on resize)
  const source = await image.png({ compressionLevel: 0 }).toBuffer();
  for (const { width, file, avifFile } of todo) {
    let resized = sharp(source).resize({ width });
    if (crop) {
      const placement = await paintedBox(resized);
      const [left, top, w, h] = placement.box;
      // Chained after resize(), sharp crops the resized image
      resized = resized.extract({ left, top, width: w, height: h });
      (boxes[layer.slug] ??= {})[width] = placement;
    }
    const written = [];
    if (stale(file)) {
      await resized.clone()
        .webp({ quality: layer.quality ?? QUALITY, alphaQuality: layer.alphaQuality ?? 90, smartSubsample: true, effort: 5 })
        .toFile(file);
      written.push(file);
    }
    if (avifFile && stale(avifFile)) {
      await resized.clone().avif({ quality: layer.avif, effort: 5, chromaSubsampling: '4:4:4' }).toFile(avifFile);
      written.push(avifFile);
    }
    for (const f of written) console.log(`${f}  ${(statSync(f).size / 1024).toFixed(0)} KB`);
  }
  encoded++;
}
// Number arrays on one line, so each box reads at a glance
const json = JSON.stringify(boxes, null, 2).replace(/\[\s+([\d,\s]+?)\s+\]/g, (_, nums) => `[${nums.split(/,\s*/).join(', ')}]`);
writeFileSync(BOXES_FILE, json + '\n');
console.log(encoded ? `encoded ${encoded} layer(s)` : 'all hero layers up to date');
