import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { KeepAlive, createApp, createRenderer, createSSRApp, h, nextTick, onActivated, onMounted, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createDesignController } from '@osmova/design-system'
import { createDesignSystem, useDesignSystem } from '@osmova/design-system/vue'
import { environment, install, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

// Minimal node-ops renderer so apps really mount and unmount without a DOM.
const renderer = createRenderer({
  createElement: (tag) => ({ tag, children: [], text: '' }),
  createText: (text) => ({ text }),
  createComment: (text) => ({ text }),
  setText: (node, text) => { node.text = text },
  setElementText: (node, text) => { node.text = text },
  insert: (child, parent) => { child.parent = parent; parent.children.push(child) },
  remove: (child) => { const list = child.parent?.children; if (list) list.splice(list.indexOf(child), 1) },
  parentNode: (node) => node.parent ?? null,
  nextSibling: (node) => { const list = node.parent?.children ?? []; return list[list.indexOf(node) + 1] ?? null },
  patchProp: () => {},
})

test('/vue on the server: per-request controller, option defaults, no DOM', async () => {
  const render = async (variant) => {
    const app = createSSRApp({ setup: () => { const ds = useDesignSystem(); return () => h('p', `${ds.variant.value}/${ds.scheme.value}`) } })
    app.use(createDesignSystem({ variant, mode: 'dark' }))
    return renderToString(app)
  }
  assert.deepEqual(await Promise.all([render('zen'), render('ink')]), ['<p>zen/dark</p>', '<p>ink/dark</p>'])
})

test('/vue on the client: computed refs follow subscribe; owned controller destroyed on unmount only', () => {
  const env = environment({ storage: { 'ods.theme': { variant: 'shadcn', shadcnBaseColor: 'stone' } } })
  install(env)
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const app = renderer.createApp({ render: () => null })
  app.use(plugin)
  app.mount({ children: [] })
  const ds = app.runWithContext(() => useDesignSystem())
  assert.equal(ds.controller, plugin.controller)
  assert.equal(ds.variant.value, 'shadcn')
  assert.equal(ds.shadcnBaseColor.value, 'stone')
  ds.set({ mode: 'dark', variant: 'zen' })
  assert.equal(ds.isDark.value, true)
  assert.equal(ds.variant.value, 'zen')
  assert.equal(ds.state.value, plugin.controller.get())
  assert.ok(env.html.classes.has('dark'))

  const shared = createDesignController()
  const other = createApp({ render: () => null })
  other.use(createDesignSystem(shared))
  assert.equal(other.runWithContext(() => useDesignSystem()).controller, shared)

  assert.throws(() => createApp({}).runWithContext(() => useDesignSystem()), /createDesignSystem/)
})

test('/vue unmount: an owned controller is destroyed, a shared one keeps painting', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  install(env)
  const owned = renderer.createApp({ render: () => null })
  owned.use(createDesignSystem({ darkClass: 'dark' }))
  owned.mount({ children: [] })
  assert.ok(env.html.classes.has('dark'))
  owned.unmount()
  assert.equal(env.html.attrs.size, 0)
  assert.deepEqual([...env.html.classes], [])

  const shared = createDesignController({ darkClass: 'dark' })
  const app = renderer.createApp({ render: () => null })
  const plugin = createDesignSystem(shared)
  app.use(plugin)
  app.mount({ children: [] })
  const ds = app.runWithContext(() => useDesignSystem())
  app.unmount()
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
  shared.set({ mode: 'light' })
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'light')
  assert.equal(ds.scheme.value, 'dark', 'unmounted app no longer follows the controller')
  shared.destroy()
  assert.equal(env.html.attrs.size, 0)
})

test('/vue: one plugin installed in two apps keeps painting until the last unmount', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  install(env)
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const first = renderer.createApp({ render: () => null })
  const second = renderer.createApp({ render: () => null })
  first.use(plugin)
  second.use(plugin)
  first.mount({ children: [] })
  second.mount({ children: [] })
  first.unmount()
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
  second.runWithContext(() => useDesignSystem()).set({ mode: 'light' })
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'light')
  second.unmount()
  assert.equal(env.html.attrs.size, 0)
  assert.deepEqual([...env.html.classes], [])
})

test('/vue: the first render matches the server state, the resolved state follows once mounted', async () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  install(env)
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const seen = []
  const app = renderer.createApp({ setup() { const ds = useDesignSystem(); return () => { seen.push(ds.scheme.value); return null } } })
  app.use(plugin)
  assert.ok(env.html.classes.has('dark'), 'the page markers are painted from the resolved state at once')
  assert.equal(app.runWithContext(() => useDesignSystem()).scheme.value, 'light')
  app.mount({ children: [] })
  assert.equal(app.runWithContext(() => useDesignSystem()).scheme.value, 'dark')
  await nextTick()
  assert.deepEqual(seen, ['light', 'dark'])
  plugin.controller.set({ mode: 'light' })
  await nextTick()
  assert.deepEqual(seen, ['light', 'dark', 'light'])
  app.unmount()
})

test('/vue: a repeated unmount of one app does not tear down the other app\'s theme', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  install(env)
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const first = renderer.createApp({ render: () => null })
  const second = renderer.createApp({ render: () => null })
  first.use(plugin)
  second.use(plugin)
  first.mount({ children: [] })
  second.mount({ children: [] })
  first.unmount()
  first.unmount()
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
  assert.equal(env.listeners.size, 1)
  plugin.controller.set({ mode: 'light' })
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'light')
  second.unmount()
  assert.equal(env.html.attrs.size, 0)
  assert.equal(env.listeners.size, 0)
})

const sideView = () => ({ setup: () => { const ds = useDesignSystem(); return () => h('p', `${ds.scheme.value}/${ds.variant.value}`) } })
// Server markup and the client's first (hydration) render for the same initialization.
async function bothSides(init, stored = { mode: 'light', variant: 'ink' }) {
  const server = createSSRApp(sideView())
  init(server)
  const html = await renderToString(server)
  install(environment({ storage: { 'ods.theme': stored } }))
  const seen = []
  const client = renderer.createApp({ setup() { const ds = useDesignSystem(); return () => { seen.push(`<p>${ds.scheme.value}/${ds.variant.value}</p>`); return null } } })
  init(client)
  client.mount({ children: [] })
  client.unmount()
  return [html, seen[0]]
}

test('/vue: identical initialization with request-time set() renders the same state on both sides', async () => {
  const [html, first] = await bothSides((app) => {
    const plugin = createDesignSystem({ mode: 'light', persist: false, darkClass: 'dark' })
    app.use(plugin)
    plugin.controller.set({ mode: 'dark' })
    const ds = app.runWithContext(() => useDesignSystem())
    ds.set({ variant: 'zen' })
    assert.equal(ds.scheme.value, 'dark')
  })
  assert.equal(html, '<p>dark/zen</p>')
  assert.equal(first, html)
})

test('/vue: a subscriber that answers set() with another set() renders the same state on both sides', async () => {
  const [html, first] = await bothSides((app) => {
    const controller = createDesignController({ mode: 'light', persist: false })
    controller.subscribe((state) => { if (state.mode === 'dark') controller.set({ mode: 'light' }) })
    app.use(createDesignSystem(controller))
    controller.set({ mode: 'dark' })
  })
  assert.equal(html, '<p>light/default</p>')
  assert.equal(first, html)
})

test('/vue: an external controller that reports state only hydrates before its stored preference', async () => {
  const [html, first] = await bothSides((app) => {
    const inner = createDesignController({ mode: 'light' })
    const external = { get: () => inner.get(), set: (p) => inner.set(p), subscribe: (fn) => inner.subscribe((s) => fn(s)), start: () => inner.start(), destroy: () => inner.destroy() }
    app.use(createDesignSystem(external))
  }, { mode: 'dark' })
  assert.equal(html, '<p>light/default</p>')
  assert.equal(first, html)
})

test('/vue: a state-only controller that mutates one reused state object in start() hydrates', async () => {
  const [html, first] = await bothSides((app) => {
    const inner = createDesignController({ mode: 'light' })
    const shared = { ...inner.get() }
    const external = {
      get: () => shared, set: (p) => inner.set(p), subscribe: (fn) => inner.subscribe(() => fn(shared)),
      start: () => { inner.start(); Object.assign(shared, inner.get()) }, destroy: () => inner.destroy(),
    }
    app.use(createDesignSystem(external))
  }, { mode: 'dark' })
  assert.equal(html, '<p>light/default</p>')
  assert.equal(first, html)
})

test('/vue: a state-only controller whose state fields are prototype getters hydrates', async () => {
  const [html, first] = await bothSides((app) => {
    const inner = createDesignController({ mode: 'light' })
    class View { constructor(s) { this.s = s } get mode() { return this.s.mode } get scheme() { return this.s.scheme } get variant() { return this.s.variant } }
    const external = { get: () => new View(inner.get()), set: (p) => inner.set(p), subscribe: (fn) => inner.subscribe((s) => fn(new View(s))), start: () => inner.start(), destroy: () => inner.destroy() }
    app.use(createDesignSystem(external))
  }, { mode: 'dark' })
  assert.equal(html, '<p>light/default</p>')
  assert.equal(first, html)
})

test('/vue: a getter-backed patch is read once, so both sides render the same state', async () => {
  const [html, first] = await bothSides((app) => {
    const plugin = createDesignSystem({ mode: 'light', persist: false })
    app.use(plugin)
    let reads = 0
    plugin.controller.set({ get mode() { return reads++ ? 'light' : 'dark' } })
  })
  assert.equal(html, '<p>dark/default</p>')
  assert.equal(first, html)
})

test('/vue: plugins leave no listener on a shared controller once discarded or unmounted', () => {
  install(environment())
  const shared = createDesignController()
  let active = 0
  const counted = { ...shared, subscribe: (fn) => { active++; const off = shared.subscribe(fn); return () => { active--; off() } } }
  for (let i = 0; i < 100; i++) createDesignSystem(counted)
  assert.equal(active, 0)
  const app = renderer.createApp({ render: () => null })
  app.use(createDesignSystem(counted))
  app.mount({ children: [] })
  app.unmount()
  assert.equal(active, 0)
})

test('/vue: useDesignSystem() called from onMounted follows the controller', async () => {
  install(environment({ storage: { 'ods.theme': { mode: 'dark' } } }))
  const plugin = createDesignSystem({ darkClass: 'dark' })
  let ds
  const app = renderer.createApp({ setup() { onMounted(() => { ds = useDesignSystem() }); return () => null } })
  app.use(plugin)
  app.mount({ children: [] })
  await nextTick()
  assert.equal(plugin.controller.get().scheme, 'dark')
  assert.equal(ds.scheme.value, 'dark')
  plugin.controller.set({ mode: 'light' })
  await nextTick()
  assert.equal(ds.scheme.value, 'light')
  app.unmount()
})

test('/vue: useDesignSystem() called from onActivated in a KeepAlive follows the controller', async () => {
  install(environment({ storage: { 'ods.theme': { mode: 'dark' } } }))
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const seen = []
  const Kept = { name: 'Kept', setup() { onActivated(() => { seen.push(useDesignSystem()) }); return () => null } }
  const shown = shallowRef(true)
  const app = renderer.createApp({ setup: () => () => h(KeepAlive, null, shown.value ? h(Kept) : null) })
  app.use(plugin)
  app.mount({ children: [] })
  await nextTick()
  shown.value = false
  await nextTick()
  shown.value = true
  await nextTick()
  assert.equal(seen.length, 2)
  for (const ds of seen) assert.equal(ds.scheme.value, 'dark')
  plugin.controller.set({ mode: 'light' })
  await nextTick()
  for (const ds of seen) assert.equal(ds.scheme.value, 'light')
  app.unmount()
})

test('/vue marks <html> while the pointer moved last, until a key is pressed or the app unmounts', () => {
  const env = environment({})
  install(env)
  const listeners = new Map()
  globalThis.window.addEventListener = (type, fn) => listeners.set(type, fn)
  globalThis.window.removeEventListener = (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type) }
  const app = renderer.createApp({ render: () => null })
  app.use(createDesignSystem())
  app.mount({ children: [] })
  const marked = () => env.html.getAttribute('data-ods-pointer') !== null
  const move = (screenX, screenY) => listeners.get('pointermove')({ screenX, screenY })
  const press = (key) => listeners.get('keydown')({ key })
  move(5, 5)
  assert.equal(marked(), false, 'the first event only tells where the pointer is')
  move(6, 5)
  assert.equal(marked(), true)
  press('Shift')
  assert.equal(marked(), true, 'a modifier alone is not keyboard use')
  press('ArrowDown')
  assert.equal(marked(), false)
  move(6, 5)
  assert.equal(marked(), false, 'a list scrolled under a still pointer')
  move(6, 9)
  assert.equal(marked(), true)
  app.unmount()
  assert.equal(marked(), false)
  assert.equal(listeners.size, 0)
})
