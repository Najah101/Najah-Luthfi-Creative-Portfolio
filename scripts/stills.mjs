// Stills pipeline: masters in stills/<category>/ → web sizes in media/stills/ (mirrored to R2).
//
//   npm run media:stills            encode new or changed masters
//   npm run media:stills -- --force re-encode everything
//
// stills/ is Najah's gitignored master folder (like works/ for video). The site never
// serves a master: a 4000px photo decoded into a 169px moodboard tile costs ~60 MB of
// bitmap. Each master becomes three WebP files named by its id in shared/content/stills.js:
//   media/stills/<id>-sm.webp   View All moodboard tiles
//   media/stills/<id>-md.webp   stills preview row
//   media/stills/<id>-lg.webp   detail overlay, swapped in on click
// media/ is gitignored; `npm run media:upload -- --pending` puts new files on R2.
//
// A folder inside a category is an Instagram scroll post: its images are the
// slides, in natural order (2 before 10), and slide n becomes <id>-<n>-<size>.webp.
// An image loose in stills/ itself has no category.

import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { stills, stillId } from '../shared/content/stills.js';

const MASTER_DIR = 'stills';
const OUT_DIR = 'media/stills';
const MASTER_EXT = /\.(jpe?g|png|webp|tiff?)$/i;

// Short-side sizes, because every still is cropped to fill (object-fit: cover):
// the short side is the one that must cover the frame. Each is the largest frame
// it fills on a 2x screen: a 169px tile, a 60vh row tile (~486px at 1080p), the
// detail frame (45% of the row, ~720px wide).
const SIZES = { sm: 480, md: 1000, lg: 1600 };
const QUALITY = 80;

const force = process.argv.includes('--force');

const byNumber = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const imagesIn = (dir) => readdirSync(dir).filter(f => MASTER_EXT.test(f)).sort(byNumber);

// { rel, slides }: rel is the master's path inside stills/ (a file, or a scroll
// post's folder); slides lists a post's image paths, null for a single still
function listMasters() {
  if (!existsSync(MASTER_DIR)) return [];
  const entries = readdirSync(MASTER_DIR, { withFileTypes: true });
  const loose = entries.filter(e => e.isFile() && MASTER_EXT.test(e.name))
    .map(e => ({ rel: e.name, slides: null }));
  return loose.concat(entries
    .filter(d => d.isDirectory())
    .flatMap(category => readdirSync(path.join(MASTER_DIR, category.name), { withFileTypes: true })
      .flatMap(entry => {
        const rel = `${category.name}/${entry.name}`;
        if (entry.isDirectory()) {
          const slides = imagesIn(path.join(MASTER_DIR, rel)).map(f => `${rel}/${f}`);
          return slides.length ? [{ rel, slides }] : [];
        }
        return MASTER_EXT.test(entry.name) ? [{ rel, slides: null }] : [];
      })));
}

const isFresh = (out, master) => existsSync(out) && statSync(out).mtimeMs >= statSync(master).mtimeMs;

// Upright size: rotate() with no angle applies EXIF orientation (iPhone shots
// are stored sideways), so orientations 5–8 swap width and height
async function uprightSize(file) {
  const m = await sharp(file).metadata();
  return (m.orientation ?? 1) >= 5 ? { width: m.height, height: m.width } : { width: m.width, height: m.height };
}

// Writes <name>-<size>.webp for each size; returns how many it wrote
async function encodeFile(master, name) {
  let wrote = 0;
  for (const [size, short] of Object.entries(SIZES)) {
    const out = path.join(OUT_DIR, `${name}-${size}.webp`);
    if (!force && isFresh(out, master)) continue;
    const { width, height } = await uprightSize(master);
    const resize = width <= height ? { width: short } : { height: short };
    await sharp(master).rotate().resize({ ...resize, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 5 })
      .toFile(out);
    wrote++;
  }
  return wrote;
}

const mismatchedPosts = [];

async function encode({ rel, slides }) {
  const id = stillId(rel);
  let wrote = 0;
  if (!slides) {
    wrote = await encodeFile(path.join(MASTER_DIR, rel), id);
  } else {
    // The viewer lays the slides edge to edge at one size, so they must match
    const sizes = await Promise.all(slides.map(s => uprightSize(path.join(MASTER_DIR, s))));
    if (sizes.some(s => s.width !== sizes[0].width || s.height !== sizes[0].height)) {
      mismatchedPosts.push(`${rel}: ${sizes.map(s => `${s.width}×${s.height}`).join(', ')}`);
    }
    for (const [i, slide] of slides.entries()) {
      wrote += await encodeFile(path.join(MASTER_DIR, slide), `${id}-${i + 1}`);
    }
  }
  console.log(`${wrote ? 'encoded' : 'up to date'}  ${id}${slides ? ` (${slides.length} slides)` : ''}`);
}

mkdirSync(OUT_DIR, { recursive: true });
const masters = listMasters();
for (const master of masters) await encode(master);

// Report drift between the folder and the data, both ways
const masterById = new Map(masters.map(m => [stillId(m.rel), m]));
const dataById = new Map(stills.map(s => [s.id, s]));
// 'cafe/x.jpg' → "['Cafe']"; a loose master → '[]'
const categoriesOf = (rel) => (rel.includes('/') ? `['${rel[0].toUpperCase()}${rel.slice(1).split('/')[0]}']` : '[]');
const notInData = masters.filter(m => !dataById.has(stillId(m.rel)));
const noMaster = stills.filter(s => !masterById.has(s.id)).map(s => s.id);
const countDrift = masters.filter(m => {
  const still = dataById.get(stillId(m.rel));
  return still && still.slides !== (m.slides?.length ?? 1);
});
// A single still named like a post's slide would overwrite that slide's files
const slideNames = new Set(masters.flatMap(m => (m.slides ?? []).map((_, i) => `${stillId(m.rel)}-${i + 1}`)));
const clashes = masters.filter(m => !m.slides && slideNames.has(stillId(m.rel))).map(m => m.rel);

if (notInData.length) {
  console.log('\nMasters not in shared/content/stills.js yet:');
  notInData.forEach(m => console.log(m.slides
    ? `  scroll('${m.rel}', ${m.slides.length}, ${categoriesOf(m.rel)}),`
    : `  still('${m.rel}', ${categoriesOf(m.rel)}),`));
}
if (countDrift.length) {
  console.log('\nSlide count in stills.js differs from the folder (fix the number in stills.js):');
  countDrift.forEach(m => console.log(`  ${m.rel}: stills.js says ${dataById.get(stillId(m.rel)).slides}, folder has ${m.slides?.length ?? 1}`));
}
if (mismatchedPosts.length) {
  console.log('\nScroll posts whose slides differ in size (the seams will not line up):');
  mismatchedPosts.forEach(line => console.log(`  ${line}`));
}
if (clashes.length) {
  console.log('\nStills whose files collide with a scroll post\'s slides (rename one):');
  clashes.forEach(rel => console.log(`  ${rel}`));
}
if (noMaster.length) {
  console.log('\nIn stills.js but no master in stills/ (these keep their existing files, if any):');
  noMaster.forEach(id => console.log(`  ${id}`));
}
