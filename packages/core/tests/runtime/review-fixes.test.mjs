import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { afterEach, test } from 'node:test'
import { build } from 'esbuild'
import { createDesignController, readStoredTheme, STORAGE_KEYS } from '@osmova/design-system'
import { element, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const entry = new URL('../../dist/index.js', import.meta.url).pathname

for (const minify of [false, true]) {
  test(`consumer bundle with keepNames (minify: ${minify}) still yields a self-contained bootstrap`, async () => {
    const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', target: 'es2015', keepNames: true, minify, write: false })
    const mod = await import(`data:text/javascript,${encodeURIComponent(out.outputFiles[0].text)}`)
    const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'zen' } } })
    vm.runInNewContext(mod.themeBootstrapSource({ darkClass: 'dark' }), { window: env.win, document: env.doc })
    assert.equal(env.html.attrs.get('data-ods-variant'), 'zen')
    assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
    assert.ok(env.html.classes.has('dark'))
  })
}

test('dist/bootstrap.js artifact itself runs and reads <html> options', () => {
  const env = environment({ html: element({ 'data-ods-default-variant': 'term', 'data-ods-persist': 'false' }), storage: { 'ods.theme': { variant: 'zen' } } })
  vm.runInNewContext(readFileSync(new URL('../../dist/bootstrap.js', import.meta.url), 'utf8'), { window: env.win, document: env.doc })
  assert.equal(env.html.attrs.get('data-ods-variant'), 'term')
  assert.ok(env.html.attrs.get('data-ods-boot'))
})

test('destroy restores pre-existing author class and color-scheme', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } }, html: element({}, ['dark'], 'dark') })
  install(env)
  const c = createDesignController({ darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.ok(env.html.classes.has('dark'))
  assert.equal(env.html.style.colorScheme, 'dark')
})

test('destroy leaves a marker another integration rewrote after start', () => {
  const env = environment()
  install(env)
  const c = createDesignController()
  c.start()
  env.html.setAttribute('data-ods-variant', 'brand')
  c.destroy()
  assert.equal(env.html.getAttribute('data-ods-variant'), 'brand')
  assert.equal(env.html.getAttribute('data-ods-scheme'), null)
})

test('destroy with target:null never touches bootstrap markers on <html>', () => {
  const env = environment()
  runBootstrap(env, {})
  const before = markers(env.html, { withBoot: true })
  install(env)
  const c = createDesignController({ target: null })
  c.start()
  c.destroy()
  assert.deepEqual(markers(env.html, { withBoot: true }), before)
})

test('destroy after adopting the bootstrap restores the pre-bootstrap page', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'ink' } }, html: element({ lang: 'fr' }, ['author']) })
  const pristine = markers(env.html, { withBoot: true })
  runBootstrap(env, { darkClass: 'dark' })
  install(env)
  const c = createDesignController({ darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.deepEqual(markers(env.html, { withBoot: true }), pristine)
})

test('boot record does not override explicit controller options', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(env, { darkClass: 'dark' })
  install(env)
  const c = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  assert.equal(c.get().scheme, 'light')
  assert.ok(!env.html.classes.has('dark'))
})

test('a different controller darkClass removes the bootstrap class', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(env, { darkClass: 'dark' })
  install(env)
  const c = createDesignController({ darkClass: 'other' })
  c.start()
  assert.deepEqual([...env.html.classes].sort(), ['other'])
  c.set({ mode: 'light' })
  assert.deepEqual([...env.html.classes], [])
})

test('a known field with an invalid value does not mask a valid lower-priority record', () => {
  const raw = { 'ods.theme': '{"mode":{}}', 'osmova.ds.theme': '{"mode":"dark","variant":"ink"}' }
  assert.deepEqual(readStoredTheme({ getItem: (k) => raw[k] ?? null }, [...STORAGE_KEYS]), { mode: 'dark', variant: 'ink' })
  const env = environment({ storage: raw })
  runBootstrap(env, {})
  assert.equal(env.html.attrs.get('data-ods-variant'), 'ink')
  assert.equal(env.html.attrs.get('data-ods-scheme'), 'dark')
})

test('a throwing matchMedia still paints and completes start()', () => {
  const env = environment({ storage: { 'ods.theme': { variant: 'one' } } })
  env.win.matchMedia = () => { throw new Error('blocked') }
  install(env)
  const c = createDesignController()
  const seen = []
  c.subscribe((s) => seen.push(s.variant))
  assert.doesNotThrow(() => c.start())
  assert.equal(env.html.attrs.get('data-ods-variant'), 'one')
  assert.deepEqual(seen, ['one'])
  c.start()
  assert.deepEqual(seen, ['one'])
  c.destroy()
})
