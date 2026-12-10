// Shape of the screen, re-read on every resize (never from the user agent).
import { useSyncExternalStore } from 'react'

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(pointer: coarse)') : null

// Shared, mutable: read from useFrame loops
export const vp = {
  aspect: 1.78,
  coarse: !!(mq && mq.matches), // the main pointer is a finger
  cards: false, // portrait: skills and experience are shown as HTML cards
  camZ: 0, // the smoothed camera position, written by CameraRig
  camY: 0,
}

const listeners = new Set()

function read() {
  const w = window.innerWidth || 1
  const h = window.innerHeight || 1
  vp.aspect = w / h
  vp.coarse = !!(mq && mq.matches)
  const cards = vp.aspect < 0.9
  const changed = cards !== vp.cards
  vp.cards = cards
  if (changed) listeners.forEach((f) => f())
}
read()
window.addEventListener('resize', read)
window.addEventListener('orientationchange', read)
if (mq && mq.addEventListener) mq.addEventListener('change', read)

// React hook: true while the portrait card layout is on
export const useCards = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => vp.cards
  )

// Vertical field of view for a given canvas aspect.
// 55 degrees (as designed) at aspect 1.2 and wider; widens as the screen gets narrower
// so the horizontal view doesn't collapse. Capped at 78.
const BASE = 55
const REF = Math.tan((BASE * Math.PI) / 360) * 1.2
export const fovFor = (aspect) =>
  aspect >= 1.2 ? BASE : Math.min(78, (2 * Math.atan(REF / aspect) * 180) / Math.PI)

// 0 on landscape and desktop, 1 on a tall narrow screen (aspect 0.8 or less)
export const portrait = (aspect) => Math.min(1, Math.max(0, (1.1 - aspect) / 0.3))

// Applies the right fov to a camera; `now` skips the smoothing
export function applyFov(cam, aspect, k, now) {
  const target = fovFor(aspect)
  const next = now ? target : cam.fov + (target - cam.fov) * k
  if (Math.abs(next - cam.fov) > 1e-4) {
    cam.fov = Math.abs(target - next) < 0.01 ? target : next
    cam.updateProjectionMatrix()
  }
}
