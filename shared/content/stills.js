// Stills: single source for the stills preview row and the View All moodboard.
// Shape is defined in GEMINI.md → API / data contract → Still.
// Files are served from /public/stills. alt '' = not written yet (PLAN.md Phase 7);
// sections fall back to a generic label.

const still = (src, categories, featured = false) => ({
  id: src.replace(/^\/stills\//, '').replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  src,
  alt: '',
  categories,
  featured,
});

export const stills = [
  still('/stills/Generated Image (4).jpg', ['Cafe'], true),
  still('/stills/Generated Image (5).jpg', ['Cafe'], true),
  still('/stills/Generated Image (6).jpg', ['Cafe'], true),
  still('/stills/Generated Image (7).jpg', ['Cafe'], true),
  still('/stills/Generated Image (8).jpg', ['Cafe'], true),
  still('/stills/Generated Image (9).jpg', ['Cafe'], true),
  still('/stills/Generated Image (10).jpg', ['Cafe'], true),
  still('/stills/Generated Image (11).jpg', ['Cafe'], true),
  still('/stills/Generated Image (12).jpg', ['Cafe'], true),
  still('/stills/Generated Image (13).jpg', ['Cafe'], true),
  still('/stills/Pixel Stretch (1).jpg', ['Cafe'], true),
  still('/stills/Pixel Stretch (1) - Copy.jpg', ['Cafe']),
  still('/stills/Pixel Stretch (2).jpg', ['Cafe'], true),
  still('/stills/Pixel Stretch (2) - Copy.jpg', ['Cafe']),
  still('/stills/Pixel Stretch (3).jpg', ['Cafe'], true),
  still('/stills/Pixel Stretch (3) - Copy.jpg', ['Cafe']),
  still('/stills/Pixel Stretch (4).png', ['Cafe'], true),
  still('/stills/Pixel Stretch (4) - Copy.png', ['Cafe']),
  still('/stills/Pixel Stretch (5).png', ['Cafe'], true),
  still('/stills/Pixel Stretch (5) - Copy.png', ['Cafe']),
  still('/stills/clothing/IQ Poster (1).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (2).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (3).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (4).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (5).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (6).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (7).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (8).jpg', ['Clothing']),
  still('/stills/clothing/IQ Poster (10).jpg', ['Clothing']),
  still('/stills/travel/IMG_9527.jpeg', ['Travel']),
  still('/stills/travel/IMG_9529.jpeg', ['Travel']),
  still('/stills/travel/IMG_9531.jpeg', ['Travel']),
  still('/stills/travel/IMG_9532.jpeg', ['Travel']),
  still('/stills/travel/IMG_9533.jpeg', ['Travel']),
  still('/stills/travel/IMG_9534.jpeg', ['Travel']),
];
