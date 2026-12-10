import Lenis from 'lenis'
import { vp } from './viewport'

// 0 at the top of the page, 1 at the bottom
export const scroll = { progress: 0 }

let lenis
let locked = false // the case study is open
let gliding = false // a programmatic scroll is running

export function initScroll() {
  lenis = new Lenis({ lerp: 0.08 })
  let anchor = null // set while the screen is being resized (see below)
  lenis.on('scroll', (l) => {
    if (anchor === null) scroll.progress = l.progress || 0 // frozen while the page length is changing
  })

  // Phones: rotating the screen changes the page length (it is measured in vh), so a plain resize
  // would land somewhere else on the journey. Remember where we were and go back there.
  // A change in height alone is the address bar sliding away while scrolling (the page length uses svh,
  // so it does not change): ignore it, or we would fight the visitor's finger.
  let settle = 0
  let lastW = window.innerWidth
  const onResize = () => {
    if (!vp.coarse || window.innerWidth === lastW) return
    lastW = window.innerWidth
    if (anchor === null) anchor = scroll.progress
    clearTimeout(settle)
    settle = setTimeout(() => {
      if (lenis && anchor !== null) {
        lenis.resize()
        const limit = document.documentElement.scrollHeight - window.innerHeight
        if (Math.abs(window.scrollY / limit - anchor) > 0.0005) {
          lenis.scrollTo(anchor * limit, { immediate: true, force: true })
          scroll.progress = anchor
        }
      }
      anchor = null
    }, 200)
  }
  window.addEventListener('resize', onResize)

  let id
  const raf = (t) => {
    lenis.raf(t)
    id = requestAnimationFrame(raf)
  }
  id = requestAnimationFrame(raf)

  return () => {
    window.removeEventListener('resize', onResize)
    clearTimeout(settle)
    cancelAnimationFrame(id)
    lenis.destroy()
    lenis = null
  }
}

// Smooth-scroll to a point on the page (0 to 1)
export function goTo(p) {
  if (lenis) lenis.scrollTo(p * lenis.limit, { duration: 1.6 })
}

// Fly to a point even while the page is frozen (used by the case study's Next / Previous)
export function glideTo(p, duration = 1.8) {
  if (!lenis) return
  const target = p * lenis.limit
  if (Math.abs(target - lenis.scroll) < 2) return
  gliding = true
  if (locked) lenis.start()
  lenis.scrollTo(target, {
    duration,
    lock: true,
    onComplete: () => {
      gliding = false
      if (locked) lenis.stop()
    },
  })
}

export const stopScroll = () => {
  locked = true
  if (lenis && !gliding) lenis.stop()
}
export const startScroll = () => {
  locked = false
  if (lenis) lenis.start()
}