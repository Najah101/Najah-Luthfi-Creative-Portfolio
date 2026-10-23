// Read at call time, not cached, so each About module sees the current setting
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
