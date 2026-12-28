// Stylesheets are all <link>ed from index.html, in cascade order. Importing one
// here as well made dev inject it after the rest, so dev and build disagreed.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
// A phone's toolbar showing or hiding changes only the window's height; refreshing
// every pin for that would jump the page under the visitor's thumb
ScrollTrigger.config({ ignoreMobileResize: true })

// First of the site's modules: they set data-layout and data-perf on <html> as
// they load, before any section reads them (the tier asks the layout)
import { isMobileLayout } from './shared/layout/layout-mode.js'
import { initPerfTier } from './shared/perf/perf-tier.js'
import { initScrollLock } from './shared/layout/scroll-lock.js'
import { initHero } from './sections/hero/hero.js'
import { initVideos } from './sections/videos/videos.js'
import { initViewAll } from './sections/videos/view-all.js'
import { initFitBand } from './sections/fit-band/fit-band.js'
import { initStills } from './sections/stills/stills.js'
import { initViewAllStills } from './sections/stills/view-all-stills.js'
import { initContact } from './sections/contact/contact.js'
import { initAbout } from './sections/about/about.js'
import { initInteractiveBg } from './shared/effects/interactive-bg.js'
import { initNav } from './shared/nav/nav.js'
import { initDetailOverlay } from './shared/detail-overlay/detail-overlay.js'
import { initCursor } from './shared/cursor/cursor.js'
import { initScrollRail } from './shared/scroll-rail/scroll-rail.js'
import { initDirectory } from './shared/directory/directory.js'
import { initSectionBar } from './shared/section-bar/section-bar.js'
import { initScrollCue } from './shared/scroll-cue/scroll-cue.js'
import './shared/components/industrial-btn.js'

// Initialize Lenis for smooth scrolling
const lenis = new Lenis({
  lerp: 0.1,
  smoothWheel: true
})
lenis.on('scroll', ScrollTrigger.update)

// Sync Lenis with GSAP's requestAnimationFrame
gsap.ticker.add((time) => {
  lenis.raf(time * 1000)
})

gsap.ticker.lagSmoothing(0)

initPerfTier(lenis); // the slow-scroll watchdog

// Initialize Sections
// No pointer to trail on a touch screen: the cursor would sit mid-screen for good
if (!isMobileLayout()) initCursor();
initScrollLock(); // mobile only: holds the page still under an open viewer
const rail = initScrollRail(lenis); // before the sections: About emits its scroll marks during init
// One floating navigation per layout, both driving the rail
const directory = isMobileLayout() ? initSectionBar(lenis, rail) : initDirectory(lenis, rail);
initNav(lenis)
initDetailOverlay();
const hero = initHero('hero', lenis);
initScrollCue(lenis, { rail, directory, hero }); // before Contact and About, to hear their marks
initVideos(lenis);
initViewAll(lenis);
initFitBand(lenis);
initStills(lenis);
initViewAllStills(lenis);
initContact(lenis);
initAbout(lenis);
initInteractiveBg(lenis);

// Refresh ScrollTrigger after all DOM manipulations and pins are created
setTimeout(() => {
  ScrollTrigger.refresh();
}, 100);
