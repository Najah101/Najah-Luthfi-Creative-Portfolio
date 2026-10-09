import { defineConfig, loadEnv } from 'vite';

// The contact form's Formspree ID is baked in at build time. Without it the form
// still renders but every send ends in "Signal lost", silently, so a production
// build refuses to run. loadEnv also reads process.env, where Netlify puts it.
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && !loadEnv(mode, process.cwd(), 'VITE_').VITE_FORMSPREE_ID) {
    throw new Error(
      'VITE_FORMSPREE_ID is not set: the contact form would send nowhere. '
      + 'Set it in Netlify\'s environment variables, or in .env.local for a local build.',
    );
  }
  // Empty: everything else stays on Vite's defaults.
  return {};
});
