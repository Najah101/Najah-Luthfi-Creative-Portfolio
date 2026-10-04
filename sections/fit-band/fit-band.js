import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function initFitBand() {
  const band = document.querySelector('.fit-band')
  if (!band) return

  const lines = band.querySelectorAll('.fit-band-line')
  const divider = band.querySelector('.fit-band-divider')
  const labels = band.querySelectorAll('.fit-band-label')
  const leftText = band.querySelectorAll('.fit-band-cell.left .fit-band-mask > *')
  const rightText = band.querySelectorAll('.fit-band-cell.right .fit-band-mask > *')

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  gsap.set(lines, { scaleX: 0 })
  gsap.set(divider, { scaleY: 0 })
  gsap.set(labels, { clipPath: 'inset(0% 100% 0% 0%)' })

  // Each piece gets its own curve and duration so the band reads as composed, not stamped.
  // The box draws first (rules, then the divider dropping between them) and the statements
  // rise into it once its frame has mostly landed. Starts overlap so the whole band settles
  // in about two seconds instead of playing piece by piece.
  const tl = gsap.timeline({
    paused: true,
    defaults: { overwrite: 'auto' }
  })
  tl.to(lines[0], { scaleX: 1, duration: 1.1, ease: 'expo.inOut' }, 0)
    .to(lines[1], { scaleX: 1, duration: 1.2, ease: 'power4.inOut' }, 0.1)
    .to(divider, { scaleY: 1, duration: 0.8, ease: 'power2.inOut' }, 0.35)
    // Labels wipe open left to right like a slate being chalked, just ahead of their statements
    .to(labels, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'steps(12)', stagger: 0.15 }, 0.7)
    .to(leftText, { y: '0%', duration: 0.95, ease: 'power3.out', stagger: 0.08 }, 0.8)
    .to(rightText, { y: '0%', duration: 1.1, ease: 'expo.out', stagger: 0.1 }, 0.95)

  // Play once: replaying on every re-entry would make the statements feel like a gimmick
  ScrollTrigger.create({
    trigger: band,
    start: 'top 70%',
    once: true,
    onEnter: () => tl.play()
  })
}
