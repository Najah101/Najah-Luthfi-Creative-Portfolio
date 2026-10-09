// Static film grain as a tiling image. Shared by About's backdrop and the contact
// runway's paper, so both read as the same stock.

const GRAIN_TILE_PX = 256;

// One tile of black/white specks with random alpha. Mixed signs keep it neutral:
// it breaks up banding without washing the surface grey. `strength` scales every
// speck's alpha, for surfaces that use the tile as their background (a background
// image has no opacity of its own); a layer that sets its own opacity leaves it at 1.
export function grainTileURL(strength = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRAIN_TILE_PX;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(GRAIN_TILE_PX, GRAIN_TILE_PX);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    const c = v > 0.5 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
    img.data[i + 3] = Math.abs(v - 0.5) * 2 * 255 * strength;
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}
