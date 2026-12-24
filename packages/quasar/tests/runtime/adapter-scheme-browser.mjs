// Quasar plus the core Tailwind adapter: `dark:` follows the controller, and the <html> markers change no Quasar paint.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'
import { inlineBundleBrowser, root } from './inline-bundle-browser.mjs'

const core = new URL('../core/', root)
const sandbox = createRequire(new URL('../../apps/sandbox-daisyui/package.json', root))
const { compile } = sandbox('tailwindcss')
const read = (path) => {
  const url = new URL(path, core)
  assert.ok(existsSync(url), `missing ${url.pathname}; run pnpm build first`)
  return readFileSync(url, 'utf8')
}

const adapter = await compile(`${read('tailwind/theme.css')}\n${read('tailwind/dark.css')}\n@tailwind utilities;`)
const tailwind = adapter.build(['bg-ods-surface-1', 'dark:underline', 'ods-zen:italic', 'ods-light:uppercase'])
const { chromium, assets } = inlineBundleBrowser('adapter scheme')
const sheets = {
  quasar: [assets.quasarCss, assets.qds],
  tailwind: [assets.quasarCss, assets.qds, tailwind],
  core: [assets.quasarCss, read('dist/css/tokens.css'), assets.qds, tailwind],
}
const vue = 'export const { computed, getCurrentInstance, inject, reactive, readonly } = Vue'
const importmap = JSON.stringify({ imports: { vue: '/vue.js', '@osmova/design-system': '/core/index.js' } })

async function mount(browser, css) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('http://ods.test/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><script type="importmap">${importmap}</script></head><body><div id="app"></div></body></html>` })
    if (path === '/vue.js') return route.fulfill({ contentType: 'text/javascript', body: vue })
    const file = path.startsWith('/core/') ? new URL(`dist/${path.slice(6)}`, core) : new URL(`dist/${path.slice(8)}`, root)
    return existsSync(file) ? route.fulfill({ contentType: 'text/javascript', body: readFileSync(file, 'utf8') }) : route.fulfill({ status: 404, body: '' })
  })
  await page.goto('http://ods.test/')
  for (const content of [...css, '*, ::before, ::after { transition: none !important; animation: none !important }']) await page.addStyleTag({ content })
  await page.addScriptTag({ content: assets.vue })
  await page.addScriptTag({ content: assets.quasar })
  await page.evaluate(async () => {
    const { configureDesignSystem } = await import('/quasar/runtime/theme.js')
    const { createApp, h } = Vue
    const { QBtn, QInput, QCard, QCardSection, QToggle, QCheckbox, QChip, QDialog, QSlider, QTabs, QTab } = Quasar
    const probe = (id) => h('p', { id, class: 'bg-ods-surface-1 dark:underline ods-zen:italic ods-light:uppercase' }, 'Probe')
    const app = createApp({ render: () => [
      h(QBtn, { label: 'Action' }), h(QBtn, { label: 'Primary', color: 'primary' }), h(QBtn, { label: 'Outline', outline: true }),
      h(QInput, { modelValue: 'Value', label: 'Label', outlined: true, hint: 'Help' }), h(QInput, { modelValue: '', label: 'Filled', filled: true, type: 'date' }),
      h(QCard, () => h(QCardSection, () => probe('page'))), h(QToggle, { modelValue: true }), h(QCheckbox, { modelValue: false, label: 'Check' }),
      h(QChip, { label: 'Chip' }), h(QSlider, { modelValue: 40 }), h(QTabs, { modelValue: 'a' }, () => [h(QTab, { name: 'a', label: 'A' }), h(QTab, { name: 'b', label: 'B' })]),
      h('input', { value: 'native' }), h('textarea'),
      h(QDialog, { modelValue: true, seamless: true, position: 'bottom' }, () => h(QCard, () => h(QCardSection, () => [probe('portal'), h(QBtn, { label: 'Close', flat: true })]))),
    ] })
    app.use(Quasar, {})
    window.theme = configureDesignSystem(app, { mode: 'light', persist: false })
    app.mount('#app')
  })
  await page.waitForFunction(() => document.getElementById('portal') && !document.querySelector('[class*="--animating"]'))
  assert.deepEqual(errors, [])
  return page
}

const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

const probes = (page) => page.evaluate(() => ['page', 'portal'].map((id) => {
  const style = getComputedStyle(document.getElementById(id))
  const swatch = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'background:var(--ods-surface-1)' }))
  const token = getComputedStyle(swatch).backgroundColor
  swatch.remove()
  return { dark: style.textDecorationLine === 'underline', zen: style.fontStyle === 'italic', light: style.textTransform === 'uppercase', surface: style.backgroundColor === token }
}))

// Every computed property of every element, custom properties aside.
const shot = (page) => page.evaluate(() => [document.body, ...document.body.querySelectorAll('*:not(script, style, #page, #portal)')].flatMap((el) =>
  [null, '::before', '::after'].filter((pseudo) => !pseudo || getComputedStyle(el, pseudo).content !== 'none').map((pseudo) => {
    const style = getComputedStyle(el, pseudo)
    return [`${el.tagName}.${el.className}${pseudo ?? ''}`, Object.fromEntries([...style].filter((name) => !name.startsWith('--')).map((name) => [name, style.getPropertyValue(name)]))]
  })))

const drift = (before, after) => {
  assert.equal(after.length, before.length)
  return after.flatMap(([label, style], i) => Object.keys(style).filter((name) => style[name] !== before[i][1][name])
    .map((name) => `${label} ${name}: ${before[i][1][name]} -> ${style[name]}`)).slice(0, 8)
}

// Removes what the controller writes for the adapters.
const stripMarkers = (page) => page.evaluate(() => {
  const names = [...document.documentElement.attributes].map(({ name }) => name).filter((name) => name.startsWith('data-ods-') || name === 'style')
  for (const name of names) document.documentElement.removeAttribute(name)
  delete document.body.dataset.odsScheme
  return names.length
})

const browser = await chromium.launch()
try {
  const reference = new Map()
  for (const [name, css] of Object.entries(sheets)) {
    const page = await mount(browser, css)
    for (const variant of VARIANT_SCOPES) for (const mode of ['light', 'dark']) {
      await page.evaluate((patch) => { window.theme.set(patch) }, { variant, mode })
      await settle(page)
      const at = `${name} ${variant} ${mode}`
      if (name !== 'quasar') {
        const expected = { dark: mode === 'dark', zen: variant === 'zen', light: mode === 'light', surface: true }
        assert.deepEqual(await probes(page), [expected, expected], at)
      }
      const painted = await shot(page)
      const key = `${variant} ${mode}`
      if (name === 'quasar') {
        reference.set(key, painted)
        assert.ok(painted.length > 100 && await stripMarkers(page) >= 3, at)
        await settle(page)
        assert.deepEqual(drift(await shot(page), painted), [], `${at}: with and without the markers`)
      } else {
        assert.deepEqual(drift(reference.get(key), painted), [], `${at}: against Quasar alone`)
      }
    }
    await page.evaluate(() => { window.theme.destroy() })
    assert.deepEqual(await page.evaluate(() => [...document.documentElement.attributes].map(({ name }) => name).filter((name) => name.startsWith('data-ods-') || name === 'style')), [], `${name} teardown`)
    await page.close()
  }
  console.log(`adapter scheme: ${Object.keys(sheets).length} stylesheets × ${VARIANT_SCOPES.length} variants × 2 modes paint like Quasar without the markers`)
} finally {
  await browser.close()
}
