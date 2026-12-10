import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Concrete from './Concrete'
import Projects from './Projects'
import Gates from './Gates'
import Shaft from './Shaft'
import { lightState, lit } from '../lib/light'
import { S, HALL_L, HALL_CZ, HALL_END, ZSTOP, SHAFT_D } from '../lib/path'

const W = 10 // width
const H = 7 // height
const L = HALL_L // length
const CZ = HALL_CZ // centre z
const FLOOR_END = ZSTOP + SHAFT_D / 2 // the floor stops here; the trapdoor takes over
const FL = 10 - FLOOR_END

const allZ = Array.from({ length: Math.floor((3 - HALL_END) / 6.5) }, (_, i) => 3 - i * 6.5)
const columnZ = allZ.filter((z) => z >= FLOOR_END + 0.5) // no columns over the trapdoor
const stripZ = allZ.map((z) => z - 3.25).filter((z) => z > HALL_END + 1.8)

// A ceiling light strip that follows the flicker
function Strip({ z, at }) {
  const m = useRef()
  useFrame((state) => {
    m.current.emissiveIntensity = 6 * lit(at, state.clock.elapsedTime)
  })
  return (
    <mesh position={[0, H - 0.06, z]}>
      <boxGeometry args={[0.28, 0.06, 3.2]} />
      <meshStandardMaterial
        ref={m}
        color="#ffffff"
        emissive="#ffe6c8"
        emissiveIntensity={0}
        toneMapped={false}
      />
    </mesh>
  )
}

// The one accent: a thin red line along both walls
const accentMat = new THREE.MeshStandardMaterial({
  color: '#000000',
  emissive: '#ff2a1f',
  emissiveIntensity: 0,
  toneMapped: false,
})

function AccentLine() {
  useFrame((state) => {
    accentMat.emissiveIntensity = 3 * lit(0.92, state.clock.elapsedTime)
  })
  return [-1, 1].map((s) => (
    <mesh key={s} material={accentMat} position={[s * (W / 2 - 0.04), 0.35, CZ]}>
      <boxGeometry args={[0.04, 0.04, L]} />
    </mesh>
  ))
}

export default function Hall({ onSelect }) {
  return (
    <group>
      {/* Floor (stops where the trapdoor begins) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (10 + FLOOR_END) / 2]}>
        <planeGeometry args={[W, FL]} />
        <Concrete repeat={[W / 2.5, FL / 2.5]} color="#6f6f6f" roughness={0.9} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, CZ]}>
        <planeGeometry args={[W, L]} />
        <Concrete repeat={[W / 2.5, L / 2.5]} color="#5d5d5d" />
      </mesh>

      {/* Side walls */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-W / 2, H / 2, CZ]}>
        <planeGeometry args={[L, H]} />
        <Concrete repeat={[L / 3, H / 3]} color="#7a7a7a" />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[W / 2, H / 2, CZ]}>
        <planeGeometry args={[L, H]} />
        <Concrete repeat={[L / 3, H / 3]} color="#7a7a7a" />
      </mesh>

      {/* The dead-end wall */}
      <mesh position={[0, H / 2, HALL_END]}>
        <planeGeometry args={[W, H]} />
        <Concrete repeat={[W / 3, H / 3]} color="#555555" />
      </mesh>

      {/* Columns */}
      {columnZ.map((z) =>
        [-1, 1].map((side) => (
          <mesh key={`${z}-${side}`} position={[side * (W / 2 - 0.45), H / 2, z]}>
            <boxGeometry args={[0.9, H, 0.9]} />
            <Concrete repeat={[0.4, 2.5]} color="#8d8d8d" />
          </mesh>
        ))
      )}

      {stripZ.map((z, i) => (
        <Strip key={z} z={z} at={i < 7 ? 0.28 + i * 0.095 : 0.92} />
      ))}
      <AccentLine />

      <Projects onSelect={onSelect} />
      <group position={[0, 0, S]}>
        <Gates />
      </group>

      {/* The dead end, the shaft and the lower hall */}
      <Shaft />
    </group>
  )
}