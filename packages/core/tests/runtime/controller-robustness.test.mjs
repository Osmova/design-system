import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createDesignController } from '@osmova/design-system'
import { element, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const attrs = (el) => markers(el).attrs

test('overlapping controllers: destroying one keeps the live one painted', () => {
  const env = environment()
  install(env)
  const a = createDesignController()
  const b = createDesignController()
  a.start()
  b.start()
  a.destroy()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'default')
  b.destroy()
  assert.deepEqual(attrs(env.html), {})
})

test('overlapping controllers: a destroyed paint is never resurrected', () => {
  for (const order of [['a', 'b'], ['b', 'a']]) {
    const env = environment()
    install(env)
    const c = { a: createDesignController({ variant: 'ink', mode: 'dark' }), b: createDesignController({ variant: 'zen', mode: 'light' }) }
    c.a.start()
    c.b.start()
    c[order[0]].destroy()
    const live = c[order[1]].get()
    assert.equal(env.html.getAttribute('data-ods-variant'), live.variant)
    assert.equal(env.html.getAttribute('data-ods-scheme'), live.scheme)
    c[order[1]].destroy()
    assert.deepEqual(attrs(env.html), {}, `order ${order}`)
    assert.equal(env.html.style.colorScheme, '')
    uninstall()
  }
})

test('a malformed data-ods-boot never breaks start()', () => {
  for (const raw of ['{"state":{"mode":"dark"},"options":{},"prior":{},"written":{}}', '{"prior":{"attrs":5},"written":null}', '[]', '{']) {
    const env = environment({ html: element({ 'data-ods-boot': raw }) })
    install(env)
    const c = createDesignController({ variant: 'one' })
    assert.doesNotThrow(() => c.start(), raw)
    assert.equal(env.html.getAttribute('data-ods-variant'), 'one')
    c.destroy()
    assert.equal(env.html.getAttribute('data-ods-boot'), raw)
    uninstall()
  }
})

test('controller options and live storage decide state, never the boot record', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'ink' } } })
  runBootstrap(env, {})
  env.map.set('ods.theme', JSON.stringify({ variant: 'zen' }))
  install(env)
  const live = createDesignController()
  live.start()
  assert.equal(live.get().variant, 'zen')
  live.destroy()

  runBootstrap(env, {})
  const detached = createDesignController({ target: null })
  detached.start()
  assert.equal(detached.get().variant, 'zen')

  const env2 = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(env2, {})
  install(env2)
  const ephemeral = createDesignController({ persist: false })
  ephemeral.start()
  assert.equal(ephemeral.get().scheme, 'light')
})

test('a boot record whose written values differ from the page is ignored', () => {
  const env = environment({ storage: { 'ods.theme': { variant: 'ink' } } })
  runBootstrap(env, {})
  const record = JSON.parse(env.html.getAttribute('data-ods-boot'))
  record.prior.attrs['data-ods-variant'] = 'forged'
  record.written.attrs['data-ods-variant'] = 'zen'
  env.html.setAttribute('data-ods-boot', JSON.stringify(record))
  install(env)
  const c = createDesignController()
  c.start()
  c.destroy()
  assert.notEqual(env.html.getAttribute('data-ods-variant'), 'forged')
})

test('bootstrap run twice keeps the first baseline and strands no class', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } }, html: element({ lang: 'fr' }, ['author']) })
  const pristine = markers(env.html, { withBoot: true })
  runBootstrap(env, { darkClass: 'dark' })
  runBootstrap(env, { darkClass: 'dark' })
  install(env)
  const c = createDesignController({ darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.deepEqual(markers(env.html, { withBoot: true }), pristine)

  const swap = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(swap, { darkClass: 'a' })
  runBootstrap(swap, { darkClass: 'b' })
  assert.deepEqual([...swap.html.classes], ['b'])
  install(swap)
  const d = createDesignController({ darkClass: 'b' })
  d.start()
  d.destroy()
  assert.deepEqual([...swap.html.classes], [])
})

test('destroy() from a subscriber during start() leaves no media listener', () => {
  const env = environment()
  install(env)
  const c = createDesignController()
  const off = c.subscribe(() => { off(); c.destroy() })
  c.start()
  assert.equal(env.listeners.size, 0)
  c.start()
  assert.equal(env.listeners.size, 1)
  c.destroy()
  assert.equal(env.listeners.size, 0)
})

test('a throwing window.matchMedia getter does not leave start() half-done', () => {
  const env = environment()
  Object.defineProperty(env.win, 'matchMedia', { get() { throw new Error('blocked') } })
  install(env)
  const c = createDesignController({ variant: 'term' })
  const seen = []
  c.subscribe((s) => seen.push(s.variant))
  assert.doesNotThrow(() => c.start())
  assert.equal(env.html.getAttribute('data-ods-variant'), 'term')
  assert.deepEqual(seen, ['term'])
  assert.doesNotThrow(() => c.destroy())
  assert.deepEqual(attrs(env.html), {})
})

test('a structural target with only classList.toggle/remove still works with darkClass', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  install(env)
  const classes = new Set()
  const values = new Map()
  const target = {
    setAttribute: (n, v) => values.set(n, v), removeAttribute: (n) => values.delete(n), getAttribute: (n) => values.get(n) ?? null,
    classList: { toggle: (n, f) => (f ? classes.add(n) : classes.delete(n)), remove: (...n) => n.forEach((x) => classes.delete(x)) },
  }
  const c = createDesignController({ target, darkClass: 'dark' })
  assert.doesNotThrow(() => c.start())
  assert.ok(classes.has('dark'))
  c.set({ mode: 'light' })
  assert.ok(!classes.has('dark'))
  c.set({ mode: 'dark' })
  c.destroy()
  assert.ok(!classes.has('dark'))
  assert.equal(values.size, 0)
})

test('a matching handoff writes nothing', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'shadcn' } } })
  runBootstrap(env, { darkClass: 'dark' })
  const writes = []
  for (const name of ['setAttribute', 'removeAttribute']) {
    const original = env.html[name]
    env.html[name] = (...args) => { writes.push([name, ...args]); return original(...args) }
  }
  const toggle = env.html.classList.toggle
  env.html.classList.toggle = (...args) => { writes.push(['toggle', ...args]); return toggle(...args) }
  install(env)
  createDesignController({ darkClass: 'dark' }).start()
  assert.deepEqual(writes, [])
})
