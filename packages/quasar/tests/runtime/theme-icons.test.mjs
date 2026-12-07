import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { chromium } from '../../../../node_modules/.pnpm/playwright@1.61.0/node_modules/playwright/index.mjs'
const runtime = await import(process.env.QDS_RUNTIME_MODULE ?? '@osmova/quasar-design-system/runtime')
const { configureDesignSystem, createDesignSystemController } = runtime

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

afterEach(() => {
  for (const [name, descriptor] of [['window', originalWindow], ['document', originalDocument]]) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
})

function browserEnv(stored) {
  const classes = new Set()
  const body = {
    dataset: {},
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name) },
      remove(...names) { names.forEach((name) => classes.delete(name)) },
    },
  }
  const values = new Map(stored ? [['theme', JSON.stringify(stored)]] : [])
  globalThis.document = { body }
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  }
  return { body, values }
}

function makeIconSet(values) {
  return { ...values, set(next) { Object.assign(this, next) } }
}

function appWithMount(mount, iconSet) {
  return {
    config: { globalProperties: { $q: { iconSet } } },
    provide() {},
    mount,
  }
}

test('async boot leaves hydration glyph intact, then applies latest stored variant and forwards receiver, args and result', async () => {
  browserEnv({ variant: 'shadcn' })
  const live = makeIconSet({ glyph: 'installed', installedOnly: true })
  let finishMount
  const sentinel = { mounted: true }
  const receiver = { mountMarker: 'receiver' }
  const argumentsSeen = []
  function mount(...args) {
    argumentsSeen.push({ receiver: this, args })
    return new Promise((resolve) => { finishMount = () => resolve(sentinel) })
  }
  const app = appWithMount(mount, live)
  const original = app.mount
  const controller = configureDesignSystem(app, {
    variant: 'win', persist: true, storageKey: 'theme',
    iconSets: { win: { glyph: 'win' }, shadcn: { glyph: 'shadcn' } },
  })

  assert.notEqual(app.mount, original)
  assert.equal(live.glyph, 'installed', 'variant glyphs stay unchanged before hydration')
  controller.setVariant('shadcn')
  await new Promise((resolve) => setTimeout(resolve, 10)) // async boot completes before Vue begins hydration
  const pending = app.mount.call(receiver, '#root', true, 'extra-argument')
  assert.equal(app.mount, original, 'wrapper is one-shot and restored before calling host mount')
  assert.equal(argumentsSeen[0].args.length, 3)
  assert.equal(live.glyph, 'shadcn', 'variant applies synchronously after the hydration mount call returns')
  finishMount()
  assert.equal(await pending, sentinel)
  assert.equal(argumentsSeen.length, 1)
  assert.equal(argumentsSeen[0].receiver, receiver)
  assert.deepEqual(argumentsSeen[0].args, ['#root', true, 'extra-argument'])
  assert.equal(live.glyph, 'shadcn', 'latest variant applies after mount resolves')
  assert.equal(live.installedOnly, true, 'switching preserves installed groups absent from the map')
  controller.destroy()
  assert.equal(live.glyph, 'installed')
})

test('variant map stays inactive for SSR while the legacy iconSet remains the initial server glyph set', () => {
  delete globalThis.window
  delete globalThis.document
  const live = makeIconSet({ glyph: 'installed', hostGroup: { icon: 'host' } })
  const app = appWithMount(function (container) { return container }, live)
  const controller = configureDesignSystem(app, {
    target: null,
    iconSet: { glyph: 'fallback', fallbackGroup: true },
    iconSets: { shadcn: { glyph: 'shadcn' } },
    variant: 'shadcn',
  })
  assert.equal(live.glyph, 'fallback')
  assert.equal(live.fallbackGroup, true)
  assert.equal(live.hostGroup.icon, 'host')
  controller.setVariant('win')
  assert.equal(live.glyph, 'fallback', 'SSR and controller changes never activate variant icon maps')
  assert.equal(app.mount('#root'), '#root')
  assert.equal(live.glyph, 'fallback', 'even a mount call cannot activate the map without a DOM')
  controller.destroy()
})

test('resolution uses the normalized variant, then the app fallback, with default never acting as a catch-all', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const app = appWithMount(function () { return this }, live)
  const controller = configureDesignSystem({ ...app, _instance: {} }, {
    persist: false,
    variant: 'fluent',
    iconSet: { glyph: 'fallback', fallbackOnly: 'fallback' },
    iconSets: {
      default: { glyph: 'default' },
      win: { glyph: 'win' },
      shadcn: { glyph: 'shadcn', shadcnOnly: 'shadcn' },
    },
  })

  assert.equal(live.glyph, 'win', 'legacy fluent resolves to the win key')
  controller.setVariant('one')
  assert.equal(live.glyph, 'fallback', 'the Osmova default key is not a fallback for One')
  assert.equal(live.fallbackOnly, 'fallback')
  controller.setVariant('shadcn')
  assert.equal(live.glyph, 'shadcn')
  assert.equal('fallbackOnly' in live, false)
  controller.setVariant('ink')
  assert.equal(live.glyph, 'fallback')
  assert.equal(live.fallbackOnly, 'fallback')
  assert.equal('shadcnOnly' in live, false)
  controller.destroy()
  assert.equal(live.glyph, 'fallback', 'teardown restores the configured fallback')
  assert.equal(live.fallbackOnly, 'fallback')
})

test('a variant without a mapped or fallback set restores the installed snapshot', () => {
  browserEnv()
  const installedGroup = { icon: 'installed' }
  const live = makeIconSet({ glyph: 'installed', installedGroup })
  const app = appWithMount(function () { return this }, live)
  const controller = configureDesignSystem({ ...app, _instance: {} }, {
    persist: false,
    variant: 'one',
    iconSets: { default: { glyph: 'default' }, shadcn: { glyph: 'shadcn', shadcnOnly: true } },
  })

  assert.equal(live.glyph, 'installed')
  assert.equal(live.installedGroup, installedGroup)
  controller.setVariant('shadcn')
  assert.equal(live.glyph, 'shadcn')
  controller.setVariant('win')
  assert.equal(live.glyph, 'installed')
  assert.equal(live.installedGroup, installedGroup, 'custom installed groups survive the round trip')
  assert.equal('shadcnOnly' in live, false)
  controller.destroy()
})

test('only the latest client owner may restore the shared Quasar icon set', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const app = appWithMount(function () { return this }, live)
  const mounted = { ...app, _instance: {} }
  const first = configureDesignSystem(mounted, {
    persist: false, variant: 'shadcn', iconSets: { shadcn: { glyph: 'shadcn' } },
  })
  const second = configureDesignSystem(mounted, {
    persist: false, variant: 'win', iconSets: { win: { glyph: 'win' } },
  })
  assert.equal(live.glyph, 'win')
  first.destroy()
  assert.equal(live.glyph, 'win', 'the displaced owner cannot restore its stale snapshot')
  second.destroy()
  assert.equal(live.glyph, 'shadcn', 'the latest owner restores the set it actually inherited')
})

for (const [label, pendingGlyph] of [['the same glyph', 'shared'], ['different glyphs, regression guard', 'pending']]) {
  test(`a configured but unmounted controller owns the icon set when the older owner is disposed (${label})`, () => {
    browserEnv()
    const live = makeIconSet({ glyph: 'installed' })
    const first = configureDesignSystem({ ...appWithMount(function () { return this }, live), _instance: {} }, {
      persist: false, variant: 'shadcn', iconSets: { shadcn: { glyph: 'shared' } },
    })
    assert.equal(live.glyph, 'shared')
    const originalMount = function (container) { return container }
    const pending = appWithMount(originalMount, live)
    const second = configureDesignSystem(pending, {
      persist: false, variant: 'win', iconSet: { glyph: pendingGlyph }, iconSets: { win: { glyph: 'win' } },
    })
    assert.equal(live.glyph, pendingGlyph, 'the pending controller writes its fallback when configured')
    first.destroy()
    assert.equal(live.glyph, pendingGlyph, 'the older owner cannot restore over the pending controller')
    assert.equal(pending.mount('#root'), '#root')
    assert.equal(pending.mount, originalMount)
    assert.equal(live.glyph, 'win', 'the pending controller applies its variant once mounted')
    second.destroy()
    assert.equal(live.glyph, pendingGlyph, 'the latest owner restores its own fallback')
  })
}

test('dispose before mount of a newer controller hands icon ownership back to the older owner', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const first = configureDesignSystem({ ...appWithMount(function () { return this }, live), _instance: {} }, {
    persist: false, variant: 'shadcn', iconSets: { shadcn: { glyph: 'shadcn' } },
  })
  const originalMount = function (container) { return container }
  const pending = appWithMount(originalMount, live)
  const second = configureDesignSystem(pending, { persist: false, iconSets: { win: { glyph: 'win' } } })
  second.destroy()
  assert.equal(pending.mount, originalMount)
  assert.equal(live.glyph, 'shadcn', 'disposing the unmounted controller leaves the icon set untouched')
  first.destroy()
  assert.equal(live.glyph, 'installed', 'the older owner still restores after the pending one is disposed')
})

for (const order of ['LIFO', 'non-LIFO']) {
  for (const [label, fallback] of [['no fallback', undefined], ['same-glyph fallbacks', { glyph: 'shadcn' }]]) {
    test(`${order} disposal of two unmounted controllers hands ownership back past released owners (${label})`, () => {
      browserEnv()
      const live = makeIconSet({ glyph: 'installed' })
      const first = configureDesignSystem({ ...appWithMount(function () { return this }, live), _instance: {} }, {
        persist: false, variant: 'shadcn', iconSets: { shadcn: { glyph: 'shadcn' } },
      })
      const pending = () => configureDesignSystem(appWithMount(function (container) { return container }, live), {
        persist: false, iconSet: fallback, iconSets: { win: { glyph: 'win' } },
      })
      const second = pending()
      const third = pending()
      for (const controller of order === 'LIFO' ? [third, second] : [second, third]) controller.destroy()
      assert.equal(live.glyph, 'shadcn', 'disposing unmounted controllers leaves the mounted glyph in place')
      first.destroy()
      assert.equal(live.glyph, 'installed', 'the surviving older owner restores after both are disposed')
    })
  }
}

test('a controller created without configureDesignSystem does not take icon ownership', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const first = configureDesignSystem({ ...appWithMount(function () { return this }, live), _instance: {} }, {
    persist: false, variant: 'shadcn', iconSets: { shadcn: { glyph: 'shadcn' } },
  })
  createDesignSystemController({ persist: false, iconSets: { win: { glyph: 'win' } } }, { iconSet: live })
  first.destroy()
  assert.equal(live.glyph, 'installed', 'an unconfigured, never-destroyed controller cannot block the owner restore')
})

test('shadcn to win removes switcher-introduced keys, preserves caller changes and restores host state on dispose', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed', installedGroup: 'initial', keep: 'initial' })
  const app = appWithMount(function () { return this }, live)
  // Configure on an already-mounted app exercises immediate runtime switching.
  const configured = configureDesignSystem({ ...app, _instance: {}, mount: app.mount }, {
    persist: false, variant: 'shadcn',
    iconSets: { shadcn: { glyph: 'shadcn', shadcnOnly: 'shadcn' }, win: { glyph: 'win', winOnly: 'win' } },
  })
  assert.equal(live.glyph, 'shadcn')
  assert.equal(live.shadcnOnly, 'shadcn')
  configured.setVariant('win')
  assert.equal(live.glyph, 'win')
  assert.equal('shadcnOnly' in live, false)
  assert.equal(live.winOnly, 'win')

  live.keep = 'host-updated'
  live.hostAdded = 'host-owned'
  configured.destroy()
  assert.equal(live.glyph, 'installed')
  assert.equal(live.installedGroup, 'initial')
  assert.equal(live.keep, 'host-updated', 'later host mutation is not overwritten by teardown')
  assert.equal(live.hostAdded, 'host-owned', 'unowned host group is retained')
  assert.equal('winOnly' in live, false)
})

test('dispose before mount restores wrapper and leaves the installed icon set untouched', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const originalMount = function (container) { return container }
  const app = appWithMount(originalMount, live)
  const controller = configureDesignSystem(app, { iconSets: { shadcn: { glyph: 'shadcn' } } })
  assert.notEqual(app.mount, originalMount)
  controller.destroy()
  assert.equal(app.mount, originalMount)
  assert.equal(live.glyph, 'installed')
})

test('registered custom variant resolves its own icon set and releases mount wrapper after activation', () => {
  browserEnv()
  const live = makeIconSet({ glyph: 'installed' })
  const originalMount = function (container) { return { container, receiver: this } }
  const app = appWithMount(originalMount, live)
  const controller = configureDesignSystem(app, {
    persist: false,
    variant: 'custom',
    variants: { custom: { name: 'custom', label: 'Custom', cssClass: 'custom-variant' } },
    iconSets: { custom: { glyph: 'custom' } },
  })
  const receiver = { mount: true }
  assert.deepEqual(app.mount.call(receiver, '#root'), { container: '#root', receiver })
  assert.equal(live.glyph, 'custom')
  assert.equal(app.mount, originalMount)
  controller.destroy()
  assert.equal(live.glyph, 'installed')
})

test('real Vue SSR hydration keeps server glyph through delayed boot and switches only after mount', async (t) => {
  const available = Number((await (await import('node:fs/promises')).readFile('/proc/meminfo', 'utf8')).match(/^MemAvailable:\s+(\d+)/m)?.[1] ?? 0)
  assert.ok(available > 2 * 1024 * 1024, 'do not launch Chromium below 2 GiB MemAvailable')

  const serverIconSet = { glyph: 'installed' }
  const serverApp = createSSRApp({ render: () => h('span', { id: 'glyph' }, serverIconSet.glyph) })
  const ssrMarkup = await renderToString(serverApp)
  assert.match(ssrMarkup, />installed</)

  const vite = await createServer({
    configFile: false,
    root: process.cwd(),
    optimizeDeps: { include: ['vue'] },
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    appType: 'custom',
  })
  let browser
  try {
    await vite.listen()
    const url = vite.resolvedUrls.local[0]
    browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()
    const warnings = []
    page.on('console', (message) => { if (message.type() === 'warning' || message.type() === 'error') warnings.push(message.text()) })
    await page.route('**/*', async (route) => {
      const requestUrl = new URL(route.request().url())
      if (requestUrl.pathname === '/') {
        await route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' })
        return
      }
      const response = await fetch(new URL(`${requestUrl.pathname.slice(1)}${requestUrl.search}`, url))
      await route.fulfill({
        status: response.status,
        headers: { 'content-type': response.headers.get('content-type') ?? 'text/plain' },
        // Playwright serializes only string or Buffer bodies; a bare ArrayBuffer becomes a malformed response the page waits on forever.
        body: Buffer.from(await response.arrayBuffer()),
      })
    })
    await page.goto(url)
    await page.setContent(`<div id="app">${ssrMarkup}</div>`)
    await page.evaluate(async (origin) => {
      // A consumer bundler injects Vue's esm-bundler feature flags; this bare Vite server does not.
      Object.assign(globalThis, { __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false })
      const [{ createSSRApp, h, reactive, nextTick }, { configureDesignSystem }] = await Promise.all([
        import(`${origin}node_modules/.vite/deps/vue.js`),
        import(`${origin}src/runtime/theme.ts`),
      ])
      localStorage.setItem('hydration-theme', JSON.stringify({ variant: 'shadcn' }))
      const iconSet = reactive({ glyph: 'installed', set(values) { Object.assign(this, values) } })
      const app = createSSRApp({ render: () => h('span', { id: 'glyph' }, iconSet.glyph) })
      app.config.globalProperties.$q = { iconSet }
      const controller = configureDesignSystem(app, {
        target: null, variant: 'win', storageKey: 'hydration-theme',
        iconSets: { win: { glyph: 'win' }, shadcn: { glyph: 'shadcn' } },
      })
      await new Promise((resolve) => setTimeout(resolve, 40))
      if (iconSet.glyph !== 'installed') throw new Error('variant icon changed before hydration')
      const result = app.mount('#app')
      await nextTick()
      window.__hydrationResult = {
        text: document.querySelector('#glyph')?.textContent,
        variant: controller.variant.value,
        glyph: iconSet.glyph,
        result: result?.$el?.id,
      }
      controller.destroy()
    }, url)
    const result = await page.evaluate(() => window.__hydrationResult)
    assert.deepEqual(result, { text: 'shadcn', variant: 'shadcn', glyph: 'shadcn', result: 'glyph' })
    assert.deepEqual(warnings, [], `real hydration emitted warnings: ${warnings.join('\n')}`)
    t.diagnostic('Vue createSSRApp markup was hydrated in Chromium; stored shadcn icon was applied after mount.')
  } finally {
    await browser?.close()
    await vite.close()
  }
})
