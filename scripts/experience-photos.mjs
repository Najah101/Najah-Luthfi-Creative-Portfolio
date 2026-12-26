// npm run media:experience → public/experience/<id>.webp, the hover photo for
// each About experience row (Experience.photo), cut from a committed poster.
//
// The peek is 4:5 and at most 280 CSS px wide, so each photo is a hand-placed
// 4:5 box on its source, written at 560×700 (2× the widest peek). The crop is
// baked into the file rather than done with object-position in CSS: one small
// file per row, no per-row styling, and a box can zoom past what `cover` would
// show (NSS's poster has letterbox bars that a plain centre crop keeps).
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const OUT_W = 560;
const OUT_H = 700;

// Boxes are in source pixels, all 4:5. Rerun after changing a source poster.
const PHOTOS = {
  // 1280×720: full height, the chair and the girl at the window
  'coventry-su': { from: 'public/posters/su-leaf.webp', box: { left: 365, top: 0, width: 576, height: 720 } },
  // 1280×720 aerial: zoomed onto the estate in the middle
  'creative-house': { from: 'public/posters/garrett-drive-walkaround.webp', box: { left: 540, top: 120, width: 480, height: 600 } },
  // 720×1280, the strip's middle frame: inside the letterbox bars (picture rows 235–1044)
  'nss-mes': { from: 'public/posters/nss-photo.webp', box: { left: 36, top: 235, width: 648, height: 810 } },
  // 1280×720: the class sign, the title and the front row
  'mes-school-accounts': { from: 'public/posters/class-photo.webp', box: { left: 392, top: 40, width: 536, height: 670 } }
};

await mkdir(resolve(root, 'public/experience'), { recursive: true });
for (const [id, { from, box }] of Object.entries(PHOTOS)) {
  const out = resolve(root, `public/experience/${id}.webp`);
  await sharp(resolve(root, from))
    .extract(box)
    .resize(OUT_W, OUT_H)
    .webp({ quality: 82 })
    .toFile(out);
  console.log(`${id} ← ${from}`);
}
