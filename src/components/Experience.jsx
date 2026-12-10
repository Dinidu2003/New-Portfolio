import { Suspense, lazy, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import * as THREE from 'three'
import Hall from './Hall'
import { scroll } from '../lib/scroll'
import { dpr, msaa } from '../lib/quality'
import { lightState, view, fx, fall, lit } from '../lib/light'
import {
  pathAt,
  holdAt,
  smooth,
  ROLL_ANGLE,
  HALL_MID_Y,
  EYE_Y,
  rollAt,
  PAUSE_IDX,
} from '../lib/path'

const BG = '#0b0b0d'

// Dev-only stats (add ?stats to the URL). Removed from production builds.
const DevStats =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('stats')
    ? lazy(() => import('./DevStats'))
    : null

// Scroll moves the camera. Around the skills doors it rolls 90 degrees;
// at the dead end it tips forward and falls.
function CameraRig() {
  useFrame((state, dt) => {
    const cam = state.camera
    const p = state.pointer
    const k = (v) => Math.min(1, dt * v)

    const path = pathAt(scroll.progress)
    const push = (1 - lightState.intro) * 3 // slow push-in at the start
    cam.position.z += (path.z + push - cam.position.z) * k(4)

    fall.depth += (path.depth - fall.depth) * k(4)
    fall.pitch += (path.pitch - fall.pitch) * k(5)
    view.f += (view.t - view.f) * k(2.5) // slide beside the case study panel

    const roll = rollAt(cam.position.z)
    const R = roll * ROLL_ANGLE
    const s = Math.sin(R)
    const c = Math.cos(R)
    const sp = Math.sin(fall.pitch)
    const cp = Math.cos(fall.pitch)

    // Mouse drift, turned to match the camera's roll
    const dx = p.x * 0.35
    const dy = p.y * 0.12 * Math.abs(cp)
    const baseY = EYE_Y + (HALL_MID_Y - EYE_Y) * roll - fall.depth

    // The camera trembles during the pause at the dead end
    const hk = holdAt(PAUSE_IDX, scroll.progress)
    const shake = 0.05 * smooth(0.25, 1, hk) * (1 - smooth(1, 7, path.dd))
    const jx = (Math.random() - 0.5) * shake
    const jy = (Math.random() - 0.5) * shake

    cam.position.x += (c * dx + s * dy + view.x * view.f + jx - cam.position.x) * k(3)
    cam.position.y += (baseY - s * dx + c * dy + jy - cam.position.y) * k(4)

    cam.up.set(s * cp, c * cp, sp)
    cam.lookAt(
      cam.position.x * (0.3 + 0.7 * view.f),
      cam.position.y + 0.2 * (1 - roll) * cp + 10 * sp,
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

export default function Experience({ onSelect }) {
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0, 1.7, 9], fov: 55, near: 0.1, far: 100 }}
      gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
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

      <EffectComposer multisampling={msaa}>
        <Bloom intensity={0.7} luminanceThreshold={0.9} mipmapBlur />
        <Vignette offset={0.25} darkness={0.75} />
        <ToneMapping />
      </EffectComposer>
    </Canvas>
  )
}