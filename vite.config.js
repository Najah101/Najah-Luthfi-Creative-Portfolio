import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

// The contact form's Formspree ID is baked in at build time. Without it the form
// still renders but every send ends in "Signal lost", silently, so a production
// build refuses to run. loadEnv also reads process.env, where Cloudflare's build puts it.
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && !loadEnv(mode, process.cwd(), 'VITE_').VITE_FORMSPREE_ID) {
    throw new Error(
      'VITE_FORMSPREE_ID is not set: the contact form would send nowhere. '
      + 'Set it in Cloudflare\'s build variables, or in .env.local for a local build.',
    );
  }
  // Everything else stays on Vite's defaults. 404.html is a second page so it
  // ships bundled into dist/, where Cloudflare serves it for any unknown path;
  // privacy.html a third (Cloudflare serves it at /privacy).
  return {
    build: {
      // One stylesheet for both pages. Split, the CSS they share (reset,
      // tokens) became a chunk loaded after the main page's own CSS, flipping
      // its cascade. Merged, the main page keeps its order and 404's few
      // rules (scoped to .not-found) go last.
      cssCodeSplit: false,
      rolldownOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          notFound: resolve(import.meta.dirname, '404.html'),
          privacy: resolve(import.meta.dirname, 'privacy.html'),
        },
      },
    },
  };
});
