import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import {
  DEFAULT_DESIGN_OPTIONS, STORAGE_KEYS, VARIANTS, createDesignController, readStoredTheme, resolveTheme, themeBootstrap,
} from '@osmova/design-system'
import { element, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const allKeys = () => ({
  'app.theme': { variant: 'glass' },
  'ods.theme': { variant: 'zen' },
  'osmova.ds.theme': { variant: 'term' },
  'bastvi.quasar-design-system.theme': { variant: 'one' },
})

test('public constants: eight canonical variants and the storage read order', () => {
  assert.deepEqual([...VARIANTS], ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass'])
  assert.deepEqual([...STORAGE_KEYS], ['ods.theme', 'osmova.ds.theme', 'bastvi.quasar-design-system.theme'])
  assert.equal(DEFAULT_DESIGN_OPTIONS.storageKey, 'ods.theme')
  assert.ok(Object.isFrozen(DEFAULT_DESIGN_OPTIONS))
})

test('readStoredTheme: order, first valid wins, never throws', () => {
  const storage = (entries) => ({ getItem: (key) => entries[key] ?? null })
  const keys = ['app.theme', ...STORAGE_KEYS]
  const raw = Object.fromEntries(Object.entries(allKeys()).map(([key, value]) => [key, JSON.stringify(value)]))
  assert.deepEqual(readStoredTheme(storage(raw), keys), { variant: 'glass' })
  delete raw['app.theme']
  assert.deepEqual(readStoredTheme(storage(raw), keys), { variant: 'zen' })
  raw['ods.theme'] = '{'
  assert.deepEqual(readStoredTheme(storage(raw), keys), { variant: 'term' })
  assert.equal(readStoredTheme(null, keys), null)
  assert.equal(readStoredTheme({ getItem() { throw new Error('denied') } }, keys), null)
  const flaky = { getItem: (key) => { if (key === 'app.theme') throw new Error('denied'); return raw[key] ?? null } }
  assert.deepEqual(readStoredTheme(flaky, keys), { variant: 'term' })
})

test('resolveTheme is pure and normalizes configuration and legacy variants', () => {
  const input = { stored: { variant: 'mobile' }, prefersDark: true, options: { mode: 'bogus', variant: 'terminal' } }
  const copy = structuredClone(input)
  assert.deepEqual(resolveTheme(input), {
    mode: 'system', scheme: 'dark', prefersDark: true, variant: 'one', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm',
  })
  assert.deepEqual(input, copy)
  assert.equal(resolveTheme({ stored: null, prefersDark: false, options: { variant: 'brand-x' } }).variant, 'brand-x')
  // A record with no valid field is not a record: configuration wins.
  assert.equal(resolveTheme({ stored: { variant: '' }, prefersDark: false, options: { variant: 'zen' } }).variant, 'zen')
  assert.equal(resolveTheme({ stored: { variant: 'ink', mode: 'bogus' }, prefersDark: false, options: { mode: 'dark' } }).mode, 'system')
  assert.equal(resolveTheme({ stored: { mode: null }, prefersDark: false, options: { mode: 'dark' } }).mode, 'dark')
})

test('writes go only to the active key; older records are never touched', () => {
  for (const storageKey of ['app.theme', undefined]) {
    const env = environment({ storage: allKeys() })
    install(env)
    const controller = createDesignController(storageKey ? { storageKey } : {})
    controller.start()
    const before = new Map(env.map)
    controller.set({ variant: 'shadcn', shadcnBaseColor: 'stone' })
    controller.set({ mode: 'dark' })
    const active = storageKey ?? 'ods.theme'
    for (const [key, value] of before) {
      if (key !== active) assert.equal(env.map.get(key), value, key)
    }
    assert.deepEqual(JSON.parse(env.map.get(active)), {
      mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'stone', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm',
    })
    assert.equal(env.map.size, 4)
    uninstall()
  }
})

test('persist:false never reads or writes; throwing storage still switches', () => {
  const env = environment({ storage: { 'ods.theme': { variant: 'zen' } } })
  let reads = 0
  const getItem = env.win.localStorage.getItem
  Object.defineProperty(env.win, 'localStorage', { value: { getItem: (k) => { reads++; return getItem(k) }, setItem: () => { reads += 100 } } })
  install(env)
  const controller = createDesignController({ persist: false })
  controller.start()
  assert.equal(controller.get().variant, 'default')
  controller.set({ variant: 'ink' })
  assert.equal(reads, 0, 'persist:false never touches storage')
  assert.equal(env.map.get('ods.theme'), JSON.stringify({ variant: 'zen' }))
  uninstall()

  for (const setup of [{ throwing: true }, { throwingGetter: true }]) {
    const blocked = environment(setup)
    install(blocked)
    const c = createDesignController()
    c.start()
    assert.equal(c.set({ mode: 'dark', variant: 'one' }).scheme, 'dark')
    assert.equal(blocked.html.attrs.get('data-ods-variant'), 'one')
    uninstall()
  }
})

test('SSR without DOM: get() returns option defaults, start() is a no-op, set() still works', () => {
  assert.equal(typeof globalThis.window, 'undefined')
  assert.equal(typeof globalThis.document, 'undefined')
  const controller = createDesignController({ variant: 'shadcn', shadcnBaseColor: 'slate', mode: 'dark' })
  assert.deepEqual(controller.get(), {
    mode: 'dark', scheme: 'dark', prefersDark: false, variant: 'shadcn', shadcnBaseColor: 'slate', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm',
  })
  const seen = []
  controller.subscribe((state) => seen.push(state.variant))
  controller.start()
  controller.start()
  assert.deepEqual(seen, [])
  assert.equal(controller.set({ variant: 'zen' }).variant, 'zen')
  assert.deepEqual(seen, ['zen'])
  controller.destroy()
  assert.ok(Object.isFrozen(controller.get()))
  assert.equal(createDesignController().get().variant, 'default')
  assert.match(themeBootstrap({ variant: 'ink' }), /^<script>\(function\(\)\{/)
})

test('start() is idempotent; system changes follow only in system mode', () => {
  const env = environment({ prefersDark: false })
  install(env)
  const controller = createDesignController()
  const seen = []
  controller.subscribe((state) => seen.push(state.scheme))
  controller.start()
  controller.start()
  assert.equal(env.listeners.size, 1)
  assert.deepEqual(seen, ['light'])
  env.change(true)
  assert.equal(controller.get().scheme, 'dark')
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
  controller.set({ mode: 'light' })
  env.change(false)
  env.change(true)
  assert.equal(controller.get().scheme, 'light')
  assert.equal(controller.get().prefersDark, true)
  controller.destroy()
  assert.equal(env.listeners.size, 0)
  controller.start()
  assert.equal(env.listeners.size, 1)
  controller.destroy()
  uninstall()

  const unsynced = environment()
  install(unsynced)
  createDesignController({ syncWithSystem: false }).start()
  assert.equal(unsynced.listeners.size, 0)
})

test('destroy() removes only what the runtime wrote', () => {
  const html = element({ lang: 'fr', 'data-author': 'kept', 'data-ods-default-variant': 'shadcn' }, ['author'])
  const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'shadcn' } }, html })
  const pristine = markers(html, { withBoot: true })
  runBootstrap(env, { darkClass: 'dark' })
  install(env)
  const controller = createDesignController({ darkClass: 'dark' })
  controller.start()
  assert.ok(html.classes.has('dark'))
  assert.equal(html.style.colorScheme, 'dark')
  controller.set({ variant: 'ink', inkColor: 'navy' })
  assert.equal(html.attrs.get('data-ods-ink'), 'navy')
  assert.equal(html.attrs.has('data-ods-zen-palette'), false)
  controller.set({ variant: 'zen', zenPalette: 'calm' })
  assert.equal(html.attrs.get('data-ods-zen-palette'), 'calm')
  assert.equal(html.attrs.has('data-ods-ink'), false)
  controller.destroy()
  assert.deepEqual(markers(html, { withBoot: true }), pristine)
  assert.deepEqual([...html.attrs.keys()].sort(), ['data-author', 'data-ods-default-variant', 'lang'])
  assert.deepEqual([...html.classes], ['author'])
  assert.equal(env.listeners.size, 0)

  // An author scheme set after start is kept; a light scheme leaves the class alone.
  const authored = environment({ html: element({}, ['dark']) })
  install(authored)
  const light = createDesignController({ darkClass: 'dark', mode: 'light' })
  light.start()
  authored.html.style.colorScheme = 'only light'
  authored.html.classes.add('dark')
  light.destroy()
  assert.equal(authored.html.style.colorScheme, 'only light')
  assert.ok(authored.html.classes.has('dark'))
})

test('custom and null targets never touch the bootstrap markers on <html>; null writes no DOM', () => {
  const env = environment()
  runBootstrap(env, {})
  const booted = markers(env.html, { withBoot: true })
  install(env)
  const box = element()
  const controller = createDesignController({ target: box })
  controller.start()
  assert.equal(box.attrs.get('data-ods-variant'), 'default')
  controller.destroy()
  assert.equal(box.attrs.size, 0)
  assert.deepEqual(markers(env.html, { withBoot: true }), booted)

  const bare = environment()
  install(bare)
  const detached = createDesignController({ target: null })
  detached.start()
  detached.set({ variant: 'zen' })
  assert.equal(bare.html.attrs.size, 0)
  assert.equal(detached.get().variant, 'zen')
})

test('themeBootstrap escapes options and the nonce', () => {
  const tag = themeBootstrap({ storageKey: '</script><script>alert(1)</script>', nonce: 'a"b&' })
  assert.equal(tag.indexOf('</script>'), tag.length - '</script>'.length)
  assert.ok(tag.startsWith('<script nonce="a&quot;b&amp;">'))
  const env = environment({ storage: { '</script><script>alert(1)</script>': { variant: 'zen' } } })
  runBootstrap(env, { storageKey: '</script><script>alert(1)</script>' })
  assert.equal(env.html.attrs.get('data-ods-variant'), 'zen')
})

test('a failing environment never breaks the page: the bootstrap swallows errors', () => {
  const env = environment()
  env.doc.documentElement = null
  assert.doesNotThrow(() => runBootstrap(env, {}))
})

test('root import pulls no vue (static graph and resolver hook)', () => {
  const root = new URL('../../dist/', import.meta.url)
  const seen = new Set()
  const walk = (url) => {
    if (seen.has(url.href)) return
    seen.add(url.href)
    const source = readFileSync(url, 'utf8')
    for (const match of source.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g)) {
      const specifier = match[1] ?? match[2]
      assert.ok(specifier.startsWith('.'), `bare import ${specifier} in ${url.pathname}`)
      walk(new URL(specifier, url))
    }
  }
  walk(new URL('index.js', root))
  assert.ok(seen.size >= 4)

  const hook = `export async function resolve(specifier, context, next) { if (specifier === 'vue' || specifier.startsWith('vue/') || specifier.startsWith('@vue/')) throw new Error('vue imported'); return next(specifier, context) }`
  const register = `import { register } from 'node:module'; register(${JSON.stringify(`data:text/javascript,${encodeURIComponent(hook)}`)})`
  const run = (entry) => spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(register)}`, '-e', `await import(${JSON.stringify(entry)})`, '--input-type=module'], { cwd: new URL('../..', import.meta.url), encoding: 'utf8' })
  const rootRun = run('@osmova/design-system')
  assert.equal(rootRun.status, 0, rootRun.stderr)
  const vueRun = run('@osmova/design-system/vue')
  assert.notEqual(vueRun.status, 0, 'control: the hook must catch the vue entry')
  assert.match(vueRun.stderr, /vue imported/)
})
