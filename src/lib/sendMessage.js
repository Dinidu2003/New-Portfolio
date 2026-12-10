import { formKey } from '../data/profile'

// Sends the contact form through Web3Forms. Resolves to true when it was accepted.
// Used by the contact scene and by the plain page, so the key lives only in src/data/profile.js.
export async function sendMessage({ name, email, message }) {
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: formKey,
        subject: `New message from ${name} (portfolio)`,
        from_name: 'Portfolio',
        name,
        email,
        message,
      }),
    })
    const data = await res.json()
    return !!data.success
  } catch {
    return false
  }
}
