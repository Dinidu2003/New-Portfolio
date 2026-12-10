import { Component, StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import { asksForPlain, webglAvailable } from './lib/plain'

// Both versions are loaded on demand, so a visitor only downloads the one they get:
// the 3D experience (three.js, textures, sounds) or the plain page.
const App = lazy(() => import('./App.jsx'))
const PlainPage = lazy(() => import('./components/PlainPage.jsx'))

// If the 3D side crashes for any reason, show the plain page instead of a blank screen
class Guard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <Suspense fallback={null}>
        <PlainPage canReturn={false} />
      </Suspense>
    ) : (
      this.props.children
    )
  }
}

const webgl = webglAvailable()
const plain = asksForPlain() || !webgl
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#plain') window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {plain ? (
      <Suspense fallback={null}>
        <PlainPage canReturn={webgl} />
      </Suspense>
    ) : (
      <Guard>
        <Suspense fallback={null}>
          <App />
        </Suspense>
      </Guard>
    )}
  </StrictMode>
)
