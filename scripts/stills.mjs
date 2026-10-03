// Stills pipeline: masters in stills/<category>/ → web sizes in public/stills/.
//
//   npm run media:stills            encode new or changed masters
//   npm run media:stills -- --force re-encode everything
//
// stills/ is Najah's gitignored master folder (like works/ for video). The site never
// serves a master: a 4000px photo decoded into a 169px moodboard tile costs ~60 MB of
// bitmap. Each master becomes three WebP files named by its id in shared/content/stills.js:
//   public/stills/<id>-sm.webp   View All moodboard tiles
//   public/stills/<id>-md.webp   stills preview row
//   public/stills/<id>-lg.webp   detail overlay, swapped in on click

import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { stills, stillId } from '../shared/content/stills.js';

const MASTER_DIR = 'stills';
const OUT_DIR = 'public/stills';
const MASTER_EXT = /\.(jpe?g|png|webp|tiff?)$/i;

// Short-side sizes, because every still is cropped to fill (object-fit: cover):
// the short side is the one that must cover the frame. Each is the largest frame
// it fills on a 2x screen: a 169px tile, a 60vh row tile (~486px at 1080p), the
// detail frame (45% of the row, ~720px wide).
const SIZES = { sm: 480, md: 1000, lg: 1600 };
const QUALITY = 80;

const force = process.argv.includes('--force');

function listMasters() {
  if (!existsSync(MASTER_DIR)) return [];
  return readdirSync(MASTER_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .flatMap(d => readdirSync(path.join(MASTER_DIR, d.name))
      .filter(f => MASTER_EXT.test(f))
      .map(f => `${d.name}/${f}`));
}

const isFresh = (out, master) => existsSync(out) && statSync(out).mtimeMs >= statSync(master).mtimeMs;

async function encode(rel) {
  const master = path.join(MASTER_DIR, rel);
  const id = stillId(rel);
  let wrote = 0;
  for (const [size, short] of Object.entries(SIZES)) {
    const out = path.join(OUT_DIR, `${id}-${size}.webp`);
    if (!force && isFresh(out, master)) continue;
    // rotate() with no angle applies EXIF orientation (iPhone shots are stored sideways)
    const img = sharp(master).rotate();
    const { width, height } = await img.metadata().then(m =>
      (m.orientation ?? 1) >= 5 ? { width: m.height, height: m.width } : m);
    const resize = width <= height ? { width: short } : { height: short };
    await img.resize({ ...resize, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 5 })
      .toFile(out);
    wrote++;
  }
  console.log(`${wrote ? 'encoded' : 'up to date'}  ${id}`);
}

mkdirSync(OUT_DIR, { recursive: true });
const masters = listMasters();
for (const rel of masters) await encode(rel);

// Report drift between the folder and the data, both ways
const masterIds = new Set(masters.map(stillId));
const dataIds = new Set(stills.map(s => s.id));
const notInData = masters.filter(m => !dataIds.has(stillId(m)));
const noMaster = stills.filter(s => !masterIds.has(s.id)).map(s => s.id);

if (notInData.length) {
  console.log('\nMasters not in shared/content/stills.js yet:');
  notInData.forEach(m => console.log(`  still('${m}', ['${m[0].toUpperCase()}${m.slice(1).split('/')[0]}']),`));
}
if (noMaster.length) {
  console.log('\nIn stills.js but no master in stills/ (these keep their existing files, if any):');
  noMaster.forEach(id => console.log(`  ${id}`));
}
