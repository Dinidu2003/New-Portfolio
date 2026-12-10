// Decided once at startup. 'high' keeps every setting as designed;
// 'low' gives weaker devices a lighter version (same look, cheaper rendering).
const media = (q) => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches

const fewCores = (navigator.hardwareConcurrency || 8) <= 4
const lowMemory = navigator.deviceMemory !== undefined && navigator.deviceMemory <= 4
const touchDevice = media('(pointer: coarse)')
const calm = media('(prefers-reduced-motion: reduce)')

export const tier = fewCores || lowMemory || touchDevice || calm ? 'low' : 'high'
export const low = tier === 'low'

// Pixel ratio range for the canvases
export const dpr = low ? [1, 1] : [1, 1.5]
// Anti-aliasing samples for the post-processing composer
export const msaa = low ? 0 : 4
// Skill-door mirror render target (width x height)
export const mirrorSize = low ? [384, 525] : [768, 1050]
