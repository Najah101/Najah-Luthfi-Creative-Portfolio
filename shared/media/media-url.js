// Where R2 media keys resolve: the R2 custom domain in production; the gitignored
// local media/ folder in dev (Vite's dev server serves the project root, the build
// does not copy it, so a production build needs VITE_MEDIA_BASE_URL set as a
// Cloudflare build variable).
//
// Its own module, free of DOM code, because the media scripts import the content
// files in Node, where import.meta.env doesn't exist (hence the `?.`).
const MEDIA_BASE = (import.meta.env?.VITE_MEDIA_BASE_URL || '/media').replace(/\/+$/, '');

export function mediaUrl(key) {
  return key ? `${MEDIA_BASE}/${key}` : null;
}
