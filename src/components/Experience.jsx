import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import * as THREE from 'three'
import Hall from './Hall'
import { scroll } from '../lib/scroll'
import { dpr, msaa, low, bloomLevels, adapt, stepDown, useAdapt } from '../lib/quality'
import { vp, applyFov, portrait } from '../lib/viewport'
import { motion } from '../lib/motion'
import { projects } from '../data/projects'
import { FIRST_Z, SPACING } from '../lib/path'
import { lightState, view, fx, fall, lit, blackout } from '../lib/light'
import {
  pathAt,
  holdAt,
  smooth,
  ROLL_ANGLE,
  HALL_MID_Y,
  EYE_Y,
  rollAt,
  PAUSE_IDX,
  DD_B,
} from '../lib/path'

const BG = '#0b0b0d'

// Dev-only stats (add ?stats to the URL). Removed from production builds.
const DevStats =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('stats')
    ? lazy(() => import('./DevStats'))
    : null

// Scroll moves the camera. Around the skills doors it rolls 90 degrees;
// at the dead end it tips forward and falls.
const xOf = (i) => (i % 2 === 0 ? -2.7 : 2.7) // where project i's card stands (see Projects.jsx)

// Reduced motion: how black the screen is around a 90 degree turn. It depends only on where the
// camera is (r = how far through the turn, 0 to 1): full black for the middle of the turn, clear at both ends.
const dark = (r) => 1 - smooth(0.3, 0.5, Math.abs(r - 0.5))

function CameraRig() {
  const first = useRef(true)
  const dd = useRef(0) // distance past the dead end, smoothed like the camera
  const was = useRef({ rolled: false, tipped: false })
  // never leave the screen dark if the scene goes away
  useEffect(() => () => void (blackout.v = 0), [])
  useFrame((state, dt) => {
    const cam = state.camera
    const p = state.pointer
    const k = (v) => Math.min(1, dt * v)

    // Wider vertical fov on narrow screens (unchanged for aspect 1.2 and up)
    const aspect = state.size.width / state.size.height
    applyFov(cam, aspect, k(6), first.current)
    first.current = false
    const port = portrait(aspect)

    const path = pathAt(scroll.progress)
    const push = (1 - lightState.intro) * 3 // slow push-in at the start
    cam.position.z += (path.z + push - cam.position.z) * k(4)

    fall.depth += (path.depth - fall.depth) * k(4)
    dd.current += (path.dd - dd.current) * k(4)

    // The two 90 degree turns. Normally they are smooth. With reduced motion they are cut instead:
    // the screen goes black, the turn happens in one step at the middle of the same zone, and it clears.
    // Everything here comes from where the camera is, never from a timer.
    const rr = rollAt(cam.position.z)
    const dn = smooth(0, 5, dd.current)
    const upr = smooth(DD_B - 9, DD_B, dd.current)
    const rolled = rr >= 0.5
    const tipped = dn >= 0.5 && upr < 0.5
    const cut = motion.reduced
    blackout.v = cut ? Math.max(dark(rr), dark(dn), dark(upr)) : 0
    if (cut) fall.pitch = tipped ? -Math.PI / 2 : 0
    else fall.pitch += (path.pitch - fall.pitch) * k(5)
    view.f += (view.t - view.f) * k(2.5) // slide beside the case study panel

    const roll = cut ? (rolled ? 1 : 0) : rr
    const R = roll * ROLL_ANGLE
    const s = Math.sin(R)
    const c = Math.cos(R)
    const sp = Math.sin(fall.pitch)
    const cp = Math.cos(fall.pitch)

    // Mouse drift, turned to match the camera's roll (none on touch screens)
    const drift = vp.coarse || motion.reduced ? 0 : 1
    const dx = p.x * 0.35 * drift
    const dy = p.y * 0.12 * Math.abs(cp) * drift

    // Portrait: lean toward the side of the card being approached, so it sits near the middle.
    // One card at a time: its weight rises as the card before it is passed and falls as it is passed
    // itself, so the lean slides across from one card to the next (cards stand 7 apart).
    let lean = 0
    let wMax = 0
    if (port > 0) {
      for (let i = 0; i < projects.length; i++) {
        const d = cam.position.z - (FIRST_Z - i * SPACING)
        const w = (i === 0 ? smooth(13, 6.5, d) : smooth(SPACING + 2, SPACING - 1, d)) * (1 - smooth(2, -1, d))
        if (w > 0) lean += w * xOf(i)
        wMax += w
      }
      lean *= 1.15 * port * (1 - view.f) // a card is turned toward the hall, so aim a little past its centre
    }
    // ...and look a little downward while a card is up, so it sits above the project list
    const dive = 0.26 * port * Math.min(1, wMax) * (1 - view.f)
    vp.camZ = cam.position.z
    vp.camY = cam.position.y
    const baseY = EYE_Y + (HALL_MID_Y - EYE_Y) * roll - fall.depth

    // The camera trembles during the pause at the dead end
    const hk = holdAt(PAUSE_IDX, scroll.progress)
    const shake = motion.reduced ? 0 : 0.05 * smooth(0.25, 1, hk) * (1 - smooth(1, 7, path.dd))
    const jx = (Math.random() - 0.5) * shake
    const jy = (Math.random() - 0.5) * shake

    if (cut && (rolled !== was.current.rolled || tipped !== was.current.tipped)) cam.position.y = baseY // no slide after the cut
    was.current.rolled = rolled
    was.current.tipped = tipped

    cam.position.x += (c * dx + s * dy + view.x * view.f + lean + jx - cam.position.x) * k(3)
    cam.position.y += (baseY - s * dx + c * dy + jy - cam.position.y) * k(4)

    cam.up.set(s * cp, c * cp, sp)
    // looks straight down the hall when leaning, so the card is centred rather than off to one side
    const face = 0.3 + 0.7 * view.f
    const look = face + (1 - face) * Math.min(1, Math.abs(lean) / 2.2)
    cam.lookAt(
      cam.position.x * look,
      cam.position.y + 0.2 * (1 - roll) * cp + 10 * sp - 10 * Math.tan(dive),
      cam.position.z - 10 * cp
    )
  })
  return null
}

// Lights travel with the camera (down the shaft too) and obey the flicker
function RigLights() {
  const g = useRef()
  const a = useRef()
  const b = useRef()
  const amb = useRef()
  const deep = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const v = lightState.v
    const near = lit(0.28, t) // the first strips light the near end of the hall...
    const far = lit(0.55, t) // ...then the far end...
    const all = lit(0.8, t) // ...then the ambient glow
    g.current.position.z = state.camera.position.z
    g.current.position.y = -fall.depth
    a.current.intensity = 70 * near * fx.dim
    b.current.intensity = 55 * far * fx.dim
    deep.current.intensity = 34 * v * smooth(1, 4, fall.depth)
    amb.current.intensity = 0.02 + 0.08 * all
    state.scene.environmentIntensity = 0.35 * all
  })

  return (
    <>
      <ambientLight ref={amb} intensity={0.02} />
      <group ref={g}>
        <pointLight ref={a} position={[0, 5.6, -4]} intensity={0} distance={18} color="#ffe2c0" />
        <pointLight ref={b} position={[0, 5.6, -15]} intensity={0} distance={20} color="#ffe2c0" />
        <pointLight ref={deep} position={[0, 0.8, 0]} intensity={0} distance={16} color="#ffd9aa" />
      </group>
    </>
  )
}

// Low tier only: if frames stay slow for 3 seconds, step down one level (never back up)
function Guard() {
  const setDpr = useThree((st) => st.setDpr)
  const lv = useAdapt()
  const acc = useRef({ t: 0, n: 0, wait: 2 })
  if (import.meta.env.DEV) window.__adapt = adapt

  useEffect(() => {
    if (lv >= 1) setDpr(1)
  }, [lv, setDpr])

  useFrame((_, dt) => {
    if (adapt.level >= 3) return
    const a = acc.current
    if (dt > 0.25) {
      // a tab switch or a long pause: not a slow frame
      a.t = 0
      a.n = 0
      return
    }
    if (a.wait > 0) {
      a.wait -= dt // let shaders compile and the intro settle first
      return
    }
    a.t += dt
    a.n += 1
    if (a.t >= 3) {
      if (a.t / a.n > 0.033) {
        stepDown()
        a.wait = 1.5
      }
      a.t = 0
      a.n = 0
    }
  })
  return null
}

// Shown if the graphics context can't be recovered
function Fallback() {
  return (
    <div className="gl-lost" role="alert">
      <p>The 3D view stopped working.</p>
      <button className="btn solid" onClick={() => window.location.reload()}>
        Reload
      </button>
      <a className="btn" href="?plain=1">
        Plain version
      </a>
    </div>
  )
}

// A crash while drawing the scene is passed up to the page-level guard (main.jsx), which shows the plain page
class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) throw this.state.error
    return this.props.children
  }
}

export default function Experience({ onSelect }) {
  const lv = useAdapt()
  const [epoch, setEpoch] = useState(0) // a new number builds the canvas again
  const [lost, setLost] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const timer = useRef(0)
  const gen = useRef(0) // which canvas is current (a replaced canvas also reports a loss as it is torn down)

  // Stop rendering while the tab is hidden
  useEffect(() => {
    const f = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  const onCreated = ({ gl }) => {
    const el = gl.domElement
    const mine = gen.current
    el.addEventListener('webglcontextlost', (e) => {
      e.preventDefault() // lets the browser try to give the context back
      if (mine !== gen.current) return
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setLost(true), 4000) // not back in time: offer a reload
    })
    el.addEventListener('webglcontextrestored', () => {
      if (mine !== gen.current) return
      gen.current += 1
      clearTimeout(timer.current)
      setLost(false)
      setEpoch((n) => n + 1) // rebuild everything on the fresh context
    })
  }

  if (lost) return <Fallback />

  return (
    <Boundary>
      <Canvas
        key={epoch}
        dpr={dpr}
        frameloop={hidden ? 'never' : 'always'}
        camera={{ position: [0, 1.7, 9], fov: 55, near: 0.1, far: 100 }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
        onCreated={onCreated}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 8, 40]} />

        {/* Soft reflections from invisible light panels */}
        <Environment resolution={256} environmentIntensity={0.35}>
          <Lightformer form="rect" intensity={2} position={[0, 6, -6]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={1} position={[-6, 2, -8]} scale={[1, 4, 1]} rotation-y={Math.PI / 2} />
        </Environment>

        <Suspense fallback={null}>
          <Hall onSelect={onSelect} />
        </Suspense>

        <RigLights />
        {DevStats && (
          <Suspense fallback={null}>
            <DevStats />
          </Suspense>
        )}
        <CameraRig />
        {low && <Guard />}

        <EffectComposer multisampling={msaa}>
          {lv < 2 && <Bloom intensity={0.7} luminanceThreshold={0.9} mipmapBlur levels={bloomLevels} />}
          <Vignette offset={0.25} darkness={0.75} />
          <ToneMapping />
        </EffectComposer>
      </Canvas>
    </Boundary>
  )
}
