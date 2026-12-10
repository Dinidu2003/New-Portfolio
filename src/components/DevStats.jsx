import { useEffect } from 'react'
import { Stats } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'

// Development only, shown when the URL contains ?stats (see Experience.jsx).
// Shows fps/ms/memory, and exposes window.__gpu() in the console with renderer.info numbers
// for the whole frame (the scene plus every post-processing pass).
export default function DevStats() {
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    gl.info.autoReset = false
    window.__gpu = () => ({
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs ? gl.info.programs.length : 0,
    })
    return () => {
      gl.info.autoReset = true
      delete window.__gpu
    }
  }, [gl])

  // Count from zero at the start of every frame
  useFrame(() => gl.info.reset(), -1000)

  return <Stats />
}
