import Lenis from 'lenis'

// 0 at the top of the page, 1 at the bottom
export const scroll = { progress: 0 }

let lenis
let locked = false // the case study is open
let gliding = false // a programmatic scroll is running

export function initScroll() {
  lenis = new Lenis({ lerp: 0.08 })
  lenis.on('scroll', (l) => {
    scroll.progress = l.progress || 0
  })

  let id
  const raf = (t) => {
    lenis.raf(t)
    id = requestAnimationFrame(raf)
  }
  id = requestAnimationFrame(raf)

  return () => {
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