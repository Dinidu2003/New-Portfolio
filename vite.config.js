import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import site from './vite-plugins/site.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), site()],
  build: {
    // Split the big libraries into their own files so the browser can download them in parallel
    // and cache them separately from the site code.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 40, includeDependenciesRecursively: false },
            { name: 'vendor-postprocessing', test: /node_modules[\\/]postprocessing[\\/]/, priority: 30, includeDependenciesRecursively: false },
            { name: 'vendor-r3f', test: /node_modules[\\/]@react-three[\\/]/, priority: 20, includeDependenciesRecursively: false },
            { name: 'vendor-three', test: /node_modules[\\/]three[\\/]/, priority: 10, includeDependenciesRecursively: false },
            // helper libraries of the 3D stack (zustand, three-stdlib, ...): in their own chunk so the 3D chunks never import each other in a circle
            { name: 'vendor-3d-libs', test: /node_modules[\\/](?!(gsap|lenis|@fontsource-variable)[\\/])/, priority: 5, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
})
