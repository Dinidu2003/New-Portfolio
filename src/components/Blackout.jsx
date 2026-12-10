import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../lib/motion'
import { blackout } from '../lib/light'

// Reduced motion only: a black layer over the 3D scene while the camera turns 90 degrees.
// Its opacity is copied from blackout.v, which the camera rig works out from the camera position.
export default function Blackout() {
  const reduced = useReducedMotion()
  const el = useRef(null)

  useEffect(() => {
    if (!reduced) return
    let raf = 0
    let last = -1
    const tick = () => {
      const v = blackout.v
      if (v !== last && el.current) {
        el.current.style.opacity = v
        last = v
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [reduced])

  return reduced ? <div ref={el} className="blackout" /> : null
}
