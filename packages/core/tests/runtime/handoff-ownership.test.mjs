import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createDesignController } from '@osmova/design-system'
import { domElement, element, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

test('one marker edited after the bootstrap keeps the baseline of the others', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark' } }, html: element({ lang: 'fr' }, ['author']) })
  runBootstrap(env, { darkClass: 'dark' })
  env.html.setAttribute('data-ods-variant', 'zen')
  install(env)
  const c = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.deepEqual(markers(env.html, { withBoot: true }), { attrs: { 'data-ods-variant': 'zen' }, classes: ['author'], colorScheme: '' })

  const other = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(other, { darkClass: 'dark' })
  other.html.setAttribute('data-ods-variant', 'zen')
  install(other)
  const d = createDesignController({ mode: 'light', persist: false, darkClass: 'theme-dark' })
  d.start()
  assert.deepEqual([...other.html.classes], [], 'the bootstrap class is reverted while the controller runs')
  d.destroy()
  assert.deepEqual(markers(other.html), { attrs: { 'data-ods-variant': 'zen' }, classes: [], colorScheme: '' })
})

test('an edited scheme stays author-owned while unedited markers keep the pre-bootstrap baseline', () => {
  const env = environment({ storage: { 'ods.theme': { mode: 'dark', variant: 'ink' } } })
  runBootstrap(env, { darkClass: 'dark' })
  env.html.style.colorScheme = 'only dark'
  install(env)
  const c = createDesignController({ mode: 'light', variant: 'zen', persist: false, darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.deepEqual(markers(env.html, { withBoot: true }), { attrs: {}, classes: [], colorScheme: 'only dark' })
})

test('only the most recent live owner of a target paints on a system change', () => {
  const env = environment()
  install(env)
  const follower = createDesignController({ persist: false, darkClass: 'dark' })
  const fixed = createDesignController({ mode: 'light', syncWithSystem: false, persist: false, darkClass: 'dark' })
  follower.start()
  fixed.start()
  env.change(true)
  assert.equal(follower.get().scheme, 'dark')
  assert.equal(env.html.getAttribute('data-ods-scheme'), 'light')
  assert.deepEqual([...env.html.classes], [])
  follower.set({ variant: 'ink' })
  assert.equal(env.html.getAttribute('data-ods-variant'), 'default')
  fixed.destroy()
  assert.equal(env.html.getAttribute('data-ods-scheme'), 'dark')
  assert.equal(env.html.getAttribute('data-ods-variant'), 'ink')
  assert.deepEqual([...env.html.classes], ['dark'])
  follower.destroy()
  assert.deepEqual(markers(env.html), { attrs: {}, classes: [], colorScheme: '' })
})

test('a subscriber that unsubscribes, destroys and restarts during start() leaves one listener', () => {
  const env = environment()
  install(env)
  const c = createDesignController()
  const off = c.subscribe(() => { off(); c.destroy(); c.start() })
  c.start()
  assert.equal(env.listeners.size, 1)
  c.destroy()
  assert.equal(env.listeners.size, 0)
})

test('!important added to the bootstrap scheme before start survives destroy', () => {
  const html = domElement()
  const env = environment({ html, storage: { 'ods.theme': { mode: 'dark' } } })
  runBootstrap(env, {})
  html.style.setProperty('color-scheme', 'dark', 'important')
  install(env)
  const c = createDesignController({ mode: 'light', persist: false })
  c.start()
  c.destroy()
  assert.equal(html.getAttribute('style'), 'color-scheme: dark !important;')
})

test('!important added to the scheme after start survives destroy', () => {
  const html = domElement()
  install(environment({ html }))
  const c = createDesignController({ mode: 'light', persist: false })
  c.start()
  html.style.setProperty('color-scheme', 'light', 'important')
  c.destroy()
  assert.equal(html.getAttribute('style'), 'color-scheme: light !important;')
})

test('a target without class or style attributes gets neither back after light, dark, light, destroy', () => {
  const html = domElement({ lang: 'fr' })
  install(environment({ html }))
  const c = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  c.set({ mode: 'dark' })
  assert.equal(html.getAttribute('class'), 'dark')
  c.set({ mode: 'light' })
  c.destroy()
  assert.deepEqual([...html.attrs], [['lang', 'fr']])
})

test('an explicit empty class attribute is kept through the same cycle', () => {
  const html = domElement({ class: '' })
  install(environment({ html }))
  const c = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  c.set({ mode: 'dark' })
  c.set({ mode: 'light' })
  c.destroy()
  assert.equal(html.getAttribute('class'), '')
})
