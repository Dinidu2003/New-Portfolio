import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../audio'
import Concrete from './Concrete'
import { timeline } from '../data/experience'
import { scroll } from '../lib/scroll'
import { lightState, fx } from '../lib/light'
import { vp } from '../lib/viewport'
import { motion } from '../lib/motion'
import {
  smooth,
  holdAt,
  pathAt,
  ZSTOP,
  SHAFT_W as W,
  SHAFT_D as D,
  HALL_END,
  YB,
  LOWER_L,
  LOWER_END,
  landingY,
  landIdx,
  HOLD_H,
  DD_B,
  PAUSE_IDX,
} from '../lib/path'

const FONT = '"Inter Variable", "Segoe UI", sans-serif'
const HALF = D / 2
const LW = 1400 // plaque texture size
const LH = 976

const stripMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  emissive: '#ffe6c8',
  emissiveIntensity: 0,
  toneMapped: false,
})
const accentMat = new THREE.MeshStandardMaterial({
  color: '#000000',
  emissive: '#ff2a1f',
  emissiveIntensity: 0,
  toneMapped: false,
})

/* ---------- The plaque on each lid ---------- */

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

// Lays out the text at scale k; returns the height used (dry = measure only)
function layout(g, e, k, dry) {
  const X = 80
  const W2 = LW - 160
  let y = 300

  g.font = `800 ${60 * k}px ${FONT}`
  for (const line of wrap(g, e.title, W2)) {
    y += 74 * k
    if (!dry) {
      g.fillStyle = '#f4eee0'
      g.fillText(line, X, y)
    }
  }

  if (e.sub) {
    y += 8 * k
    g.font = `500 ${34 * k}px ${FONT}`
    for (const line of wrap(g, e.sub, W2)) {
      y += 46 * k
      if (!dry) {
        g.fillStyle = '#b9b2a2'
        g.fillText(line, X, y)
      }
    }
  }

  if (e.lines && e.lines.length) {
    y += 34 * k
    if (!dry) {
      g.fillStyle = 'rgba(244,238,224,0.3)'
      g.fillRect(X, y, W2, 3)
    }
    y += 16 * k
    g.font = `500 ${38 * k}px ${FONT}`
    for (const b of e.lines) {
      wrap(g, b, W2 - 52).forEach((line, i) => {
        y += 52 * k
        if (!dry) {
          if (i === 0) {
            g.fillStyle = '#d8c8a8'
            g.fillRect(X, y - 22 * k, 14 * k, 14 * k)
          }
          g.fillStyle = '#f4eee0'
          g.fillText(line, X + 52, y)
        }
      })
      y += 14 * k
    }
  }
  return y
}

function drawLid(g, e) {
  g.fillStyle = 'rgba(8,9,12,0.92)'
  g.fillRect(0, 0, LW, LH)
  g.strokeStyle = 'rgba(233,231,226,0.3)'
  g.lineWidth = 4
  g.strokeRect(14, 14, LW - 28, LH - 28)
  g.fillStyle = '#ff2a1f'
  g.fillRect(14, 14, 150, 8)
  g.fillRect(14, 14, 8, 150)

  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#f4eee0'
  g.font = `800 210px ${FONT}`
  g.fillText(e.year, 80, 250)
  const yw = g.measureText(e.year).width
  g.fillStyle = '#d8c8a8'
  g.font = `700 38px ${FONT}`
  g.fillText(e.kicker.toUpperCase(), 80 + yw + 44, 250)
  g.fillStyle = '#ff2a1f'
  g.fillRect(80, 284, 96, 6)

  // Shrink the text a little if an entry has a lot to say
  let k = 1
  while (k > 0.6 && layout(g, e, k, true) > LH - 60) k -= 0.05
  layout(g, e, k, false)
}

function makeLid(e) {
  const c = document.createElement('canvas')
  c.width = LW
  c.height = LH
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const redraw = () => {
    const g = c.getContext('2d')
    g.clearRect(0, 0, LW, LH)
    drawLid(g, e)
    t.needsUpdate = true
  }
  redraw()
  return { t, redraw }
}

/* ---------- The dead end ---------- */

// One lamp over the wall. It flickers and dims during the pause.
function DeadEnd() {
  const m = useRef()
  useFrame((state) => {
    const hk = holdAt(PAUSE_IDX, scroll.progress)
    const t = state.clock.elapsedTime
    // Flickers at most about 4 times a second (was about 18), dipping to 35%; no flicker with reduced motion
    const flicker =
      !motion.reduced && hk > 0.15 && hk < 1.6 && Math.sin(t * 10) + Math.sin(t * 14) > 0.7 ? 0.35 : 1
    const fade = 1 - 0.6 * smooth(0.5, 1.4, hk)
    m.current.emissiveIntensity = 3.2 * flicker * fade * lightState.v
  })
  return (
    <mesh position={[0, 5.2, HALL_END + 0.07]}>
      <boxGeometry args={[3.4, 0.14, 0.14]} />
      <meshStandardMaterial
        ref={m}
        color="#101010"
        emissive="#ffe6c8"
        emissiveIntensity={0}
        toneMapped={false}
      />
    </mesh>
  )
}

// Dims the hall lights as the drop begins
function FallFx() {
  useFrame(() => {
    const p = scroll.progress
    const hk = holdAt(PAUSE_IDX, p)
    const { dd } = pathAt(p)
    fx.dim = 1 - 0.5 * smooth(0.15, 1, hk) * (1 - smooth(DD_B - 6, DD_B, dd))
  })
  return null
}

/* ---------- The floor indicator at the dead end ---------- */

const indSteel = new THREE.MeshStandardMaterial({ color: '#202126', metalness: 0.85, roughness: 0.42 })

// The glowing amber digits on the indicator screen
function makeDigits(text) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const redraw = () => {
    const g = c.getContext('2d')
    g.clearRect(0, 0, 512, 256)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 190px ${FONT}`
    g.shadowColor = '#ffb35c'
    g.shadowBlur = 26
    g.fillStyle = '#ffb35c'
    g.fillText(text, 256, 140)
    g.shadowBlur = 0
    g.globalAlpha = 0.6
    g.fillStyle = '#fff1d6'
    g.fillText(text, 256, 140)
    t.needsUpdate = true
  }
  redraw()
  return { t, redraw }
}

// A glowing down arrow for the indicator
function makeArrow() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')
  const draw = () => {
    g.shadowColor = '#ffb35c'
    g.shadowBlur = 26
    g.fillStyle = '#ffb35c'
    g.fillRect(108, 34, 40, 108)
    g.beginPath()
    g.moveTo(50, 132)
    g.lineTo(206, 132)
    g.lineTo(128, 224)
    g.closePath()
    g.fill()
    g.shadowBlur = 0
    g.globalAlpha = 0.6
    g.fillStyle = '#fff1d6'
    g.fillRect(108, 34, 40, 108)
    g.beginPath()
    g.moveTo(50, 132)
    g.lineTo(206, 132)
    g.lineTo(128, 224)
    g.closePath()
    g.fill()
  }
  draw()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// The floor at the dead end: two slabs that grind apart
function Trapdoor() {
  const l = useRef()
  const r = useRef()
  useFrame(() => {
    const { dd } = pathAt(scroll.progress)
    const o = smooth(0.4, 3, dd)
    l.current.position.x = -2.55 - 5.4 * o
    r.current.position.x = 2.55 + 5.4 * o
  })
  return (
    <>
      <mesh ref={l} position={[-2.55, -0.225, ZSTOP]}>
        <boxGeometry args={[5.1, 0.45, D]} />
        <Concrete repeat={[5.1 / 2.5, D / 2.5]} color="#6f6f6f" roughness={0.9} />
      </mesh>
      <mesh ref={r} position={[2.55, -0.225, ZSTOP]}>
        <boxGeometry args={[5.1, 0.45, D]} />
        <Concrete repeat={[5.1 / 2.5, D / 2.5]} color="#6f6f6f" roughness={0.9} />
      </mesh>
    </>
  )
}

// A steel floor indicator showing B1; the digits flare and click as the pause begins
function FloorIndicator() {
  const wz = HALL_END
  const Bt = useMemo(() => makeDigits('B1'), [])
  const arrow = useMemo(() => makeArrow(), [])
  const bMat = useRef()
  const aMat = useRef()
  const down = useRef(false)
  const flare = useRef(0)

  useEffect(() => {
    let alive = true
    if (document.fonts) document.fonts.ready.then(() => alive && Bt.redraw())
    return () => {
      alive = false
    }
  }, [Bt])

  useEffect(
    () => () => {
      Bt.t.dispose()
      arrow.dispose()
    },
    [Bt, arrow]
  )

  useFrame((state, dt) => {
    const hk = holdAt(PAUSE_IDX, scroll.progress)
    const started = hk > 0.45

    // The soft click and a flare, once, as the drop is about to begin
    if (started && !down.current) {
      audio.click()
      flare.current = 1
    }
    down.current = started
    flare.current = motion.reduced ? 0 : flare.current * Math.exp(-dt * 3)

    const glow = (1.1 + 1.8 * flare.current) * lightState.v
    bMat.current.color.setScalar(glow)
    aMat.current.color.setScalar(glow)
    aMat.current.opacity = motion.reduced ? 0.9 : 0.62 + 0.38 * Math.sin(state.clock.elapsedTime * 3.2)
  })

  const y = 4.3 // height of the indicator on the wall

  return (
    <group>
      {/* Plate, steel frame and bolts */}
      <mesh position={[0, y, wz + 0.04]}>
        <boxGeometry args={[2.0, 1.1, 0.08]} />
        <meshStandardMaterial color="#0b0c0e" roughness={0.8} />
      </mesh>
      <mesh material={indSteel} position={[0, y + 0.55, wz + 0.06]}><boxGeometry args={[2.14, 0.08, 0.1]} /></mesh>
      <mesh material={indSteel} position={[0, y - 0.55, wz + 0.06]}><boxGeometry args={[2.14, 0.08, 0.1]} /></mesh>
      <mesh material={indSteel} position={[-1.03, y, wz + 0.06]}><boxGeometry args={[0.08, 1.1, 0.1]} /></mesh>
      <mesh material={indSteel} position={[1.03, y, wz + 0.06]}><boxGeometry args={[0.08, 1.1, 0.1]} /></mesh>
      {[[-0.9, 0.45], [0.9, 0.45], [-0.9, -0.45], [0.9, -0.45]].map(([x, dy]) => (
        <mesh key={`${x}${dy}`} material={indSteel} position={[x, y + dy, wz + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.05, 12]} />
        </mesh>
      ))}

      {/* The glowing B1, with a down arrow beside it */}
      <mesh position={[-0.38, y, wz + 0.086]}>
        <planeGeometry args={[1.7, 0.85]} />
        <meshBasicMaterial ref={bMat} map={Bt.t} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0.56, y, wz + 0.088]}>
        <planeGeometry args={[0.52, 0.52]} />
        <meshBasicMaterial ref={aMat} map={arrow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ---------- The shaft ---------- */

function ShaftWalls() {
  const h = -YB // full height, from the hall floor down to the bottom floor
  const upper = h - 7 // the far wall stops above the lower hall's opening
  return (
    <group>
      <mesh position={[-W / 2, YB / 2, ZSTOP]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[D, h]} />
        <Concrete repeat={[D / 3, h / 3]} color="#626267" />
      </mesh>
      <mesh position={[W / 2, YB / 2, ZSTOP]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[D, h]} />
        <Concrete repeat={[D / 3, h / 3]} color="#626267" />
      </mesh>
      <mesh position={[0, YB / 2, ZSTOP + HALF]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, h]} />
        <Concrete repeat={[W / 3, h / 3]} color="#5c5c61" />
      </mesh>
      <mesh position={[0, -upper / 2, ZSTOP - HALF]}>
        <planeGeometry args={[W, upper]} />
        <Concrete repeat={[W / 3, upper / 3]} color="#5c5c61" />
      </mesh>
    </group>
  )
}

// One landing: a concrete frame, a lid with the plaque, and light bars on the walls
function Landing({ e, j }) {
  const y = landingY(j)
  const dir = j % 2 === 0 ? -1 : 1 // which way the lid slides
  const lid = useRef()
  const txt = useRef()
  const live = useMemo(() => makeLid(e), [e])
  const lampMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#101010',
        emissive: '#ffd9a0',
        emissiveIntensity: 0,
        toneMapped: false,
      }),
    []
  )

  useEffect(() => {
    let alive = true
    if (document.fonts) document.fonts.ready.then(() => alive && live.redraw())
    return () => {
      alive = false
    }
  }, [live])

  useEffect(
    () => () => {
      live.t.dispose()
      lampMat.dispose()
    },
    [live, lampMat]
  )

  useFrame((state) => {
    const hk = holdAt(landIdx(j), scroll.progress)
    lid.current.position.x = dir * 6.9 * smooth(0.5, 0.98, hk)

    const camY = state.camera.position.y
    // readable only when you are close (portrait: shown as an HTML card instead)
    txt.current.opacity = vp.cards ? 0 : smooth(10, 6.5, camY - (y + 0.3))
    const near = 1 - smooth(0, 12, Math.abs(camY - (y + HOLD_H)))
    lampMat.emissiveIntensity = (0.6 + 3.4 * near) * lightState.v
  })

  return (
    <group position={[0, y, ZSTOP]}>
      {/* Frame with a 6 x 4 opening in the middle */}
      <mesh position={[-4, -0.25, 0]}>
        <boxGeometry args={[2, 0.5, D]} />
        <Concrete repeat={[0.8, 4.8]} color="#6c6c70" />
      </mesh>
      <mesh position={[4, -0.25, 0]}>
        <boxGeometry args={[2, 0.5, D]} />
        <Concrete repeat={[0.8, 4.8]} color="#6c6c70" />
      </mesh>
      <mesh position={[0, -0.25, 4]}>
        <boxGeometry args={[6, 0.5, 4]} />
        <Concrete repeat={[2.4, 1.6]} color="#6c6c70" />
      </mesh>
      <mesh position={[0, -0.25, -4]}>
        <boxGeometry args={[6, 0.5, 4]} />
        <Concrete repeat={[2.4, 1.6]} color="#6c6c70" />
      </mesh>

      {/* Light bars along the walls */}
      <mesh material={lampMat} position={[-4.94, 0.6, 0]}>
        <boxGeometry args={[0.1, 0.08, 10]} />
      </mesh>
      <mesh material={lampMat} position={[4.94, 0.6, 0]}>
        <boxGeometry args={[0.1, 0.08, 10]} />
      </mesh>

      {/* The lid, with the plaque on top */}
      <group ref={lid}>
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[6.8, 0.3, 4.8]} />
          <Concrete repeat={[2.7, 1.9]} color="#6a6c71" />
        </mesh>
        <mesh position={[0, 0.302, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.6, 4.6]} />
          <meshBasicMaterial
            ref={txt}
            map={live.t}
            transparent
            opacity={0}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}

/* ---------- The quiet hall at the bottom ---------- */

/* ---------- The message desk ---------- */

const DZ = LOWER_END + 2.4 // desk position
const TZ = LOWER_END + 0.55 // pneumatic tube position
const DY = YB + 1 // desk top height

const brass = new THREE.MeshStandardMaterial({ color: '#a9854a', metalness: 0.9, roughness: 0.34 })
const darkSteel = new THREE.MeshStandardMaterial({ color: '#1c1d21', metalness: 0.7, roughness: 0.5 })
const glassMat = new THREE.MeshStandardMaterial({
  color: '#cfe0e6',
  transparent: true,
  opacity: 0.16,
  roughness: 0.1,
  depthWrite: false,
})
const keyGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10)

// The sheet in the typewriter
function sheetTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 320
  const g = c.getContext('2d')
  g.fillStyle = '#e8e1cf'
  g.fillRect(0, 0, 256, 320)
  g.fillStyle = '#6c6657'
  for (let i = 0; i < 9; i++) g.fillRect(24, 40 + i * 26, 150 + ((i * 53) % 70), 6)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// The small SENT plate on the front of the desk
function makeTag() {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 90
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const redraw = () => {
    const g = c.getContext('2d')
    g.fillStyle = '#17181b'
    g.fillRect(0, 0, 320, 90)
    g.strokeStyle = '#a9854a'
    g.lineWidth = 4
    g.strokeRect(4, 4, 312, 82)
    g.fillStyle = '#f4eee0'
    g.font = `700 44px ${FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('SENT', 160, 48)
    t.needsUpdate = true
  }
  redraw()
  return { t, redraw }
}

function Desk() {
  const can = useRef()
  const ring = useRef()
  const tagMat = useRef()
  const light = useRef()
  const bulb = useRef()
  const sheet = useMemo(() => sheetTexture(), [])
  const tag = useMemo(() => makeTag(), [])

  useEffect(() => {
    let alive = true
    if (document.fonts) document.fonts.ready.then(() => alive && tag.redraw())
    return () => {
      alive = false
    }
  }, [tag])

  useEffect(
    () => () => {
      tag.t.dispose()
      sheet.dispose()
    },
    [tag, sheet]
  )

  useFrame((state) => {
    const v = lightState.v
    const k = smooth(LOWER_END + 26, LOWER_END + 14, state.camera.position.z)
    light.current.intensity = 34 * k * v
    bulb.current.emissiveIntensity = (0.4 + 3 * k) * v

    // The canister rises up the tube once the message has gone through
    const s = fx.send
    can.current.position.y = YB + 1.8 + smooth(0.35, 0.8, s) * 4.8
    can.current.visible = s > 0.01 && s < 0.82
    ring.current.emissiveIntensity = (0.25 + 4 * smooth(0.76, 0.84, s) * (1 - smooth(0.84, 1, s))) * v
    tagMat.current.emissiveIntensity = 2.2 * smooth(0.8, 0.9, s) * v
  })

  return (
    <group>
      {/* Pneumatic tube: brass base, glass section, collars, a glowing ring at the top */}
      <mesh material={brass} position={[0, YB + 0.7, TZ]}>
        <cylinderGeometry args={[0.17, 0.19, 1.4, 24]} />
      </mesh>
      <mesh material={glassMat} position={[0, YB + 4.2, TZ]}>
        <cylinderGeometry args={[0.15, 0.15, 5.6, 24]} />
      </mesh>
      {[1.45, 3, 4.5, 6].map((y) => (
        <mesh key={y} material={brass} position={[0, YB + y, TZ]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.17, 0.03, 10, 24]} />
        </mesh>
      ))}
      <mesh position={[0, YB + 6.75, TZ]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.035, 10, 24]} />
        <meshStandardMaterial
          ref={ring}
          color="#101010"
          emissive="#ffcf94"
          emissiveIntensity={0}
          toneMapped={false}
        />
      </mesh>

      {/* The canister that travels up the tube */}
      <group ref={can} position={[0, YB + 1.8, TZ]} visible={false}>
        <mesh material={brass}>
          <cylinderGeometry args={[0.09, 0.09, 0.36, 16]} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.1, 16]} />
          <meshStandardMaterial color="#e8e1cf" roughness={0.9} />
        </mesh>
      </group>

      {/* The desk */}
      <group position={[0, DY, DZ]}>
        <mesh position={[0, -0.07, 0]}>
          <boxGeometry args={[3.4, 0.14, 1.5]} />
          <Concrete repeat={[1.4, 0.6]} color="#7b7b80" />
        </mesh>
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} position={[x, -0.57, 0]}>
            <boxGeometry args={[0.22, 0.86, 1.4]} />
            <Concrete repeat={[0.3, 0.8]} color="#6c6c70" />
          </mesh>
        ))}

        {/* SENT plate on the front edge */}
        <mesh position={[0.55, -0.07, 0.752]}>
          <planeGeometry args={[0.5, 0.14]} />
          <meshStandardMaterial
            ref={tagMat}
            map={tag.t}
            emissiveMap={tag.t}
            emissive="#ffe0b0"
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>

        {/* Typewriter */}
        <group position={[-0.25, 0, 0.05]}>
          <mesh material={darkSteel} position={[0, 0.1, 0]}>
            <boxGeometry args={[1.0, 0.2, 0.7]} />
          </mesh>
          <mesh material={darkSteel} position={[0, 0.27, -0.14]}>
            <boxGeometry args={[0.9, 0.14, 0.34]} />
          </mesh>
          <mesh material={brass} position={[0, 0.4, -0.22]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 1.0, 16]} />
          </mesh>
          {[0, 1, 2].flatMap((r) =>
            Array.from({ length: 9 }, (_, c) => (
              <mesh
                key={`${r}-${c}`}
                geometry={keyGeo}
                material={brass}
                position={[-0.36 + c * 0.09, 0.225 + r * 0.03, 0.06 + r * 0.09]}
              />
            ))
          )}
          {/* The sheet standing up out of the platen */}
          <mesh position={[0, 0.85, -0.27]} rotation={[-0.12, 0, 0]}>
            <planeGeometry args={[0.62, 0.78]} />
            <meshStandardMaterial map={sheet} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* Lamp */}
        <group position={[1.15, 0, -0.25]}>
          <mesh material={darkSteel} position={[0, 0.025, 0]}>
            <cylinderGeometry args={[0.16, 0.18, 0.05, 20]} />
          </mesh>
          <mesh material={darkSteel} position={[0, 0.4, 0]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.018, 0.018, 0.75, 8]} />
          </mesh>
          <mesh material={darkSteel} position={[-0.09, 0.8, 0]}>
            <coneGeometry args={[0.17, 0.2, 20, 1, true]} />
          </mesh>
          <mesh position={[-0.09, 0.74, 0]}>
            <sphereGeometry args={[0.05, 12, 12]} />
            <meshStandardMaterial
              ref={bulb}
              color="#101010"
              emissive="#ffe0b0"
              emissiveIntensity={0}
              toneMapped={false}
            />
          </mesh>
        </group>

        <pointLight ref={light} position={[0.4, 1.7, 0.3]} intensity={0} distance={11} color="#ffd9a0" />
      </group>
    </group>
  )
}

const lowerCols = Array.from(
  { length: Math.floor((LOWER_L - 4) / 6.5) },
  (_, i) => HALL_END - 3 - i * 6.5
)

function LowerHall() {
  useFrame(() => {
    stripMat.emissiveIntensity = 6 * lightState.v
    accentMat.emissiveIntensity = 3 * lightState.v
  })

  const cz = HALL_END - LOWER_L / 2
  const fl = ZSTOP + HALF - LOWER_END
  const fz = (ZSTOP + HALF + LOWER_END) / 2

  return (
    <group>
      {/* Floor (also the floor at the bottom of the shaft) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, YB, fz]}>
        <planeGeometry args={[W, fl]} />
        <Concrete repeat={[W / 2.5, fl / 2.5]} color="#6f6f6f" roughness={0.9} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, YB + 7, cz]}>
        <planeGeometry args={[W, LOWER_L]} />
        <Concrete repeat={[W / 2.5, LOWER_L / 2.5]} color="#5d5d5d" />
      </mesh>

      {/* Side walls and the far wall */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-W / 2, YB + 3.5, cz]}>
        <planeGeometry args={[LOWER_L, 7]} />
        <Concrete repeat={[LOWER_L / 3, 7 / 3]} color="#7a7a7a" />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[W / 2, YB + 3.5, cz]}>
        <planeGeometry args={[LOWER_L, 7]} />
        <Concrete repeat={[LOWER_L / 3, 7 / 3]} color="#7a7a7a" />
      </mesh>
      <mesh position={[0, YB + 3.5, LOWER_END]}>
        <planeGeometry args={[W, 7]} />
        <Concrete repeat={[W / 3, 7 / 3]} color="#555555" />
      </mesh>

      {/* Columns and light strips, like the hall above */}
      {lowerCols.map((z) =>
        [-1, 1].map((s) => (
          <mesh key={`${z}-${s}`} position={[s * (W / 2 - 0.45), YB + 3.5, z]}>
            <boxGeometry args={[0.9, 7, 0.9]} />
            <Concrete repeat={[0.4, 2.5]} color="#8d8d8d" />
          </mesh>
        ))
      )}
      {lowerCols.map((z) => (
        <mesh key={z} material={stripMat} position={[0, YB + 7 - 0.06, z - 3.25]}>
          <boxGeometry args={[0.28, 0.06, 3.2]} />
        </mesh>
      ))}
      <mesh material={accentMat} position={[-W / 2 + 0.04, YB + 0.35, cz]}>
        <boxGeometry args={[0.04, 0.04, LOWER_L]} />
      </mesh>
      <mesh material={accentMat} position={[W / 2 - 0.04, YB + 0.35, cz]}>
        <boxGeometry args={[0.04, 0.04, LOWER_L]} />
      </mesh>

      <Desk />
    </group>
  )
}

export default function Shaft() {
  return (
    <>
      <FallFx />
      <DeadEnd />
      <Trapdoor />
      <FloorIndicator />
      <ShaftWalls />
      {timeline.map((e, j) => (
        <Landing key={`${e.year}-${e.kicker}-${j}`} e={e} j={j} />
      ))}
      <LowerHall />
    </>
  )
}