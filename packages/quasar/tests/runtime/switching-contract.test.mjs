import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import * as core from '@osmova/design-system'
import * as quasar from '@osmova/quasar-design-system'
import * as quasarTokens from '@osmova/quasar-design-system/tokens'
import { domElement, environment, install, runBootstrap, uninstall } from '../../../core/tests/runtime/fake-dom.mjs'

const { createDesignSystemController } = quasar
afterEach(uninstall)

function target() {
  const classes = new Set()
  return {
    dataset: {}, classes,
    classList: {
      toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
    },
  }
}

function browser(options = {}) {
  const env = environment({ html: domElement(options.html), ...options.env })
  env.doc.body = target()
  install(env)
  return env
}

const attrs = (el) => Object.fromEntries([...el.attrs].sort())
const start = (options) => {
  const controller = createDesignSystemController({ persist: false, mode: 'light', ...options })
  controller.initialize()
  return controller
}

test('a body target mirrors the core markers on <html> and follows every switch', () => {
  const env = browser()
  const c = start({ variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'blue', mode: 'system' })
  assert.deepEqual(attrs(env.html), {
    'data-ods-scheme': 'light', 'data-ods-shadcn-accent': 'blue', 'data-ods-shadcn-base-color': 'zinc',
    'data-ods-variant': 'shadcn', style: 'color-scheme: light;',
  })
  env.change(true)
  assert.equal(env.html.getAttribute('data-ods-scheme'), 'dark', 'system change')
  c.set({ variant: 'ink', inkColor: 'navy', mode: 'light' })
  assert.deepEqual(attrs(env.html), {
    'data-ods-ink': 'navy', 'data-ods-scheme': 'light', 'data-ods-variant': 'ink', style: 'color-scheme: light;',
  })
  assert.deepEqual(env.doc.body.dataset, {
    odsMode: 'light', odsResolved: 'light', odsScheme: 'light', odsVariant: 'ink', odsInk: 'navy',
  })
  assert.equal(env.doc.body.classes.has('ods-variant-ink'), true)
  c.destroy()
  assert.deepEqual(attrs(env.html), {})
  assert.deepEqual(env.doc.body.dataset, {})
})

test('one paint per switch: <html> never shows an intermediate state', () => {
  const env = browser({ env: { storage: { 'ods.theme': { mode: 'dark', variant: 'zen' } } } })
  const seen = []
  const { setAttribute } = env.html
  env.html.setAttribute = (name, value) => { if (name !== 'style') seen.push(`${name}=${value}`); setAttribute(name, value) }
  const c = start({ persist: true, variant: 'win' })
  assert.deepEqual(seen, ['data-ods-variant=zen', 'data-ods-scheme=dark'])
  c.setVariant('zen')
  assert.equal(seen.length, 2, 'an unchanged value is not written again')
  c.destroy()
})

test('teardown restores the markers and color-scheme the page had, and keeps later app writes', () => {
  const env = browser({ html: { lang: 'fr', 'data-ods-variant': 'one', class: 'dark app', style: 'color-scheme: light;' } })
  const before = attrs(env.html)
  start({ variant: 'zen', mode: 'dark', darkClass: 'dark' }).destroy()
  assert.deepEqual(attrs(env.html), before)

  const c = start({ variant: 'zen', mode: 'dark' })
  env.html.setAttribute('data-ods-variant', 'custom')
  c.destroy()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'custom')
})

test('a pre-paint bootstrap hands <html> over without a mutation and is undone on teardown', () => {
  const env = browser({ html: { lang: 'fr' }, env: { storage: { 'ods.theme': { mode: 'dark', variant: 'zen' } } } })
  runBootstrap(env, { variant: 'win' })
  const booted = attrs(env.html)
  assert.equal(booted['data-ods-variant'], 'zen')
  const c = start({ persist: true, variant: 'win' })
  assert.deepEqual(attrs(env.html), booted)
  c.destroy()
  assert.deepEqual(attrs(env.html), { lang: 'fr' })
})

test('<html> goes back to another live controller, whatever the teardown order', () => {
  const env = browser()
  const other = core.createDesignController({ persist: false, mode: 'light', variant: 'one' })
  other.start()
  const c = start({ variant: 'term', mode: 'dark' })
  assert.equal(env.html.getAttribute('data-ods-variant'), 'term')
  c.destroy()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'one')
  assert.equal(env.html.getAttribute('data-ods-scheme'), 'light')

  const next = start({ variant: 'glass', mode: 'dark' })
  other.destroy()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'glass')
  next.destroy()
  assert.deepEqual(attrs(env.html), {})
})

test('a custom or null target never touches <html>', () => {
  const env = browser({ html: { lang: 'fr' } })
  const subtree = target()
  for (const el of [subtree, null]) {
    const c = start({ target: el, variant: 'zen', darkClass: 'dark' })
    c.setDark()
    if (el) assert.equal(el.dataset.odsScheme, 'dark')
    c.destroy()
    assert.deepEqual(attrs(env.html), { lang: 'fr' })
  }
  assert.deepEqual(subtree.dataset, {})
})

test('a disabled controller, such as the useDesignSystem() fallback, leaves <html> alone', () => {
  const env = browser({ html: { 'data-ods-variant': 'zen' } })
  env.doc.body.dataset.odsScheme = 'light'
  const c = start({ enabled: false, mode: 'dark' })
  assert.deepEqual(attrs(env.html), { 'data-ods-variant': 'zen' })
  assert.equal(env.doc.body.dataset.odsScheme, 'light', 'the body scheme belongs to the active controller')
  c.destroy()
  assert.equal(env.doc.body.dataset.odsScheme, 'light')
})

test('a disabled controller never changes what an active one painted', () => {
  const env = browser()
  const darkCalls = []
  const active = start({ variant: 'zen' })
  const painted = () => [{ ...env.doc.body.dataset }, [...env.doc.body.classes].sort()]
  const before = painted()
  assert.equal(before[1].includes('ods-ui'), true)
  const c = createDesignSystemController({ enabled: false, persist: false, mode: 'dark', variant: 'ink' }, { dark: { set: (value) => darkCalls.push(value) } })
  c.initialize()
  c.setVariant('term')
  c.destroy()
  assert.deepEqual(painted(), before)
  assert.deepEqual(darkCalls, [], 'Quasar dark mode stays with the active controller')
  active.destroy()
  assert.deepEqual(painted(), [{}, []])
})

test('a destroyed controller leaves its replacement and the body alone', () => {
  const env = browser()
  const painted = () => [{ ...env.doc.body.dataset }, [...env.doc.body.classes].sort()]
  const first = start({ variant: 'zen' })
  first.destroy()
  first.setDark()
  assert.deepEqual(painted(), [{}, []], 'a switch after destroy() paints nothing')
  const second = start({ variant: 'ink' })
  const before = painted()
  first.destroy()
  first.setDark()
  assert.deepEqual(painted(), before)
  second.destroy()
  first.initialize()
  assert.equal(env.doc.body.dataset.odsVariant, 'zen', 'initialize() paints again')
  assert.equal(env.doc.body.dataset.odsScheme, 'dark')
  first.destroy()

  const disabled = start({ enabled: false, variant: 'ink' })
  const replaced = painted()
  assert.equal(replaced[0].odsVariant, 'ink')
  first.destroy()
  assert.deepEqual(painted(), replaced, 'a second destroy() leaves a disabled replacement alone')
  disabled.destroy()
})

test('a disabled controller beside an active one still switches its own icon set', () => {
  browser()
  const active = start({ variant: 'zen' })
  const iconSet = { glyph: 'installed' }
  const app = { provide() {}, config: { globalProperties: { $q: { iconSet } } } }
  const c = quasar.configureDesignSystem(app, { enabled: false, persist: false, variant: 'ink', iconSets: { ink: { glyph: 'ink' }, one: { glyph: 'one' } } })
  assert.equal(iconSet.glyph, 'ink')
  c.setVariant('one')
  assert.equal(iconSet.glyph, 'one')
  c.destroy()
  active.destroy()
})

test('a second controller on the same target warns until the first one is destroyed', (t) => {
  browser()
  const warn = t.mock.method(console, 'warn', () => {})
  const duplicates = () => warn.mock.calls.filter((call) => /Another controller/.test(call.arguments[0])).length
  const first = start()
  first.initialize()
  assert.equal(duplicates(), 0)
  start({ enabled: false }).destroy()
  start({ target: target() }).destroy()
  assert.equal(duplicates(), 0, 'a disabled controller or another target is fine')
  const second = start()
  assert.equal(duplicates(), 1)
  second.destroy()
  second.destroy()
  first.destroy()
  start().destroy()
  assert.equal(duplicates(), 1, 'a replacement after destroy() is fine')
  const { NODE_ENV } = process.env
  process.env.NODE_ENV = 'production'
  try {
    const a = start()
    const b = start()
    b.destroy()
    a.destroy()
  } finally {
    if (NODE_ENV === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = NODE_ENV
  }
  assert.equal(duplicates(), 1, 'production stays silent')
})

test('switching before initialize or after destroy leaves <html> alone', () => {
  const env = browser()
  const c = createDesignSystemController({ persist: false })
  c.setVariant('ink')
  assert.deepEqual(attrs(env.html), {})
  c.initialize()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'ink')
  c.destroy()
  c.setDark()
  assert.deepEqual(attrs(env.html), {})
})

test('darkClass is toggled on <html> while dark', () => {
  const env = browser()
  const c = start({ darkClass: 'dark' })
  assert.equal(env.html.classList.contains('dark'), false)
  c.setDark()
  assert.equal(env.html.classList.contains('dark'), true)
  c.setLight()
  assert.equal(env.html.classList.contains('dark'), false)
  c.destroy()
  assert.deepEqual(attrs(env.html), {})
})

test('scheme and set(patch) match the core controller; resolvedMode and the setters are aliases', () => {
  const env = browser()
  const darkCalls = []
  const c = createDesignSystemController({ mode: 'light' }, { dark: { set: (value) => darkCalls.push(value) } })
  c.initialize()
  darkCalls.length = 0
  const next = c.set({ mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'stone' })
  assert.deepEqual(darkCalls, [true], 'one application per patch')
  const { mode, scheme, variant, shadcnBaseColor } = next
  assert.deepEqual({ mode, scheme, variant, shadcnBaseColor }, { mode: 'dark', scheme: 'dark', variant: 'shadcn', shadcnBaseColor: 'stone' })
  assert.deepEqual([c.scheme.value, c.resolvedMode.value, c.state.scheme, c.state.resolvedMode], ['dark', 'dark', 'dark', 'dark'])
  assert.equal(JSON.parse(env.map.get('ods.theme')).variant, 'shadcn')
  c.set({ variant: 'fluent' })
  assert.deepEqual([c.variant.value, c.mode.value, c.shadcnBaseColor.value], ['win', 'dark', 'stone'])
  c.setLight()
  assert.equal(c.scheme.value, 'light')
  c.destroy()
})

test('allowedVariants filters options, stored records and switches', () => {
  browser({ env: { storage: { 'ods.theme': { mode: 'dark', variant: 'term' } } } })
  const c = createDesignSystemController({ variant: 'zen', allowedVariants: ['win', 'zen'] })
  c.initialize()
  assert.deepEqual([c.variant.value, c.mode.value], ['zen', 'dark'])
  assert.equal(c.setVariant('ink'), 'zen')
  assert.equal(c.setVariant('fluent'), 'win')
  c.destroy()
  assert.equal(createDesignSystemController({ allowedVariants: ['one'] }).variant.value, 'one')
})

test('after a restart, a stored variant outside allowedVariants gives the configured one, as in core', () => {
  const options = { variant: 'zen', allowedVariants: ['one', 'zen'] }
  for (const create of [createDesignSystemController, core.createDesignController]) {
    const env = browser()
    const c = create(options)
    const variant = () => (c.get ? c.get().variant : c.variant.value)
    const run = () => (c.initialize ?? c.start)()
    run()
    c.set({ variant: 'one' })
    c.destroy()
    env.map.set('ods.theme', JSON.stringify({ mode: 'light', variant: 'ink' }))
    run()
    assert.equal(variant(), 'zen')
    c.destroy()
  }
})

test('later changes to the allowedVariants array do not change a controller', () => {
  browser({ env: { storage: { 'ods.theme': { mode: 'light', variant: 'one' } } } })
  const allowedVariants = ['one', 'zen']
  const c = createDesignSystemController({ variant: 'zen', allowedVariants })
  allowedVariants.shift()
  c.initialize()
  assert.equal(c.variant.value, 'one')
  c.destroy()
})

test('set() returns a snapshot', () => {
  browser()
  const c = start()
  const result = c.set({ mode: 'light' })
  c.setDark()
  assert.deepEqual([result.scheme, Object.isFrozen(result), c.scheme.value], ['light', true, 'dark'])
  c.destroy()
})

test('storageFallbacks: false reads only the configured key', () => {
  for (const [storageFallbacks, expected] of [[false, 'default'], [undefined, 'ink']]) {
    browser({ env: { storage: { 'osmova.ds.theme': { variant: 'ink' } } } })
    const c = createDesignSystemController({ storageKey: 'my.app', storageFallbacks })
    c.initialize()
    assert.equal(c.variant.value, expected)
    c.destroy()
  }
})

test('SSR: the new API works without a DOM', () => {
  assert.equal(typeof globalThis.document, 'undefined')
  const c = createDesignSystemController({ variant: 'zen', darkClass: 'dark', allowedVariants: ['zen', 'ink'] })
  c.initialize()
  assert.equal(c.set({ mode: 'dark', variant: 'ink' }).scheme, 'dark')
  assert.equal(c.variant.value, 'ink')
  c.destroy()
  const el = target()
  start({ target: el, variant: 'zen' })
  assert.equal(el.dataset.odsVariant, 'zen', 'a custom target needs no global document')
})

test('token inventory and option names come from core', () => {
  assert.equal(quasar.ODS_TOKENS, core.ODS_TOKENS)
  assert.equal(quasarTokens.ODS_TOKENS, core.ODS_TOKENS)
  const names = (list) => list.map(({ name }) => name)
  assert.deepEqual(names(quasar.SHADCN_BASE_COLORS), [...core.SHADCN_BASE_COLORS])
  assert.deepEqual(names(quasar.SHADCN_ACCENT_COLORS), [...core.SHADCN_ACCENTS])
  assert.deepEqual(names(quasar.INK_COLORS), [...core.INK_COLORS])
  assert.deepEqual(Object.keys(quasar.DESIGN_SYSTEM_VARIANTS), [...core.VARIANTS])
  const { enabled, rootClass, ...shared } = quasar.DEFAULT_DESIGN_SYSTEM_OPTIONS
  assert.deepEqual(shared, core.DEFAULT_DESIGN_OPTIONS)
  for (const [alias, name] of Object.entries({ fluent: 'win', studio: 'win', air: 'win', feather: 'ink', mobile: 'one', terminal: 'term' })) {
    assert.equal(quasar.DESIGN_SYSTEM_VARIANTS[alias].cssClass, `ods-variant-${name}`)
    assert.equal(quasar.isBuiltInDesignSystemVariantName(alias), true)
  }
  for (const other of ['custom', 'toString', '', null]) assert.equal(quasar.isBuiltInDesignSystemVariantName(other), false)
})
