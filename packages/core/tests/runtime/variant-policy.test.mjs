// `allowedVariants` and `storageFallbacks`: the inline bootstrap and the controller resolve the
// same state, a rejected stored variant never reaches the first frame, and unset options leave the
// bootstrap byte-identical to the release before these options existed.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { afterEach, test } from 'node:test'
import { createDesignController, resolveTheme, themeBootstrap, themeBootstrapSource } from '@osmova/design-system'
import { environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const sha = (text) => createHash('sha256').update(text).digest('base64')

// sha256 of themeBootstrapSource() at ec44431 (develop, before `allowedVariants` / `storageFallbacks`).
const GOLDEN = [
  [{}, 'KYwm35cqNds+Gf4pwZwYSRJidnEzDRJRzIBVYycYMJk='],
  [{ darkClass: 'dark' }, 'S/78IqsvQ8+d0XWtvZRnxZMTNLt6jDwkmbp4+zPrsYA='],
  [{ variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme' }, '4mrr7PX7LTdCWtSKLWKwVlgzDTv7jBkq8V35wEhxyZw='],
  [{ mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'slate', shadcnAccent: 'blue', inkColor: 'navy', syncWithSystem: false, persist: true, storageKey: 'x.theme', darkClass: 'dark' }, 'HwRKX+pElPWyx8UD5HKgfplyDo5JaeQmgHTqJccjOsY='],
  [null, 'XeC0i7okG7mB6QNeJx4QPEjWn8HY+z5p9pd2RF5KpiE='],
]

test('unset options: the bootstrap source and its CSP hash are byte-identical to ec44431', () => {
  for (const [options, hash] of GOLDEN) assert.equal(sha(themeBootstrapSource(options)), hash, JSON.stringify(options))
  // Values equivalent to "unset" are not serialized either.
  const [base, hash] = GOLDEN[1]
  for (const extra of [{ allowedVariants: [] }, { allowedVariants: undefined }, { storageFallbacks: true }, { allowedVariants: [''], storageFallbacks: undefined }]) {
    assert.equal(sha(themeBootstrapSource({ ...base, ...extra })), hash, JSON.stringify(extra))
  }
  assert.equal(sha(readFileSync(new URL('../../dist/bootstrap.js', import.meta.url))), 'dqZvcr8m0sCBFC8xG4wnd7qRZyq/iLXcCjwTBi/e2iA=')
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
    // The exported resolver applies the same policy.
    const stored = c.options.storageFallbacks === false ? c.storage?.[c.options.storageKey] : Object.values(c.storage ?? {})[0]
    assert.equal(resolveTheme({ stored: stored ?? null, prefersDark: false, options: c.options }).variant, c.expect.variant)
    // Nothing read is written back or deleted.
    const initial = Object.entries(c.storage ?? {}).map(([key, value]) => [key, JSON.stringify(value)])
    for (const env of [booted, controlled]) assert.deepEqual([...env.map], initial)
    controller.destroy()
  })
}

test('set() cannot leave the allowlist, and persists only allowed variants', () => {
  const env = environment()
  install(env)
  const controller = createDesignController({ variant: 'zen', allowedVariants: ['zen', 'glass'], storageKey: 'app.theme' })
  controller.start()
  assert.equal(controller.set({ variant: 'shadcn', mode: 'dark' }).variant, 'zen')
  assert.equal(controller.get().mode, 'dark')
  assert.equal(controller.getRequested().variant, 'zen')
  assert.equal(controller.set({ variant: 'glass' }).variant, 'glass')
  assert.equal(env.html.attrs.get('data-ods-variant'), 'glass')
  assert.deepEqual(JSON.parse(env.map.get('app.theme')), { mode: 'dark', variant: 'glass', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal' })
  controller.destroy()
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
