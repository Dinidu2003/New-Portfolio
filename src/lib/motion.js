// The visitor's reduced-motion setting, kept live (it can change while the page is open).
import { useSyncExternalStore } from 'react'

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

// Shared and mutable: read it inside useFrame / requestAnimationFrame loops
export const motion = { reduced: !!(mq && mq.matches) }

const listeners = new Set()
if (mq) {
  const on = () => {
    motion.reduced = mq.matches
    listeners.forEach((f) => f())
  }
  if (mq.addEventListener) mq.addEventListener('change', on)
  else mq.addListener(on)
}

export const useReducedMotion = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => motion.reduced
  )
