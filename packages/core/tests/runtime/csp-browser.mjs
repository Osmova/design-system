import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'
import { Suspense, createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { themeBootstrap } from '@osmova/design-system'
import { createDesignSystem, useDesignSystem } from '@osmova/design-system/vue'

const root = new URL('../../', import.meta.url)
const require = createRequire(import.meta.url)

const toggle = (h, useDesignSystem) => ({
  setup() {
    const ds = useDesignSystem()
    return () => h('button', { id: 'toggle', class: ds.scheme.value, 'aria-pressed': String(ds.isDark.value) }, ds.scheme.value)
  },
})
const ssrApp = createSSRApp(toggle(h, useDesignSystem))
ssrApp.use(createDesignSystem({ darkClass: 'dark' }))
const ssrHtml = await renderToString(ssrApp)
const requestApp = createSSRApp(toggle(h, useDesignSystem))
requestApp.use(createDesignSystem({ darkClass: 'dark', mode: 'light', persist: false }))
requestApp.runWithContext(() => useDesignSystem()).set({ mode: 'dark' })
const requestHtml = await renderToString(requestApp)
// Theme markup inside an async setup under <Suspense>: it hydrates after app.mount() returns.
const suspended = (h, Suspense, useDesignSystem, inner) => {
  const Late = { async setup() { const ds = useDesignSystem(); await new Promise((r) => setTimeout(r, 50)); return () => h('span', { id: 'early', class: ds.scheme.value }, [h(inner)]) } }
  return { render: () => h(Suspense, null, { default: () => h(Late) }) }
}
const suspenseApp = createSSRApp(suspended(h, Suspense, useDesignSystem, toggle(h, useDesignSystem)))
suspenseApp.use(createDesignSystem({ darkClass: 'dark' }))
const suspenseHtml = await renderToString(suspenseApp)

const options = { variant: 'shadcn', shadcnBaseColor: 'zinc', darkClass: 'dark', storageKey: 'app.theme' }
const strict = "default-src 'none'; script-src 'self'"
const pages = {
  '/blank.html': ['', '<!doctype html><title>blank</title>'],
  '/watch.js': ['', "window.violations=[];document.addEventListener('securitypolicyviolation',function(e){window.violations.push(e.violatedDirective)})"],
  '/snapshot.js': ['', "window.boot={attrs:Object.fromEntries([].map.call(document.documentElement.attributes,function(a){return [a.name,a.value]})),cls:document.documentElement.className,scheme:getComputedStyle(document.documentElement).colorScheme}"],
  '/controller.js': ['', `import { createDesignController } from '/dist/index.js'
const observer = new MutationObserver(() => {})
observer.observe(document.documentElement, { attributes: true })
const c = createDesignController(${JSON.stringify(options)})
c.start()
window.result = { state: c.get(), mutations: observer.takeRecords().map((r) => r.attributeName) }`],
  '/csp.html': [strict, `<!doctype html><html data-ods-default-variant="shadcn" data-ods-default-shadcn-base-color="zinc" data-ods-dark-class="dark" data-ods-storage-key="app.theme"><head>
<script src="/watch.js"></script><script src="/dist/bootstrap.js"></script><script src="/snapshot.js"></script>
<script>window.inlineRan = true</script><script type="module" src="/controller.js"></script></head><body></body></html>`],
  '/nonce.html': ["default-src 'none'; script-src 'nonce-r4nd0m'", `<!doctype html><html><head>${themeBootstrap({ variant: 'ink', inkColor: 'navy', nonce: 'r4nd0m' })}
<script>window.inlineRan = true</script></head><body></body></html>`],
  '/author.html': ['', `<!doctype html><html class="" style="color-scheme: dark !important"><head></head><body>
<script type="module">
import { createDesignController } from '/dist/index.js'
const c = createDesignController({ mode: 'light', darkClass: 'dark' })
c.start()
window.during = { scheme: document.documentElement.style.getPropertyValue('color-scheme') }
c.destroy()
window.after = { cls: document.documentElement.getAttribute('class'), style: document.documentElement.getAttribute('style'), priority: document.documentElement.style.getPropertyPriority('color-scheme') }
</script></body></html>`],
  '/edits.html': ['', `<!doctype html><html lang="fr"><head></head><body>
<script type="module">
import { createDesignController } from '/dist/index.js'
const html = document.documentElement
const a = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
a.start(); a.set({ mode: 'dark' }); a.set({ mode: 'light' }); a.destroy()
const bare = [...html.attributes].map((x) => x.name)
const b = createDesignController({ mode: 'light', persist: false })
b.start(); html.style.setProperty('color-scheme', 'light', 'important'); b.destroy()
window.edits = { bare, style: html.getAttribute('style') }
</script></body></html>`],
  '/owners.html': ['', `<!doctype html><html><head></head><body>
<script type="module">
import { createDesignController } from '/dist/index.js'
const follower = createDesignController({ persist: false, darkClass: 'dark' })
const fixed = createDesignController({ mode: 'light', syncWithSystem: false, persist: false, darkClass: 'dark' })
follower.start(); fixed.start()
window.owners = { follower, fixed }
</script></body></html>`],
  '/hydrate.html': ['', `<!doctype html><html data-ods-dark-class="dark"><head><script src="/dist/bootstrap.js"></script>
<script type="importmap">{"imports":{"vue":"/vue.js"}}</script></head><body><div id="app">${ssrHtml}</div>
<script type="module">
import { createSSRApp, h, nextTick } from 'vue'
import { createDesignSystem, useDesignSystem } from '/dist/vue/index.js'
const observer = new MutationObserver(() => {})
observer.observe(document.documentElement, { attributes: true })
const app = createSSRApp((${toggle.toString()})(h, useDesignSystem))
app.use(createDesignSystem({ darkClass: 'dark' }))
app.mount('#app')
await nextTick()
const el = document.getElementById('toggle')
window.hydrated = { cls: el.className, pressed: el.getAttribute('aria-pressed'), text: el.textContent, root: document.documentElement.className, mutations: observer.takeRecords().map((r) => r.attributeName) }
</script></body></html>`],
  '/hydrate-request.html': ['', `<!doctype html><html data-ods-dark-class="dark"><head><script src="/dist/bootstrap.js"></script>
<script type="importmap">{"imports":{"vue":"/vue.js"}}</script></head><body><div id="app">${requestHtml}</div>
<script type="module">
import { createSSRApp, h, nextTick } from 'vue'
import { createDesignSystem, useDesignSystem } from '/dist/vue/index.js'
const observer = new MutationObserver(() => {})
observer.observe(document.getElementById('app'), { attributes: true, subtree: true })
const app = createSSRApp((${toggle.toString()})(h, useDesignSystem))
app.use(createDesignSystem({ darkClass: 'dark', mode: 'light', persist: false }))
app.runWithContext(() => useDesignSystem()).set({ mode: 'dark' })
const beforeMount = app.runWithContext(() => useDesignSystem()).scheme.value
app.mount('#app')
await nextTick()
const el = document.getElementById('toggle')
window.hydrated = { beforeMount, cls: el.className, pressed: el.getAttribute('aria-pressed'), drift: observer.takeRecords().map((r) => r.attributeName) }
</script></body></html>`],
  '/hydrate-suspense.html': ['', `<!doctype html><html data-ods-dark-class="dark"><head><script src="/dist/bootstrap.js"></script>
<script type="importmap">{"imports":{"vue":"/vue.js"}}</script></head><body><div id="app">${suspenseHtml}</div>
<script type="module">
import { Suspense, createSSRApp, h, nextTick } from 'vue'
import { createDesignSystem, useDesignSystem } from '/dist/vue/index.js'
const logged = []
const error = console.error
console.error = (...args) => { logged.push(args.join(' ')); error(...args) }
const app = createSSRApp((${suspended.toString()})(h, Suspense, useDesignSystem, (${toggle.toString()})(h, useDesignSystem)))
app.config.warnHandler = (msg) => logged.push(msg)
app.use(createDesignSystem({ darkClass: 'dark' }))
app.mount('#app')
await new Promise((r) => setTimeout(r, 300))
await nextTick()
const el = document.getElementById('toggle')
window.hydrated = { early: document.getElementById('early').className, cls: el.className, pressed: el.getAttribute('aria-pressed'), text: el.textContent, logged }
</script></body></html>`],
  '/vue.html': ['', `<!doctype html><html><head><script type="importmap">{"imports":{"vue":"/vue.js"}}</script></head><body><div id="app"></div>
<script type="module">
import { createApp, h, nextTick } from 'vue'
import { createDesignSystem, useDesignSystem } from '/dist/vue/index.js'
const app = createApp({ setup() { const ds = useDesignSystem(); window.ds = ds; return () => h('p', { id: 'out' }, ds.variant.value + '/' + ds.scheme.value) } })
app.use(createDesignSystem({ darkClass: 'dark' }))
app.mount('#app')
window.step = async (patch) => { window.ds.set(patch); await nextTick(); return document.getElementById('out').textContent }
window.unmount = () => app.unmount()
</script></body></html>`],
}

const types = { '.js': 'text/javascript', '.html': 'text/html' }
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  let body, csp = ''
  if (pages[path]) [csp, body] = pages[path]
  else if (path === '/vue.js') body = readFileSync(require.resolve('vue/dist/vue.esm-browser.prod.js'))
  else if (path.startsWith('/dist/')) {
    try { body = readFileSync(new URL(`.${path}`, root)) } catch { body = null }
  }
  if (body == null) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': types[path.slice(path.lastIndexOf('.'))] ?? 'text/plain', ...(csp ? { 'content-security-policy': csp } : {}) })
  res.end(body)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`

const browser = await chromium.launch()
let checks = 0
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))

  const seed = async (entries, scheme) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto(`${origin}/blank.html`)
    await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of Object.entries(e)) localStorage.setItem(k, JSON.stringify(v)) }, entries)
  }

  // External bootstrap under script-src 'self': saved dark on a light OS, legacy record ignored.
  await seed({ 'app.theme': { mode: 'dark' }, 'bastvi.quasar-design-system.theme': { variant: 'one' } }, 'light')
  await page.goto(`${origin}/csp.html`)
  await page.waitForFunction(() => window.result)
  let run = await page.evaluate(() => ({ boot: window.boot, result: window.result, inline: window.inlineRan, violations: window.violations }))
  assert.equal(run.inline, undefined, 'CSP must block the inline control script')
  assert.deepEqual(run.violations, ['script-src-elem'])
  assert.equal(run.boot.attrs['data-ods-variant'], 'shadcn')
  assert.equal(run.boot.attrs['data-ods-scheme'], 'dark')
  assert.equal(run.boot.attrs['data-ods-shadcn-base-color'], 'zinc')
  assert.equal(run.boot.cls, 'dark')
  assert.equal(run.boot.scheme, 'dark')
  assert.equal(run.boot.attrs.style, 'color-scheme: dark;')
  assert.deepEqual(JSON.parse(run.boot.attrs['data-ods-boot']).written, { attrs: { 'data-ods-variant': 'shadcn', 'data-ods-scheme': 'dark', 'data-ods-shadcn-base-color': 'zinc', 'data-ods-shadcn-accent': null, 'data-ods-ink': null, 'data-ods-zen-palette': null }, cls: true, scheme: 'dark', classAttr: true })
  assert.deepEqual(run.result.state, { mode: 'dark', scheme: 'dark', prefersDark: false, variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' })
  assert.deepEqual(run.result.mutations, [], 'controller start must not write what the bootstrap already painted')
  checks += 11

  // Explicit light on a dark OS.
  await seed({ 'app.theme': { mode: 'light' } }, 'dark')
  await page.goto(`${origin}/csp.html`)
  await page.waitForFunction(() => window.result)
  run = await page.evaluate(() => ({ boot: window.boot, result: window.result }))
  assert.equal(run.boot.attrs['data-ods-scheme'], 'light')
  assert.equal(run.boot.cls, '')
  assert.equal(run.boot.scheme, 'light')
  assert.equal(run.result.state.scheme, 'light')
  assert.equal(run.result.state.prefersDark, true)
  assert.deepEqual(run.result.mutations, [])
  checks += 6

  // Inline bootstrap under a nonce CSP.
  await seed({}, 'dark')
  await page.goto(`${origin}/nonce.html`)
  run = await page.evaluate(() => ({ inline: window.inlineRan, attrs: Object.fromEntries([...document.documentElement.attributes].map((a) => [a.name, a.value])) }))
  assert.equal(run.inline, undefined)
  assert.equal(run.attrs['data-ods-variant'], 'ink')
  assert.equal(run.attrs['data-ods-ink'], 'navy')
  assert.equal(run.attrs['data-ods-scheme'], 'dark')
  checks += 4

  // Author inline styles: priority and explicit empty attributes survive start/destroy.
  await page.goto(`${origin}/author.html`)
  await page.waitForFunction(() => window.after)
  run = await page.evaluate(() => ({ during: window.during, after: window.after }))
  assert.equal(run.during.scheme, 'light')
  assert.deepEqual(run.after, { cls: '', style: 'color-scheme: dark !important;', priority: 'important' })
  checks += 2

  // light, dark, light restores no class/style attribute; a later !important survives destroy.
  await page.goto(`${origin}/edits.html`)
  await page.waitForFunction(() => window.edits)
  assert.deepEqual(await page.evaluate(() => window.edits), { bare: ['lang'], style: 'color-scheme: light !important;' })
  checks += 1

  // Two owners of <html>: an OS change repaints only through the newest one.
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(`${origin}/owners.html`)
  await page.waitForFunction(() => window.owners)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForFunction(() => window.owners.follower.get().scheme === 'dark')
  assert.deepEqual(await page.evaluate(() => [document.documentElement.dataset.odsScheme, document.documentElement.className]), ['light', ''])
  await page.evaluate(() => window.owners.fixed.destroy())
  assert.deepEqual(await page.evaluate(() => [document.documentElement.dataset.odsScheme, document.documentElement.className]), ['dark', 'dark'])
  checks += 2

  // SSR: server light, stored dark; markup switches after hydration, <html> is never repainted.
  await seed({ 'ods.theme': { mode: 'dark' } }, 'light')
  await page.goto(`${origin}/hydrate.html`)
  await page.waitForFunction(() => window.hydrated)
  assert.deepEqual(await page.evaluate(() => window.hydrated), { cls: 'dark', pressed: 'true', text: 'dark', root: 'dark', mutations: [] })
  checks += 1

  // Request-time server state (e.g. a cookie): an identically initialized client does not drift.
  assert.match(requestHtml, /class="dark" aria-pressed="true"/)
  await seed({ 'ods.theme': { mode: 'dark' } }, 'light')
  await page.goto(`${origin}/hydrate-request.html`)
  await page.waitForFunction(() => window.hydrated)
  assert.deepEqual(await page.evaluate(() => window.hydrated), { beforeMount: 'dark', cls: 'dark', pressed: 'true', drift: [] })
  checks += 2

  // Async <Suspense> subtree: hydrates with the server state, then switches; no mismatch.
  assert.match(suspenseHtml, /<span id="early" class="light"><button id="toggle" class="light" aria-pressed="false">/)
  await seed({ 'ods.theme': { mode: 'dark' } }, 'light')
  await page.goto(`${origin}/hydrate-suspense.html`)
  await page.waitForFunction(() => window.hydrated)
  assert.deepEqual(await page.evaluate(() => window.hydrated), { early: 'dark', cls: 'dark', pressed: 'true', text: 'dark', logged: [] })
  checks += 2

  // /vue plugin in a real app: reactive refs, then unmount removes every runtime marker.
  await seed({ 'ods.theme': { variant: 'zen' } }, 'light')
  await page.goto(`${origin}/vue.html`)
  await page.waitForFunction(() => window.step)
  assert.equal(await page.textContent('#out'), 'zen/light')
  assert.equal(await page.evaluate(() => window.step({ mode: 'dark', variant: 'glass' })), 'glass/dark')
  assert.equal(await page.evaluate(() => document.documentElement.className), 'dark')
  await page.evaluate(() => window.unmount())
  assert.deepEqual(await page.evaluate(() => [...document.documentElement.attributes].map((a) => `${a.name}=${a.value}`)), [])
  assert.equal(await page.evaluate(() => document.documentElement.className), '')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ods.theme')).variant), 'glass')
  checks += 6

  assert.deepEqual(errors, [])
  console.log(`csp-browser: ${checks} checks passed (external script-src 'self', nonce inline, teardown edits, owners, SSR hydration, /vue plugin)`)
} finally {
  await browser.close()
  server.close()
}
