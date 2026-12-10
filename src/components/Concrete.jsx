import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'

const FILES = [
  '/textures/concrete_diff.jpg',
  '/textures/concrete_nor.jpg',
  '/textures/concrete_rough.jpg',
]

export default function Concrete({ repeat = [1, 1], color = '#8a8a8a', ...props }) {
  const [diff, nor, rough] = useTexture(FILES)

  const maps = useMemo(
    () =>
      [diff, nor, rough].map((t) => {
        const c = t.clone()
        c.wrapS = c.wrapT = THREE.RepeatWrapping
        c.repeat.set(repeat[0], repeat[1])
        c.anisotropy = 8
        c.needsUpdate = true
        return c
      }),
    [diff, nor, rough, repeat[0], repeat[1]]
  )

  // The clones share the loaded image (one GPU texture); this only drops each clone's own bookkeeping
  useEffect(() => () => maps.forEach((t) => t.dispose()), [maps])

  return (
    <meshStandardMaterial
      map={maps[0]}
      normalMap={maps[1]}
      roughnessMap={maps[2]}
      color={color}
      roughness={1}
      {...props}
    />
  )
}