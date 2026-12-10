import { useEffect } from 'react'
import { scroll } from '../lib/scroll'
import { fx } from '../lib/light'
import { audio } from '../audio'
import {
  pathAt,
  holdAt,
  rollAt,
  smooth,
  G,
  EXP_N,
  PAUSE_IDX,
  landIdx,
  DD_B,
  DEPTH_B,
} from '../lib/path'

export default function Sound() {
  useEffect(() => {
    const was = {}
    // +1 when a value rises through a threshold, -1 when it falls through it
    const cross = (key, v, th) => {
      const prev = was[key] ?? v
      was[key] = v
      if (prev < th && v >= th) return 1
      if (prev >= th && v < th) return -1
      return 0
    }

    let id
    let lastP = scroll.progress
    let speed = 0
    let frame = 0

    const loop = () => {
      const p = scroll.progress
      const path = pathAt(p)
      const z = path.z
      frame++

      // How fast the visitor is scrolling (drives the wind)
      speed += (Math.min(1, Math.abs(p - lastP) * 900) - speed) * 0.08
      lastP = p

      // Overall depth: the drone gets lower the further in you are
      if (frame % 8 === 0) {
        const lvl = 0.12 + 0.5 * smooth(0, 0.55, p) + 0.38 * smooth(0, DEPTH_B, path.depth)
        audio.setDepth(Math.min(1, lvl))
      }

      // The 90 degree rotation
      const roll = rollAt(z)
      if (cross('r1', roll, 0.15) === 1) audio.whoosh(2.4, 'in', 1)
      if (cross('r2', roll, 0.85) === -1) audio.whoosh(2.4, 'out', 1)

      // Skills doors
      for (let k = 0; k < G; k++) {
        const hk = holdAt(k, p)
        if (cross('o' + k, hk, 0) === 1) audio.slide(1.7, true)
        if (cross('t' + k, hk, 0.3) === 1) audio.shimmer()
      }

      // The dead end, the floor splitting, the fall
      const hp = holdAt(PAUSE_IDX, p)
      if (cross('p1', hp, 0.12) === 1) audio.crackle(6)
      if (cross('p2', hp, 0.35) === 1) audio.swell(1, 3.6)
      if (cross('td', path.dd, 0.4) === 1) audio.grind(2.2)
      if (cross('fl', path.dd, 3) === 1) audio.whoosh(3.2, 'down', 1)

      const windBase = smooth(0.3, 6, path.depth) * (1 - smooth(DD_B - 10, DD_B, path.dd))
      audio.setWind(windBase * (0.2 + 0.8 * speed))

      // Each landing's lid
      for (let j = 0; j < EXP_N; j++) {
        if (cross('ld' + j, holdAt(landIdx(j), p), 0.5) === 1) audio.slide(1.4, true)
      }

      // Message sent: paper, tube, bell
      if (cross('s0', fx.send, 0.01) === 1) audio.paper()
      if (cross('s1', fx.send, 0.3) === 1) audio.tube()
      if (cross('s2', fx.send, 0.78) === 1) audio.chime()

      id = requestAnimationFrame(loop)
    }
    loop()

    // Interface sounds: hover, click and typing
    const sel = 'button, a, [role="tab"]'
    let lastEl = null
    const onOver = (e) => {
      if (e.pointerType !== 'mouse') return
      const el = e.target.closest && e.target.closest(sel)
      if (el && el !== lastEl) audio.hover()
      lastEl = el
    }
    const onDown = (e) => {
      if (e.target.closest && e.target.closest(sel)) audio.click()
    }
    const onKey = (e) => {
      const t = e.target
      if (!t || !(t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') audio.type()
    }
    window.addEventListener('pointerover', onOver)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return null
}