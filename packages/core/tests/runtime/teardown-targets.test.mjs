import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createDesignController } from '@osmova/design-system'
import { domElement, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

test('destroying an older, non-painting owner keeps a later author inline style', () => {
  const html = domElement()
  install(environment({ html }))
  const older = createDesignController({ mode: 'light', persist: false })
  const newer = createDesignController({ mode: 'light', persist: false })
  older.start()
  newer.start()
  html.style.setProperty('color-scheme', 'only light', 'important')
  older.destroy()
  assert.equal(html.getAttribute('style'), 'color-scheme: only light !important;')
  newer.destroy()
  assert.equal(html.getAttribute('style'), 'color-scheme: only light !important;')
})

test('an explicit root of another document uses that document\'s boot record and baseline', () => {
  const host = environment()
  const frame = environment({ storage: { 'ods.theme': { mode: 'dark' } } })
  frame.html.ownerDocument = frame.doc
  runBootstrap(frame, { darkClass: 'dark' })
  install(host)
  const c = createDesignController({ target: frame.html, mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  c.destroy()
  assert.deepEqual(markers(frame.html, { withBoot: true }), { attrs: {}, classes: [], colorScheme: '' })
  assert.deepEqual(markers(host.html, { withBoot: true }), { attrs: {}, classes: [], colorScheme: '' })
})

test('an empty class attribute added by the app after start is kept on destroy', () => {
  const html = domElement()
  install(environment({ html }))
  const c = createDesignController({ mode: 'light', persist: false, darkClass: 'dark' })
  c.start()
  html.setAttribute('class', '')
  c.destroy()
  assert.equal(html.getAttribute('class'), '')
})
