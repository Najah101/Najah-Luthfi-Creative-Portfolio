// Stills: single source for the stills preview row and the View All moodboard.
// Shape is defined in GEMINI.md → API / data contract → Still.
// Each entry names its master in the gitignored stills/ folder (relative to it);
// `npm run media:stills` turns that into media/stills/<id>-sm|md|lg.webp, which
// `npm run media:upload -- --pending` mirrors to R2 (they grow with every shoot,
// and every re-encode would otherwise stay in git history for good).
// A master loose in stills/ (no category folder) has categories [] and shows
// only under View All's "All".
// alt '' = not written yet (PLAN.md Phase 7); sections fall back to a generic label.

// 'cafe/Pixel Stretch (1).jpg' → 'cafe-pixel-stretch-1'. Also used by scripts/stills.mjs
// to name the files, so the two can never disagree.
import { mediaUrl } from '../media/media-url.js';

export const stillId = (master) => master
  .replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const still = (master, categories, featured = false) => ({
  id: stillId(master),
  alt: '',
  categories,
  featured,
  slides: 1,
});

// An Instagram scroll post: `folder` holds its slides (1.jpg, 2.jpg…). The
// count is written here because the browser can't list the folder;
// `npm run media:stills` prints the line with it filled in and flags drift.
const scroll = (folder, slides, categories, featured = false) => ({
  ...still(folder, categories, featured),
  slides,
});

// sm = moodboard tile, md = preview row, lg = detail overlay. `slide` is
// 1-based; tiles never pass it, so a scroll post's tile shows slide 1.
export const stillUrl = (still, size, slide = 1) => mediaUrl(still.slides > 1
  ? `stills/${still.id}-${slide}-${size}.webp`
  : `stills/${still.id}-${size}.webp`);

export const stills = [
  still('cafe/Generated Image (4).jpg', ['Cafe'], true),
  still('cafe/Generated Image (5).jpg', ['Cafe'], true),
  still('cafe/Generated Image (6).jpg', ['Cafe'], true),
  still('cafe/Generated Image (7).jpg', ['Cafe'], true),
  still('cafe/Generated Image (8).jpg', ['Cafe'], true),
  still('cafe/Generated Image (9).jpg', ['Cafe'], true),
  still('cafe/Generated Image (10).jpg', ['Cafe'], true),
  still('cafe/Generated Image (11).jpg', ['Cafe'], true),
  still('cafe/Generated Image (12).jpg', ['Cafe'], true),
  still('cafe/Generated Image (13).jpg', ['Cafe'], true),
  still('cafe/Pixel Stretch (1).jpg', ['Cafe'], true),
  still('cafe/Pixel Stretch (2).jpg', ['Cafe'], true),
  still('cafe/Pixel Stretch (3).jpg', ['Cafe'], true),
  still('cafe/Pixel Stretch (4).png', ['Cafe'], true),
  still('cafe/Pixel Stretch (5).png', ['Cafe'], true),
  still('cafe/Bbq Pizza Minecraft (1).jpg', ['Cafe']),
  still('cafe/Kimbula Bun Minecraft.jpg', ['Cafe']),
  still('cafe/Mango Cheese Pastry Minecraft.jpg', ['Cafe']),
  still('cafe/Salted Caramel Shake.jpg', ['Cafe']),
  still('cafe/Tea Miencraft.jpg', ['Cafe']),
  still('cafe/Tiramisu Cheesecake Delight Minecraft.jpg', ['Cafe']),
  still('cafe/Triple Layer Mousse Minecraft.jpg', ['Cafe']),
  still('clothing/IQ Poster (1).jpg', ['Clothing']),
  still('clothing/IQ Poster (2).jpg', ['Clothing']),
  still('clothing/IQ Poster (3).jpg', ['Clothing']),
  still('clothing/IQ Poster (4).jpg', ['Clothing']),
  still('clothing/IQ Poster (5).jpg', ['Clothing']),
  still('clothing/IQ Poster (6).jpg', ['Clothing']),
  still('clothing/IQ Poster (7).jpg', ['Clothing']),
  still('clothing/IQ Poster (8).jpg', ['Clothing']),
  still('clothing/IQ Poster (10).jpg', ['Clothing']),
  still('travel/IMG_9527.jpeg', ['Travel']),
  still('travel/IMG_9529.jpeg', ['Travel']),
  still('travel/IMG_9531.jpeg', ['Travel']),
  still('travel/IMG_9532.jpeg', ['Travel']),
  still('travel/IMG_9533.jpeg', ['Travel']),
  still('travel/IMG_9534.jpeg', ['Travel']),
  scroll('university/aerospace society egg drop challenge', 10, ['University'], true),
  scroll('university/reslife paint and sip', 12, ['University'], true),
  scroll('university/reslife recap post', 10, ['University'], true),
];
