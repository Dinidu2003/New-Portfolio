import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useProgress, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import * as THREE from 'three'
import Concrete from './Concrete'
import { audio } from '../audio'
import { powerOn } from '../lib/light'
import { low, dpr, msaa } from '../lib/quality'
import { applyFov } from '../lib/viewport'
import { motion } from '../lib/motion'

const BG = '#0b0b0d' // the same background and fog as the hero
const W = 10 // the same hall as the hero
const H = 7
const L = 70
const CZ = -25
const MIN_MS = 4000 // the build always lasts at least this long

const colZ = Array.from({ length: 10 }, (_, i) => 3 - i * 6.5)
const stripZ = colZ.map((z) => z - 3.25)
const NS = stripZ.length
const at = (i) => 0.14 + i * 0.062 // when each strip switches on (0.14 to 0.70 of loading)

// One red material shared by both wall lines
const accentMat = new THREE.MeshStandardMaterial({
  color: '#000000',
  emissive: '#ff2a1f',
  emissiveIntensity: 0,
  toneMapped: false,
})

function Hallway({ ctrl }) {
  const strips = useRef([])
  const endMat = useRef()
  const rig = useRef()
  const near = useRef()
  const far = useRef()
  const amb = useRef()

  useFrame((state) => {
    const p = ctrl.current.p
    const t = state.clock.elapsedTime

    // Strips switch on one after another, each with a short flicker
    let n = 0
    let f = 0
    let all = 0
    for (let i = 0; i < NS; i++) {
      const v = powerOn(p, at(i), t)
      const m = strips.current[i]
      if (m) m.emissiveIntensity = 6 * v
      all += v
      if (i < 3) n += v
      else if (i < 8) f += v
    }
    n /= 3
    f /= 5
    all /= NS

    // The same lights as the hero, scaled by how many strips are on
    rig.current.position.z = state.camera.position.z
    near.current.intensity = 70 * n
    far.current.intensity = 55 * f
    amb.current.intensity = 0.02 + 0.08 * all
    state.scene.environmentIntensity = 0.35 * all

    accentMat.emissiveIntensity = 3 * powerOn(p, 0.88, t)

    // The glow at the far end of the hall
    endMat.current.color.setRGB(1, 0.92, 0.8).multiplyScalar(0.04 + 5 * powerOn(p, 0.84, t))

    // The camera drifts forward and ends exactly where the hero's camera starts
    const cam = state.camera
    const z = 9.9 - 0.9 * p
    applyFov(cam, state.size.width / state.size.height, 1, true) // same fov as the hero camera
    cam.position.set(motion.reduced ? 0 : Math.sin(t * 0.3) * 0.05, 1.7, z)
    cam.lookAt(cam.position.x * 0.3, 1.9, z - 10)
  })

  return (
    <group>
      <ambientLight ref={amb} intensity={0.02} />
      <group ref={rig}>
        <pointLight ref={near} position={[0, 5.6, -4]} intensity={0} distance={18} color="#ffe2c0" />
        <pointLight ref={far} position={[0, 5.6, -15]} intensity={0} distance={20} color="#ffe2c0" />
      </group>

      {/* Floor, ceiling, walls: the same materials as the hero */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, CZ]}>
        <planeGeometry args={[W, L]} />
        <Concrete repeat={[W / 2.5, L / 2.5]} color="#6f6f6f" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, CZ]}>
        <planeGeometry args={[W, L]} />
        <Concrete repeat={[W / 2.5, L / 2.5]} color="#5d5d5d" />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-W / 2, H / 2, CZ]}>
        <planeGeometry args={[L, H]} />
        <Concrete repeat={[L / 3, H / 3]} color="#7a7a7a" />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[W / 2, H / 2, CZ]}>
        <planeGeometry args={[L, H]} />
        <Concrete repeat={[L / 3, H / 3]} color="#7a7a7a" />
      </mesh>
      <mesh position={[0, H / 2, CZ - L / 2]}>
        <planeGeometry args={[W, H]} />
        <Concrete repeat={[W / 3, H / 3]} color="#555555" />
      </mesh>

      {colZ.map((z) =>
        [-1, 1].map((s) => (
          <mesh key={`${z}-${s}`} position={[s * (W / 2 - 0.45), H / 2, z]}>
            <boxGeometry args={[0.9, H, 0.9]} />
            <Concrete repeat={[0.4, 2.5]} color="#8d8d8d" />
          </mesh>
        ))
      )}

      {/* Ceiling strips */}
      {stripZ.map((z, i) => (
        <mesh key={z} position={[0, H - 0.06, z]}>
          <boxGeometry args={[0.28, 0.06, 3.2]} />
          <meshStandardMaterial
            ref={(el) => (strips.current[i] = el)}
            color="#ffffff"
            emissive="#ffe6c8"
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* The thin red lines along both walls */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={accentMat} position={[s * (W / 2 - 0.04), 0.35, CZ]}>
          <boxGeometry args={[0.04, 0.04, L]} />
        </mesh>
      ))}

      {/* The glow at the end of the hall (not dimmed by fog, so you can see it from here) */}
      <mesh position={[0, 3.5, -59.6]}>
        <planeGeometry args={[5, 7]} />
        <meshBasicMaterial ref={endMat} color="#000000" toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}

/* ---------- The loading screen ---------- */

export default function Enter({ onEnter }) {
  const { progress } = useProgress()
  const [fonts, setFonts] = useState(false)
  const [sounds, setSounds] = useState(false)
  const [late, setLate] = useState(false)
  const [done, setDone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)
  const ctrl = useRef({ p: 0 })
  const label = useRef()
  const st = useRef({ target: 0 })

  // Weak devices get a simpler version (no glow). Reduced motion is handled live in lib/motion.js.
  const lite = low
  const dialog = useRef()

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true }) // screen readers start at the dialog
    if (document.fonts) document.fonts.ready.then(() => setFonts(true))
    else setFonts(true)
    audio.preload().then(() => setSounds(true))
    const t = setTimeout(() => setLate(true), 9000) // never trap the visitor on a slow connection
    return () => clearTimeout(t)
  }, [])

  const ready = (progress >= 100 && fonts && sounds) || late
  st.current.target = ready ? 1 : Math.min(0.88, (progress / 100) * 0.88)

  useEffect(() => {
    const t0 = performance.now()
    let last = t0
    let shown = 0
    let fin = false
    let id
    const loop = () => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const cap = Math.min(1, (now - t0) / MIN_MS)
      shown += (Math.min(st.current.target, cap) - shown) * (1 - Math.exp(-dt * 5))
      ctrl.current.p = shown
      if (label.current) label.current.textContent = String(Math.round(shown * 100))
      if (!fin && shown >= 0.994) {
        fin = true
        ctrl.current.p = 1
        setDone(true)
      }
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])

  const go = () => {
    setLeaving(true)
    onEnter()
    setTimeout(() => setGone(true), 1700)
  }

  if (gone) return null

  return (
    <div
      ref={dialog}
      className={`hb ${leaving ? 'leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Loading portfolio"
      tabIndex={-1}
      inert={leaving || undefined} // gone from the accessibility tree and the Tab order as soon as Enter is pressed
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 1.7, 9.9], fov: 55, near: 0.1, far: 100 }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
        aria-hidden="true"
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 8, 40]} />

        <Environment resolution={256} environmentIntensity={0.35}>
          <Lightformer form="rect" intensity={2} position={[0, 6, -6]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={1} position={[-6, 2, -8]} scale={[1, 4, 1]} rotation-y={Math.PI / 2} />
        </Environment>

        <Suspense fallback={null}>
          <Hallway ctrl={ctrl} />
        </Suspense>

        {!lite && (
          <EffectComposer multisampling={msaa}>
            <Bloom intensity={0.7} luminanceThreshold={0.9} mipmapBlur />
            <Vignette offset={0.25} darkness={0.75} />
            <ToneMapping />
          </EffectComposer>
        )}
      </Canvas>

      <div className="hb-ui">
        {done ? (
          <button className="btn solid" autoFocus onClick={go}>
            Enter
          </button>
        ) : (
          <p className="hb-count" aria-hidden="true">
            <span ref={label}>0</span>%
          </p>
        )}
        <a className="hb-plain" href="?plain=1">Plain version</a>{/* PLAIN-LINK: delete this line to remove the link */}
      </div>

      {/* Announced once, when loading has finished (the percentage above is not read out) */}
      <p className="sr-only" role="status" aria-live="polite">
        {done ? 'Loaded, press Enter' : ''}
      </p>
      {!done && <p className="sr-only">Loading</p>}
    </div>
  )
}