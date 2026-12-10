import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { themeBootstrap } from '@osmova/design-system'

const root = new URL('../../', import.meta.url)
const require = createRequire(import.meta.url)
const { chromium } = createRequire(new URL('../../apps/gallery/package.json', root))('@playwright/test')

// Linux-only guard for shared dev machines; other platforms skip it.
const meminfo = process.platform === 'linux' ? readFileSync('/proc/meminfo', 'utf8') : ''
const available = Number(/MemAvailable:\s+(\d+)/.exec(meminfo)?.[1] ?? Infinity) / 1024 / 1024
if (available < 3) {
  console.error(`csp-browser: stopped, MemAvailable ${available.toFixed(1)} GiB < 3 GiB`)
  process.exit(1)
}

const options = { variant: 'shadcn', shadcnBaseColor: 'zinc', darkClass: 'dark', storageKey: 'app.theme' }
const strict = "default-src 'none'; script-src 'self'"
const pages = {
  '/blank.html': ['', '<!doctype html><title>blank</title>'],
  '/watch.js': ['', "window.violations=[];document.addEventListener('securitypolicyviolation',function(e){window.violations.push(e.violatedDirective)})"],
  '/snapshot.js': ['', "window.boot={attrs:Object.fromEntries([].map.call(document.documentElement.attributes,function(a){return [a.name,a.value]})),cls:document.documentElement.className,scheme:getComputedStyle(document.documentElement).colorScheme}"],
  '/controller.js': ['', `import { createDesignController } from '/dist/index.js'
const before = document.documentElement.outerHTML
const c = createDesignController(${JSON.stringify(options)})
c.start()
window.result = { state: c.get(), unchanged: document.documentElement.outerHTML === before }`],
  '/csp.html': [strict, `<!doctype html><html data-ods-default-variant="shadcn" data-ods-default-shadcn-base-color="zinc" data-ods-dark-class="dark" data-ods-storage-key="app.theme"><head>
<script src="/watch.js"></script><script src="/dist/bootstrap.js"></script><script src="/snapshot.js"></script>
<script>window.inlineRan = true</script><script type="module" src="/controller.js"></script></head><body></body></html>`],
  '/nonce.html': ["default-src 'none'; script-src 'nonce-r4nd0m'", `<!doctype html><html><head>${themeBootstrap({ variant: 'ink', inkColor: 'navy', nonce: 'r4nd0m' })}
<script>window.inlineRan = true</script></head><body></body></html>`],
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
  assert.deepEqual(JSON.parse(run.boot.attrs['data-ods-boot']).state, { mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'none', inkColor: 'charcoal' })
  assert.deepEqual(run.result.state, { mode: 'dark', scheme: 'dark', prefersDark: false, variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'none', inkColor: 'charcoal' })
  assert.equal(run.result.unchanged, true, 'controller start must repaint nothing the bootstrap already painted')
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
  assert.equal(run.result.unchanged, true)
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
  console.log(`csp-browser: ${checks} checks passed (external script-src 'self', nonce inline, /vue plugin)`)
} finally {
  await browser.close()
  server.close()
}
