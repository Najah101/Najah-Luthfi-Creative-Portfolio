import './shared/styles/global.css'
import gsap from 'gsap'
import Lenis from 'lenis'

// Initialize Lenis for smooth scrolling
const lenis = new Lenis()

// Sync Lenis with GSAP's requestAnimationFrame
lenis.on('scroll', gsap.ticker.add((time) => {
  lenis.raf(time * 1000)
}))

gsap.ticker.lagSmoothing(0)

console.log("App initialized with GSAP and Lenis.")
