// Which version of the site to show: the 3D experience or the plain page.

// Can this browser make a WebGL context? Checked once, before any canvas is mounted.
let gl
export function webglAvailable() {
  if (gl !== undefined) return gl
  try {
    const c = document.createElement('canvas')
    const ctx = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')
    gl = !!ctx
    ctx?.getExtension?.('WEBGL_lose_context')?.loseContext() // give the test context back
  } catch {
    gl = false
  }
  return gl
}

// ?plain=1 or #plain asks for the plain page
export const asksForPlain = () => new URLSearchParams(window.location.search).get('plain') === '1' || window.location.hash === '#plain'

// Back to the 3D experience: drop ?plain=1 / #plain and load the page again
export function leavePlain() {
  const u = new URL(window.location.href)
  u.searchParams.delete('plain')
  u.hash = ''
  window.history.replaceState(null, '', u)
  window.location.reload()
}
