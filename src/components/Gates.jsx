import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import Concrete from './Concrete'
import { skillGroups } from '../data/skills'
import { scroll } from '../lib/scroll'
import { lightState } from '../lib/light'
import { mirrorSize, adapt } from '../lib/quality'
import { vp } from '../lib/viewport'
import { HALL_MID_Y, GATE_Z0, GATE_STEP, smooth, holdAt, gateZ } from '../lib/path'

const FONT = '"Inter Variable", "Segoe UI", sans-serif'
const UPRIGHT = -Math.PI / 2 // keeps everything upright once the world has rolled 90 degrees

// The wall across the hall, and the short tunnel through it
const BW = 7.2 // wall width
const BH = 10.2 // wall height
const OW = 3.6 // opening width
const OH = 4.8 // opening height
const D = 1.8 // wall thickness (tunnel length)

// The sliding steel door
const PANEL_W = 3.9
const PANEL_H = 5.2
const SLIDE = 3.95
const RAIL_Y = 2.8
const HANG_Y = 2.72

// The mirror behind the door
const MW = 3.3
const MH = 4.5
const MZ = -1.1 // how deep in the tunnel it sits

const BOLTS = [[-1.65, 2.3], [1.65, 2.3], [-1.65, -2.3], [1.65, -2.3], [-1.65, 0], [1.65, 0]]

const box = new THREE.BoxGeometry(1, 1, 1)
const bolt = new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12)
const steel = new THREE.MeshStandardMaterial({ color: '#202126', metalness: 0.85, roughness: 0.42 })

/* ---------- Textures ---------- */

// A canvas texture that can be redrawn once the font has loaded
function makeLive(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const redraw = () => {
    const g = c.getContext('2d')
    g.clearRect(0, 0, w, h)
    draw(g)
    t.needsUpdate = true
  }
  redraw()
  return { t, redraw }
}

function wrap(g, text, maxW) {
  const lines = []
  let line = ''
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (g.measureText(test).width > maxW && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

// The skills, drawn crisp and bright so they read clearly on the smoked glass
function drawMirrorText(g, grp) {
  const W = 1000
  const H = 1360
  const M = 84
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.shadowColor = 'rgba(0,0,0,0.7)'
  g.shadowBlur = 8
  g.shadowOffsetY = 3

  g.fillStyle = '#d9c9a8'
  g.font = `600 32px ${FONT}`
  g.fillText('SKILLS', M, 132)

  g.fillStyle = '#fbf6ea'
  const grouped = !!grp.sections
  const titleWidth = W - 2 * M
  // Largest title size that keeps the title to three lines at most
  let titleSize = grouped ? 86 : 118
  while (titleSize > 60) {
    g.font = `800 ${titleSize}px ${FONT}`
    if (wrap(g, grp.title.toUpperCase(), titleWidth).length <= (grouped ? 3 : 3)) break
    titleSize -= 4
  }
  const titleLine = Math.round(titleSize * 1.09)
  g.font = `800 ${titleSize}px ${FONT}`
  let y = 150
  for (const line of wrap(g, grp.title.toUpperCase(), titleWidth)) {
    y += titleLine
    g.fillText(line, M, y, titleWidth)
  }

  y += 46
  g.shadowBlur = 0
  g.shadowOffsetY = 0
  g.fillStyle = 'rgba(251,246,234,0.5)'
  g.fillRect(M, y, W - 2 * M, 3)
  g.shadowBlur = 8
  g.shadowOffsetY = 3

  y += 36
  if (grouped) {
    const gap = 34
    const colW = (W - 2 * M - gap) / 2
    grp.sections.forEach((section, index) => {
      const x = M + index * (colW + gap)
      g.fillStyle = '#d9c9a8'
      g.font = `700 30px ${FONT}`
      const heading = wrap(g, section.title.toUpperCase(), colW)
      heading.forEach((line, i) => g.fillText(line, x, y + 34 + i * 36))

      g.fillStyle = '#fbf6ea'
      g.font = `500 34px ${FONT}`
      let itemY = y + 34 + heading.length * 36 + 20
      section.items.forEach((item) => {
        const lines = wrap(g, item, colW - 30)
        g.fillStyle = '#d9c9a8'
        g.fillRect(x, itemY - 15, 10, 10)
        g.fillStyle = '#fbf6ea'
        lines.forEach((line, lineIndex) => {
          g.fillText(line, x + 24, itemY + lineIndex * 38)
        })
        itemY += lines.length * 38 + 12
      })
    })
  } else {
    // Fit the list in the space left: shrink the type until every item
    // (wrapped if needed) sits above the bottom margin
    const room = H - 96 - y
    const textW = W - 2 * M - 48
    let size = 62
    let rows
    let line
    let gap
    for (; size >= 30; size -= 2) {
      g.font = `600 ${size}px ${FONT}`
      rows = grp.items.map((it) => wrap(g, it, textW))
      line = Math.round(size * 1.14)
      gap = Math.round(size * 0.62)
      const used = rows.reduce((n, r) => n + r.length * line + gap, 0)
      if (used <= room) break
    }
    g.font = `600 ${size}px ${FONT}`
    // Spread any leftover space so the list ends evenly, capped so it never looks loose
    const used = rows.reduce((n, r) => n + r.length * line + gap, 0)
    const extra = Math.min(Math.max(0, room - used) / rows.length, size * 0.5)
    rows.forEach((r) => {
      y += line + gap * 0.5 + extra * 0.5
      g.fillStyle = '#d9c9a8'
      g.fillRect(M, y - size * 0.4, size * 0.22, size * 0.22)
      g.fillStyle = '#fbf6ea'
      r.forEach((t, i) => g.fillText(t, M + 48, y + i * line, textW))
      y += (r.length - 1) * line + gap * 0.5 + extra * 0.5
    })
  }
}

// A clean dark steel-glass panel behind the lettering
function fogTexture() {
  const W = 512
  const H = 698
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, 'rgba(19,20,24,0.92)')
  bg.addColorStop(1, 'rgba(9,10,12,0.95)')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)

  // One soft diagonal sheen, like light across glass
  const sh = g.createLinearGradient(0, 0, W, H)
  sh.addColorStop(0.28, 'rgba(255,255,255,0)')
  sh.addColorStop(0.4, 'rgba(255,255,255,0.05)')
  sh.addColorStop(0.52, 'rgba(255,255,255,0)')
  g.fillStyle = sh
  g.fillRect(0, 0, W, H)

  // Thin inner border and red corner marks
  g.strokeStyle = 'rgba(233,231,226,0.28)'
  g.lineWidth = 2
  g.strokeRect(14, 14, W - 28, H - 28)
  g.strokeStyle = '#ff2a1f'
  g.lineWidth = 4
  for (const [x, y, dx, dy] of [
    [14, 14, 1, 1],
    [W - 14, 14, -1, 1],
    [14, H - 14, 1, -1],
    [W - 14, H - 14, -1, -1],
  ]) {
    g.beginPath()
    g.moveTo(x + dx * 30, y)
    g.lineTo(x, y)
    g.lineTo(x, y + dy * 30)
    g.stroke()
  }

  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* ---------- Where each door is in its journey ---------- */

export function stateOf(k, p, camZ) {
  const hk = holdAt(k, p) // 0 at the start of the stop, 1 at the end
  const wz = gateZ(k)
  const gone = 1 - smooth(wz - 3.6, wz - 6.6, camZ) // closes again once you are past it
  const away = 1 - smooth(0.76, 0.9, hk)
  return {
    open: smooth(-0.1, 0.22, hk) * gone, // door slides open
    fog: smooth(0.12, 0.4, hk) * away * gone, // glass smokes over
    txt: smooth(0.26, 0.5, hk) * away * gone, // text appears
    sink: smooth(0.8, 1.04, hk), // the mirror sinks away so you can pass
  }
}

/* ---------- Pieces ---------- */

function Steel({ s, p, r }) {
  return <mesh geometry={box} material={steel} scale={s} position={p} rotation={r} />
}

// The thick concrete wall with the tunnel through it
function Bulkhead() {
  const cz = -D / 2
  const sideW = (BW - OW) / 2
  const sideX = (BW + OW) / 4
  const capH = (BH - OH) / 2
  const capY = (BH + OH) / 4
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * sideX, 0, cz]}>
          <boxGeometry args={[sideW, BH, D]} />
          <Concrete repeat={[0.7, 3.4]} color="#7b7b80" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * capY, cz]}>
          <boxGeometry args={[OW, capH, D]} />
          <Concrete repeat={[1, 1]} color="#6f6f74" />
        </mesh>
      ))}

      {/* Steel frame around the opening */}
      <Steel s={[OW + 0.36, 0.14, 0.08]} p={[0, OH / 2 + 0.07, 0.04]} />
      <Steel s={[OW + 0.36, 0.14, 0.08]} p={[0, -OH / 2 - 0.07, 0.04]} />
      <Steel s={[0.14, OH, 0.08]} p={[-OW / 2 - 0.07, 0, 0.04]} />
      <Steel s={[0.14, OH, 0.08]} p={[OW / 2 + 0.07, 0, 0.04]} />

      {/* Rail the door hangs from */}
      <Steel s={[6.9, 0.12, 0.12]} p={[0, RAIL_Y, 0.45]} />
      <Steel s={[0.16, 0.34, 0.3]} p={[-3.3, RAIL_Y - 0.05, 0.3]} />
      <Steel s={[0.16, 0.34, 0.3]} p={[3.3, RAIL_Y - 0.05, 0.3]} />
    </group>
  )
}

function Station({ grp, k }) {
  const z = GATE_Z0 - k * GATE_STEP
  const wz = gateZ(k)
  const dir = k % 2 === 0 ? -1 : 1 // which way the door slides

  const panel = useRef()
  const mirrorGroup = useRef()
  const indMat = useRef()
  const lampMat = useRef()
  const fogMat = useRef()
  const txtMat = useRef()
  const glass = useRef()

  const live = useMemo(() => makeLive(1000, 1360, (g) => drawMirrorText(g, grp)), [grp])
  const fog = useMemo(() => fogTexture(), [])
  const mirrorObj = useMemo(
    () =>
      new Reflector(new THREE.PlaneGeometry(MW, MH), {
        color: new THREE.Color(0x90929a),
        textureWidth: mirrorSize[0],
        textureHeight: mirrorSize[1],
        clipBias: 0.003,
      }),
    []
  )

  // Redraw the text once the font is ready
  useEffect(() => {
    let alive = true
    if (document.fonts) document.fonts.ready.then(() => alive && live.redraw())
    return () => {
      alive = false
    }
  }, [live])

  // Free the GPU memory of everything made here when the station goes away
  useEffect(
    () => () => {
      live.t.dispose()
      fog.dispose()
      mirrorObj.dispose()
    },
    [live, fog, mirrorObj]
  )
  const farAway = useRef(false)

  useFrame((state) => {
    const camZ = state.camera.position.z
    const s = stateOf(k, scroll.progress, camZ)
    const v = lightState.v
    const d = camZ - wz

    panel.current.position.x = dir * SLIDE * s.open
    indMat.current.emissiveIntensity = (0.5 + 2.5 * s.open) * v
    lampMat.current.emissiveIntensity = 4 * s.open * v

    // The mirror only renders while you are near it (one at a time)
    const g = mirrorGroup.current
    g.visible = d < 9.5 && d > -1.5 && s.sink < 0.995

    // Once the mirror is well out of sight, release its render target (about 40 MB with MSAA).
    // It is created again automatically the next time the mirror is drawn.
    const far = d > 30 || d < -12
    if (far && !farAway.current) mirrorObj.getRenderTarget().dispose()
    farAway.current = far
    g.position.y = -s.sink * 5.6
    fogMat.current.opacity = s.fog
    txtMat.current.opacity = vp.cards ? 0 : s.txt // portrait: the text is an HTML card instead

    // Last resort on a slow device: the live reflection becomes plain dark glass (same timing)
    const flat = adapt.level >= 3
    if (flat && mirrorObj.visible) {
      mirrorObj.visible = false
      glass.current.visible = true
      mirrorObj.getRenderTarget().dispose()
    }
  })

  return (
    <group position={[0, HALL_MID_Y, z]} rotation={[0, 0, UPRIGHT]}>
      <Bulkhead />

      {/* Lamp above the opening: dim amber when sealed, warm white when open */}
      <mesh position={[0, 3.25, 0.03]}>
        <boxGeometry args={[0.18, 0.18, 0.06]} />
        <meshStandardMaterial
          ref={indMat}
          color="#101010"
          emissive="#ffb35c"
          emissiveIntensity={0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Light fixture inside the tunnel */}
      <mesh position={[0, OH / 2 - 0.03, -0.6]}>
        <boxGeometry args={[1.0, 0.04, 0.24]} />
        <meshStandardMaterial
          ref={lampMat}
          color="#101010"
          emissive="#ffe0b0"
          emissiveIntensity={0}
          toneMapped={false}
        />
      </mesh>

      {/* The mirror behind the door */}
      <group ref={mirrorGroup} position={[0, 0, MZ]}>
        <Steel s={[MW + 0.28, MH + 0.28, 0.1]} p={[0, 0, -0.07]} />
        <primitive object={mirrorObj} />
        <mesh ref={glass} visible={false}>
          <planeGeometry args={[MW, MH]} />
          <meshBasicMaterial color="#1b1c21" toneMapped={false} />
        </mesh>

        {/* Smoked glass, then the lettering */}
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[MW, MH]} />
          <meshBasicMaterial
            ref={fogMat}
            map={fog}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[MW, MH]} />
          <meshBasicMaterial
            ref={txtMat}
            map={live.t}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Steel frame */}
        <Steel s={[MW + 0.28, 0.14, 0.12]} p={[0, MH / 2 + 0.07, 0.03]} />
        <Steel s={[MW + 0.28, 0.14, 0.12]} p={[0, -MH / 2 - 0.07, 0.03]} />
        <Steel s={[0.14, MH, 0.12]} p={[-MW / 2 - 0.07, 0, 0.03]} />
        <Steel s={[0.14, MH, 0.12]} p={[MW / 2 + 0.07, 0, 0.03]} />
        {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => (
          <mesh
            key={`${x}${y}`}
            geometry={bolt}
            material={steel}
            position={[x * (MW / 2 + 0.07), y * (MH / 2 + 0.07), 0.1]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        ))}
      </group>

      {/* The sliding steel door */}
      <group ref={panel} position={[0, 0, 0.26]}>
        <Steel s={[0.12, 0.3, 0.1]} p={[-1.0, HANG_Y, 0.19]} />
        <Steel s={[0.12, 0.3, 0.1]} p={[1.0, HANG_Y, 0.19]} />

        <mesh>
          <boxGeometry args={[PANEL_W, PANEL_H, 0.2]} />
          <Concrete repeat={[1.3, 1.8]} color="#6a6c71" />
        </mesh>

        {/* Steel border and ribs */}
        <Steel s={[PANEL_W, 0.12, 0.05]} p={[0, PANEL_H / 2 - 0.06, 0.1]} />
        <Steel s={[PANEL_W, 0.12, 0.05]} p={[0, -PANEL_H / 2 + 0.06, 0.1]} />
        <Steel s={[0.12, PANEL_H, 0.05]} p={[-PANEL_W / 2 + 0.06, 0, 0.1]} />
        <Steel s={[0.12, PANEL_H, 0.05]} p={[PANEL_W / 2 - 0.06, 0, 0.1]} />
        <Steel s={[PANEL_W - 0.24, 0.05, 0.04]} p={[0, 1.0, 0.11]} />
        <Steel s={[PANEL_W - 0.24, 0.05, 0.04]} p={[0, -1.0, 0.11]} />

        {/* Handle */}
        <Steel s={[0.07, 1.1, 0.07]} p={[-dir * (PANEL_W / 2 - 0.35), -0.2, 0.2]} />
        <Steel s={[0.05, 0.05, 0.1]} p={[-dir * (PANEL_W / 2 - 0.35), 0.25, 0.15]} />
        <Steel s={[0.05, 0.05, 0.1]} p={[-dir * (PANEL_W / 2 - 0.35), -0.65, 0.15]} />

        {BOLTS.map(([x, y]) => (
          <mesh
            key={`${x}${y}`}
            geometry={bolt}
            material={steel}
            position={[x, y, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        ))}
      </group>
    </group>
  )
}

export default function Gates() {
  const lightGroup = useRef()
  const light = useRef()

  // One warm light follows whichever door is open, so the light count never changes
  useFrame((state) => {
    const p = scroll.progress
    const camZ = state.camera.position.z
    let best = 0
    let bk = 0
    skillGroups.forEach((_, k) => {
      const o = stateOf(k, p, camZ).open
      if (o > best) {
        best = o
        bk = k
      }
    })
    lightGroup.current.position.z = GATE_Z0 - bk * GATE_STEP
    light.current.intensity = 20 * best * lightState.v
  })

  return (
    <>
      {skillGroups.map((grp, k) => (
        <Station key={grp.id} grp={grp} k={k} />
      ))}
      <group ref={lightGroup} position={[0, HALL_MID_Y, GATE_Z0]} rotation={[0, 0, UPRIGHT]}>
        <pointLight ref={light} position={[0, 1.9, -0.5]} intensity={0} distance={9} color="#ffcf94" />
      </group>
    </>
  )
}