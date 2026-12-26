// npm run media:icons → public/favicon.ico (16 + 32 px) and
// public/apple-touch-icon.png (180 px) from resources/Najah Luthfi Logo.svg.
//
// The logo master is black on transparent, which vanishes on a dark tab bar
// and on an iPhone home screen (iOS fills transparency with black). So the
// icons are the logo in Alabaster on a Cod Gray square: readable on light and
// dark alike. The browser tab in modern browsers still uses the SVG itself.
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// Same values as --color-cod-gray and --color-alabaster-grey in design-tokens.css
const BG = '#141414';
const INK = '#E6E8E6';

const master = await readFile(resolve(root, 'resources/Najah Luthfi Logo.svg'), 'utf8');
// Paint every shape in the ink and put the square behind them
const svg = master
  .replace('<svg ', `<svg fill="${INK}" `)
  .replace(/(<svg[^>]*>)/, `$1<rect width="500" height="500" fill="${BG}"/>`);

const png = (size) => sharp(Buffer.from(svg), { density: 72 * (size / 500) * 4 })
  .resize(size, size)
  .png()
  .toBuffer();

// ICO with PNG entries (supported everywhere since Vista): a 6-byte header,
// a 16-byte directory entry per image, then the PNG files back to back.
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type 1 = icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size % 256, 0); // 0 means 256
    e.writeUInt8(size % 256, 1);
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map(i => i.data)]);
}

const sizes = [16, 32];
const images = await Promise.all(sizes.map(async size => ({ size, data: await png(size) })));
await writeFile(resolve(root, 'public/favicon.ico'), ico(images));
await writeFile(resolve(root, 'public/apple-touch-icon.png'), await png(180));
console.log('wrote public/favicon.ico (16, 32) and public/apple-touch-icon.png (180)');
