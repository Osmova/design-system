// Strict script CSP on /csp: Nuxt's own scripts get a per-request nonce, the ODS bootstrap only its
// hash. `?wrong-hash` is the negative control: the bootstrap must then be blocked.
import { randomBytes } from 'node:crypto'

const WRONG = `'sha256-${'A'.repeat(43)}='`

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response, { event }) => {
    const url = new URL(event.path, 'http://localhost')
    if (url.pathname !== '/csp' || typeof response.body !== 'string') return
    const nonce = randomBytes(16).toString('base64')
    const hash = url.searchParams.has('wrong-hash') ? WRONG : useRuntimeConfig().odsBootstrapHash
    response.body = response.body.replace(/<(script|link rel="modulepreload")(?![^>]*data-hid="ods-bootstrap")/g, `<$1 nonce="${nonce}"`)
    response.headers = { ...response.headers, 'content-security-policy': `script-src 'nonce-${nonce}' ${hash} 'strict-dynamic'; object-src 'none'; base-uri 'none'` }
  })
})
