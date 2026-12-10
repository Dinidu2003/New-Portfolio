import gsap from 'gsap'
import { motion } from './motion'

// How bright the hall lights are (0 to 1). intro: camera push-in progress.
export const lightState = { v: 0, intro: 0 }

// The loading screen: p = how far loading has got (0 to 1); active until Enter is pressed
export const boot = { p: 0, active: true }

// Something that switches on at progress `at`: it flickers briefly, then stays on.
// The flicker changes state at most about 5 times a second (2.5 flashes), under the WCAG limit of 3,
// and dips to 30% rather than to nearly black. With reduced motion it simply ramps up.
export function powerOn(p, at, t) {
  const x = (p - at) / 0.06
  if (x <= 0) return 0
  if (x >= 1) return 1
  if (motion.reduced) return x
  return Math.sin(t * 10 + at * 31) + Math.sin(t * 14 + at * 17) > 0.6 ? 1 : 0.3
}

// While loading: follows the power-on. After Enter: follows the normal light level.
export function lit(at, t) {
  return boot.active ? powerOn(boot.p, at, t) : lightState.v
}

// Pressing Enter: the hero hall is already lit (like the loading corridor); the lights just shudder once
export function startIntro() {
  gsap.killTweensOf(lightState)
  boot.active = false
  lightState.v = 1
  lightState.intro = 0

  // Reduced motion: no shudder and no push-in; the lights simply come up
  if (motion.reduced) {
    lightState.v = 0.35
    lightState.intro = 1
    gsap.to(lightState, { v: 1, duration: 1.2, ease: 'power1.out' })
    return () => gsap.killTweensOf(lightState)
  }

  const tl = gsap.timeline({ delay: 0.25 })
  tl.to(lightState, { v: 0.2, duration: 0.06 })
    .to(lightState, { v: 1, duration: 0.09 })
    .to(lightState, { v: 0.55, duration: 0.05 }, '+=0.16')
    .to(lightState, { v: 1, duration: 0.45, ease: 'power2.out' })

  gsap.to(lightState, { intro: 1, duration: 3.4, ease: 'power3.out' })

  return () => {
    tl.kill()
    gsap.killTweensOf(lightState)
  }
}

// Reduced motion: how black the screen is (0 to 1) while the camera turns 90 degrees. Set by the camera rig.
export const blackout = { v: 0 }

export const fx = { flare: 0, dim: 1, send: 0 }

// How far down the shaft the camera is, and how far it has tipped forward
export const fall = { depth: 0, pitch: 0 }

// Camera framing while a case study is open: x = how far to slide, t = target (0 or 1), f = current
export const view = { x: 0, t: 0, f: 0 }