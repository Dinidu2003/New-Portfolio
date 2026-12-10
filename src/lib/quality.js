// Decided once at startup. 'high' keeps every setting as designed;
// 'low' gives weaker devices a lighter version (same look, cheaper rendering).
import { useSyncExternalStore } from 'react'

const media = (q) => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches

const fewCores = (navigator.hardwareConcurrency || 8) <= 4
const lowMemory = navigator.deviceMemory !== undefined && navigator.deviceMemory <= 4
const touchDevice = media('(pointer: coarse)')
const calm = media('(prefers-reduced-motion: reduce)')

export const tier = fewCores || lowMemory || touchDevice || calm ? 'low' : 'high'
export const low = tier === 'low'

// Pixel ratio range for the canvases (never above 1.25 on low tier or on a phone)
export const dpr = low ? [1, 1.25] : [1, 1.5]
// Anti-aliasing samples for the post-processing composer
export const msaa = low ? 0 : 4
// Skill-door mirror render target (width x height)
export const mirrorSize = low ? [384, 525] : [768, 1050]
// Bloom: a cheaper blur chain on the low tier (the glow stays)
export const bloomLevels = low ? 5 : undefined

// Adaptive guard (low tier only): steps down when the frame rate can't hold, never back up.
// 0 = as set above, 1 = dpr 1, 2 = no bloom, 3 = skill mirrors become dark glass
export const adapt = { level: 0 }
const subs = new Set()
export function stepDown() {
  if (adapt.level >= 3) return adapt.level
  adapt.level += 1
  subs.forEach((f) => f())
  return adapt.level
}
export const useAdapt = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => adapt.level
  )
