// `allowedVariants` and `storageFallbacks`: the inline bootstrap and the controller resolve the
// same state, a rejected stored variant never reaches the first frame, and unset options add nothing to the
// bootstrap. The hashes of the bootstrap are pinned: apps allow them in their CSP.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { afterEach, test } from 'node:test'
import { transformSync } from 'esbuild'
import { createDesignController, readStoredTheme, resolveTheme, STORAGE_KEYS, themeBootstrap, themeBootstrapSource } from '@osmova/design-system'
import { createOdsKernel } from '../../dist/runtime/kernel.js'
import { createOdsPolicy } from '../../dist/runtime/policy.js'
import { domElement, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const sha = (text) => createHash('sha256').update(text).digest('base64')

// sha256 of themeBootstrapSource(), without `allowedVariants` / `storageFallbacks`. Last changed on purpose in
// 1.0.0-alpha.4 (the zen palette option). A change here breaks apps with a hard-coded hash: it needs a changelog line.
const GOLDEN = [
  [{}, 'fHa/w8ZEoAFhww5n4aguZIMgIF+mLDISTz3MGzuP1jg='],
  [{ darkClass: 'dark' }, '8svVLF/mIci77jqyu7mjGzH5YPqmbyc3eb9kFO7B60o='],
  [{ variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme' }, 'NEfZEVPIM5mPp0fvhlkkzuALfoXnpc8R2i3gMfqhjFs='],
  [{ mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'slate', shadcnAccent: 'blue', inkColor: 'navy', syncWithSystem: false, persist: true, storageKey: 'x.theme', darkClass: 'dark' }, 'Q0Ta1VG5lu9nm+xxrgSqbOCtUBKCGcSKinc/nlQ86SY='],
  [null, 'dEWHvKP9dc5kWzp09NxByMTEOCxDh4uGMOE/uAXMu7g='],
  // U+2028/U+2029 stay raw in option strings on this path.
  [{ darkClass: 'dark', storageKey: 'a\u2028b\u2029c' }, 'm2D4wplvCGU/PmKoYwLIEO3rH+mkQ49MkO8lx1PkAtM='],
]
const CHANGED = 'CSP hash changed (tsc emit, esbuild or kernel source)'

test('unset options: the bootstrap source keeps its pinned CSP hash', () => {
  for (const [options, hash] of GOLDEN) assert.equal(sha(themeBootstrapSource(options)), hash, `${CHANGED}: ${JSON.stringify(options)}`)
  // Values equivalent to "unset" are not serialized either.
  const [base, hash] = GOLDEN[1]
  for (const extra of [{ allowedVariants: [] }, { allowedVariants: undefined }, { storageFallbacks: true }, { allowedVariants: [''], storageFallbacks: undefined }]) {
    assert.equal(sha(themeBootstrapSource({ ...base, ...extra })), hash, `${CHANGED}: ${JSON.stringify(extra)}`)
  }
  assert.equal(sha(readFileSync(new URL('../../dist/bootstrap.js', import.meta.url))), '8UqUMqPfZws/j93LArD+FNW2vuOFasUTCHyXo1H8Rfs=', `${CHANGED}: dist/bootstrap.js`)
})

test('the inline bootstrap is minified, and still ES5 syntax', () => {
  // A budget, not a target: the readable form was 15.2 kB without the policy and 17.6 kB with it.
  const policy = { variant: 'zen', storageKey: 'app.theme', darkClass: 'dark', allowedVariants: ['zen'], storageFallbacks: false }
  for (const [options, limit] of [[{ darkClass: 'dark' }, 7600], [null, 7600], [policy, 8800]]) {
    const source = themeBootstrapSource(options)
    assert.ok(source.length <= limit, `${source.length} characters for ${JSON.stringify(options)}`)
    assert.doesNotMatch(source, /\n|\/\*/, 'no line break and no comment')
    // esbuild refuses `let`, `const` and classes for ES5, and would silently lower the forms below.
    assert.doesNotThrow(() => transformSync(source, { target: 'es5' }))
    assert.doesNotMatch(source, /=>|`|\?\?|\?\./, 'no newer syntax')
  }
})

const OTHER_APP = { 'ods.theme': { variant: 'shadcn', mode: 'dark', shadcnBaseColor: 'slate' } }

const cases = [
  {
    name: 'allowlist rejects a stored variant from another app; its mode still applies',
    options: { variant: 'zen', allowedVariants: ['zen'], darkClass: 'dark' },
    storage: OTHER_APP,
    expect: { variant: 'zen', mode: 'dark', scheme: 'dark' },
  },
  {
    name: 'storageFallbacks:false ignores ods.theme when the app key is empty',
    options: { variant: 'zen', storageKey: 'app.theme', storageFallbacks: false },
    storage: OTHER_APP,
    expect: { variant: 'zen', mode: 'system', scheme: 'light' },
  },
  {
    name: 'storageFallbacks:false still reads the app key',
    options: { variant: 'zen', storageKey: 'app.theme', storageFallbacks: false },
    storage: { 'app.theme': { mode: 'dark' }, 'ods.theme': { variant: 'shadcn' } },
    expect: { variant: 'zen', mode: 'dark' },
  },
  {
    name: 'allowlist + no fallbacks: a stale variant under the app key is rejected, its mode kept',
    options: { variant: 'zen', allowedVariants: ['zen'], storageKey: 'app.theme', storageFallbacks: false },
    storage: { 'app.theme': { variant: 'glass', mode: 'dark' }, ...OTHER_APP },
    expect: { variant: 'zen', mode: 'dark', scheme: 'dark' },
  },
  {
    name: 'an allowed stored variant wins',
    options: { variant: 'zen', allowedVariants: ['zen', 'shadcn'] },
    storage: OTHER_APP,
    expect: { variant: 'shadcn', shadcnBaseColor: 'slate', scheme: 'dark' },
  },
  {
    name: 'option variant outside the list: the first allowed one',
    options: { allowedVariants: ['zen', 'glass'] },
    expect: { variant: 'zen' },
  },
  {
    name: 'legacy aliases are normalized in the list and in the record',
    options: { variant: 'ink', allowedVariants: ['fluent', 'feather'] },
    storage: { 'ods.theme': { variant: 'studio' } },
    expect: { variant: 'win' },
  },
  {
    name: 'a list without a usable entry does not restrict',
    options: { variant: 'zen', allowedVariants: ['', 3, null] },
    storage: OTHER_APP,
    expect: { variant: 'shadcn' },
  },
]

for (const c of cases) {
  test(`variant policy: ${c.name}`, () => {
    const booted = environment({ storage: c.storage })
    runBootstrap(booted, c.options)

    const controlled = environment({ storage: c.storage })
    install(controlled)
    const controller = createDesignController(c.options)
    controller.start()
    const state = controller.get()
    for (const [key, value] of Object.entries(c.expect)) assert.equal(state[key], value, key)
    // The first frame (bootstrap) is already what the controller resolves.
    assert.deepEqual(markers(booted.html), markers(controlled.html))
    assert.equal(booted.html.attrs.get('data-ods-variant'), c.expect.variant)
    // The exported resolver applies the same policy to the record the runtime reads (its key order).
    const own = c.options.storageKey ?? STORAGE_KEYS[0]
    const keys = c.options.storageFallbacks === false ? [own] : [own, ...STORAGE_KEYS.filter((key) => key !== own)]
    const stored = readStoredTheme({ getItem: (key) => controlled.map.get(key) ?? null }, keys)
    assert.equal(resolveTheme({ stored, prefersDark: false, options: c.options }).variant, c.expect.variant)
    // Nothing read is written back or deleted.
    const initial = Object.entries(c.storage ?? {}).map(([key, value]) => [key, JSON.stringify(value)])
    for (const env of [booted, controlled]) assert.deepEqual([...env.map], initial)
    controller.destroy()
  })
}

test('set() with a variant outside the list keeps the current variant and applies the rest', () => {
  const env = environment()
  install(env)
  const controller = createDesignController({ variant: 'zen', allowedVariants: ['zen', 'glass'], storageKey: 'app.theme' })
  controller.start()
  assert.equal(controller.set({ variant: 'glass' }).variant, 'glass')
  const next = controller.set({ variant: 'shadcn', mode: 'dark' })
  assert.equal(next.variant, 'glass')
  assert.equal(next.mode, 'dark')
  assert.equal(controller.getRequested().variant, 'glass')
  assert.equal(controller.set({ variant: 'studio' }).variant, 'glass', 'an alias of a disallowed variant is rejected too')
  assert.equal(env.html.attrs.get('data-ods-variant'), 'glass')
  assert.deepEqual(JSON.parse(env.map.get('app.theme')), { mode: 'dark', variant: 'glass', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' })
  controller.destroy()
})

test('set() under storageFallbacks:false with its own key leaves another app\'s ods.theme untouched', () => {
  const env = environment({ storage: OTHER_APP })
  install(env)
  const controller = createDesignController({ variant: 'zen', storageKey: 'app.theme', storageFallbacks: false })
  controller.start()
  controller.set({ mode: 'light' })
  assert.equal(env.map.get('ods.theme'), JSON.stringify(OTHER_APP['ods.theme']))
  assert.deepEqual(JSON.parse(env.map.get('app.theme')), { mode: 'light', variant: 'zen', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' })
  controller.destroy()
})

test('storageFallbacks:false without storageKey shares ods.theme, and the controller warns in development', (t) => {
  const warn = t.mock.method(console, 'warn', () => {})
  const env = environment({ storage: OTHER_APP })
  install(env)
  const controller = createDesignController({ variant: 'zen', storageFallbacks: false })
  assert.equal(warn.mock.callCount(), 1)
  assert.match(String(warn.mock.calls[0].arguments[0]), /storageFallbacks: false.*storageKey/)
  controller.start()
  assert.equal(controller.get().variant, 'shadcn', 'the default key is ods.theme itself')
  controller.destroy()
  // With its own key, or in production, no warning.
  createDesignController({ storageFallbacks: false, storageKey: 'app.theme' })
  const env0 = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    createDesignController({ storageFallbacks: false })
  } finally {
    if (env0 === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = env0
  }
  assert.equal(warn.mock.callCount(), 1)
  // The bootstrap never warns: its source carries no console call.
  assert.doesNotMatch(themeBootstrapSource({ storageFallbacks: false }), /console/)
})

test('the allowlist is normalized once, deduplicated and capped at 64 entries', () => {
  const kernel = createOdsKernel()
  const policy = createOdsPolicy()
  const many = Array.from({ length: 200 }, (_, i) => `v${i}`)
  const list = policy.allowed(kernel, { allowedVariants: ['zen', 'zen', 'fluent', 'win', '__proto__', ...many] })
  assert.deepEqual(list.slice(0, 3), ['zen', 'win', '__proto__'])
  assert.equal(list.length, 64)
  // The bootstrap serializes the same capped list.
  const source = themeBootstrapSource({ allowedVariants: ['zen', ...many] })
  assert.match(source, /"v62"\]/)
  assert.doesNotMatch(source, /"v63"/)
  // The controller reads the caller's array once: later changes do not affect it.
  const allowed = ['zen']
  const controller = createDesignController({ variant: 'zen', allowedVariants: allowed, persist: false })
  allowed.push('shadcn')
  assert.equal(controller.set({ variant: 'shadcn' }).variant, 'zen')
})

test('policy.boot with a permissive list writes exactly what kernel.boot writes, data-ods-boot included', () => {
  const kernel = createOdsKernel()
  const policy = createOdsPolicy()
  const all = ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass']
  let compared = 0
  for (const prefersDark of [false, true]) {
    for (const pre of [{}, { class: 'x', style: 'color-scheme: light !important;' }, { 'data-ods-variant': 'zen' }]) {
      for (const options of [{}, { darkClass: 'dark', variant: 'zen' }, { mode: 'dark', variant: 'shadcn', darkClass: 'dark', storageKey: 'a' }]) {
        const storage = { 'ods.theme': { variant: 'zen', mode: 'light' } }
        const a = environment({ storage, prefersDark, html: domElement(pre) })
        const b = environment({ storage, prefersDark, html: domElement(pre) })
        kernel.boot(options, a.doc, a.win)
        policy.boot(kernel, { ...options, allowedVariants: all }, b.doc, b.win)
        assert.deepEqual([...b.html.attrs].sort(), [...a.html.attrs].sort(), JSON.stringify({ prefersDark, pre, options }))
        compared++
      }
    }
  }
  assert.equal(compared, 18)
})

test('the requested (server) view is restricted too, so SSR and the first client render agree', () => {
  const controller = createDesignController({ allowedVariants: ['zen'] })
  assert.equal(controller.get().variant, 'zen')
  assert.equal(controller.getRequested().variant, 'zen')
})

test('a hostile variant name cannot close the script element or run code', () => {
  const hostile = ['</script><script>globalThis.pwned=1</script>', '<!--', 'a\u2028b\u2029c', '"]);globalThis.pwned=1;//']
  const source = themeBootstrapSource({ variant: hostile[0], allowedVariants: hostile, darkClass: 'dark' })
  assert.doesNotMatch(source, /<\/script|<!--/i)
  assert.doesNotMatch(source, /[\u2028\u2029]/)
  assert.doesNotMatch(themeBootstrap({ allowedVariants: hostile }), /<\/script>.*<\/script>/s)
  new vm.Script(source)
  const env = environment()
  const sandbox = { window: env.win, document: env.doc }
  vm.runInNewContext(source, sandbox)
  assert.equal(sandbox.pwned, undefined)
  // The value round-trips as data: it is the variant written on <html>.
  assert.equal(env.html.attrs.get('data-ods-variant'), hostile[0])
})
