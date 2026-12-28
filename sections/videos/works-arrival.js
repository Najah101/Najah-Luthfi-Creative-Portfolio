// Works is where the hero's camera has been flying to. It sits under the hero in the
// same pinned stack, and this paused timeline is scrubbed by the hero's own progress
// (`heroFlight`), so it can't drift from the clouds. Its positions are fly-through
// progress (the timeline is 1 long); the hero starts dissolving at SKY_THINS, which is
// when any of this shows.
import gsap from 'gsap';

const SKY_THINS = 0.45; // hero.js HERO_FADE_START

//   section     #videos
//   shot        the tile the camera lands on
//   shotCentre  () → px from the section's top to that tile's centre, at rest
//   titles      the words that dissolve in once the camera has stopped
//   settle      (timeline, position) → adds what comes in around the shot
//   shotIn      progress at which the shot starts to show
//   landed      progress at which it reaches its place
//   calm        reduced motion
export function buildWorksArrival({ section, shot, shotCentre, titles = [], settle, shotIn = SKY_THINS - 0.05, landed = 1, calm }) {
  const tl = gsap.timeline({ paused: true });
  tl.set(section, { pointerEvents: 'auto' }, SKY_THINS);

  // Reduced motion: no flight, the hero and Works only cross-dissolve
  if (calm) {
    tl.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 1 - SKY_THINS, ease: 'sine.inOut' }, SKY_THINS);
    return tl;
  }

  // Already in place under the opaque sky, so the tile is there when the
  // clouds start to thin
  tl.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: 'none' }, SKY_THINS - 0.1);

  // The shot starts small at the camera's vanishing point (the screen's
  // centre, where the cloud layers scale from) and grows to its place.
  // power2.inOut: gathers speed with the push through the cloud, then brakes
  // so the camera lands on the frame instead of hitting it.
  tl.fromTo(shot,
    { scale: 0.12, y: () => window.innerHeight / 2 - shotCentre() },
    { scale: 1, y: 0, duration: landed - (SKY_THINS - 0.1), ease: 'power2.inOut' }, SKY_THINS - 0.1);
  // Dim far away, full once the clouds are thin enough to show it
  tl.fromTo(shot, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'sine.inOut' }, shotIn);

  // The view widens as the camera settles
  settle(tl, 0.82);

  // The title card follows the shot: a dissolve once the camera has stopped
  // and the caption with it: it names the frame the camera landed on
  if (titles.length) tl.fromTo(titles, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'sine.inOut' }, 0.9);
  return tl;
}
