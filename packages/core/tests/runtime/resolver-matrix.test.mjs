import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createDesignController } from '@osmova/design-system'
import { attributeOptions, element, environment, install, markers, runBootstrap, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

const record = (state) => ({
  mode: state.mode, variant: state.variant, shadcnBaseColor: state.shadcnBaseColor, shadcnAccent: state.shadcnAccent, inkColor: state.inkColor, zenPalette: state.zenPalette,
})

const cases = [
  {
    name: 'saved dark + palette',
    storage: { 'ods.theme': { mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'slate', shadcnAccent: 'blue' } },
    expect: { mode: 'dark', scheme: 'dark', variant: 'shadcn', shadcnBaseColor: 'slate', shadcnAccent: 'blue' },
    markers: { 'data-ods-variant': 'shadcn', 'data-ods-scheme': 'dark', 'data-ods-shadcn-base-color': 'slate', 'data-ods-shadcn-accent': 'blue' },
  },
  {
    name: 'explicit light on dark OS (stored)',
    prefersDark: true,
    storage: { 'ods.theme': { mode: 'light' } },
    expect: { mode: 'light', scheme: 'light', prefersDark: true, variant: 'default' },
  },
  {
    name: 'explicit light on dark OS (configured)',
    prefersDark: true,
    options: { mode: 'light', darkClass: 'dark' },
    expect: { mode: 'light', scheme: 'light', prefersDark: true },
    classes: [],
  },
  {
    name: 'legacy-only key (0.x record, legacy alias)',
    storage: { 'bastvi.quasar-design-system.theme': { mode: 'dark', variant: 'fluent', shadcnBaseColor: 'zinc' } },
    expect: { mode: 'dark', scheme: 'dark', variant: 'win', shadcnBaseColor: 'zinc' },
  },
  {
    name: 'preview key only',
    storage: { 'osmova.ds.theme': { variant: 'ink', inkColor: 'navy' } },
    expect: { mode: 'system', scheme: 'light', variant: 'ink', inkColor: 'navy' },
    markers: { 'data-ods-variant': 'ink', 'data-ods-scheme': 'light', 'data-ods-ink': 'navy' },
  },
  {
    name: 'both keys: newest record wins whole, older ignored',
    storage: { 'ods.theme': { variant: 'zen' }, 'bastvi.quasar-design-system.theme': { mode: 'dark', variant: 'one' } },
    expect: { mode: 'system', scheme: 'light', variant: 'zen' },
  },
  {
    name: 'preview + legacy keys: preview wins',
    storage: { 'osmova.ds.theme': { variant: 'term' }, 'bastvi.quasar-design-system.theme': { variant: 'one' } },
    expect: { variant: 'term' },
  },
  {
    name: 'custom storageKey is read first',
    options: { storageKey: 'app.theme' },
    storage: { 'app.theme': { variant: 'glass' }, 'ods.theme': { variant: 'zen' } },
    expect: { variant: 'glass' },
  },
  {
    name: 'malformed record skipped (invalid JSON)',
    storage: { 'ods.theme': '{not json', 'osmova.ds.theme': { variant: 'term', mode: 'dark' } },
    expect: { variant: 'term', mode: 'dark', scheme: 'dark' },
  },
  {
    name: 'malformed record skipped (array, null, no known field)',
    storage: { 'ods.theme': '[1]', 'osmova.ds.theme': 'null', 'bastvi.quasar-design-system.theme': { foo: 1 } },
    options: { variant: 'one' },
    expect: { variant: 'one', mode: 'system' },
  },
  {
    name: 'storage getItem throwing: options + system preference',
    throwing: true,
    prefersDark: true,
    storage: { 'ods.theme': { mode: 'light' } },
    options: { variant: 'one' },
    expect: { mode: 'system', scheme: 'dark', variant: 'one' },
  },
  {
    name: 'storage access throwing (SecurityError getter)',
    throwingGetter: true,
    prefersDark: true,
    options: { mode: 'light' },
    expect: { mode: 'light', scheme: 'light' },
  },
  {
    name: 'persist:false ignores every stored record',
    prefersDark: true,
    options: { persist: false },
    storage: { 'ods.theme': { mode: 'light', variant: 'zen' } },
    expect: { mode: 'system', scheme: 'dark', variant: 'default' },
  },
  {
    name: 'missing palette keeps the configured one',
    options: { shadcnBaseColor: 'zinc', inkColor: 'black', shadcnAccent: 'blue' },
    storage: { 'ods.theme': { variant: 'shadcn', mode: 'dark' } },
    expect: { variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'blue', inkColor: 'black' },
  },
  {
    name: 'present invalid stored palette normalizes to the default',
    options: { shadcnBaseColor: 'zinc' },
    storage: { 'ods.theme': { variant: 'shadcn', shadcnBaseColor: 'purple', inkColor: 'red' } },
    expect: { shadcnBaseColor: 'neutral', inkColor: 'charcoal' },
  },
  {
    name: 'a stored zen palette alone is a record, and its marker shows on zen only',
    options: { variant: 'zen' },
    storage: { 'ods.theme': { zenPalette: 'calm' } },
    expect: { variant: 'zen', zenPalette: 'calm' },
    markers: { 'data-ods-variant': 'zen', 'data-ods-scheme': 'light', 'data-ods-zen-palette': 'calm' },
  },
  {
    name: 'an unknown zen palette normalizes to the default',
    options: { variant: 'zen', zenPalette: 'sepia' },
    storage: { 'ods.theme': { variant: 'zen', zenPalette: 'forest' } },
    expect: { variant: 'zen', zenPalette: 'calm' },
  },
  {
    name: 'darkClass follows the stored dark scheme',
    options: { darkClass: 'dark' },
    storage: { 'ods.theme': { mode: 'dark' } },
    expect: { scheme: 'dark' },
    classes: ['dark'],
  },
  {
    name: 'nothing stored on a dark OS',
    prefersDark: true,
    expect: { mode: 'system', scheme: 'dark', variant: 'default', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' },
  },
]

for (const c of cases) {
  test(`resolver matrix: ${c.name}`, () => {
    const setup = { storage: c.storage, prefersDark: c.prefersDark, throwing: c.throwing, throwingGetter: c.throwingGetter }
    const options = c.options ?? {}

    const booted = environment(setup)
    runBootstrap(booted, options)

    const external = environment({ ...setup, html: element(attributeOptions(options)) })
    runBootstrap(external, null)

    const controlled = environment(setup)
    install(controlled)
    const controller = createDesignController(options)
    controller.start()
    const state = controller.get()
    uninstall()

    // Bootstrap result == controller result, for the inline and the attribute-driven bootstrap.
    assert.ok(booted.html.getAttribute('data-ods-boot') && external.html.getAttribute('data-ods-boot'))
    assert.deepEqual(markers(booted.html), markers(controlled.html))
    assert.deepEqual(markers(external.html), markers(controlled.html))
    assert.equal(booted.html.attrs.get('data-ods-scheme'), state.scheme)
    assert.equal(controlled.html.style.colorScheme, state.scheme)

    for (const [key, value] of Object.entries(c.expect)) assert.equal(state[key], value, key)
    if (c.markers) assert.deepEqual(markers(controlled.html).attrs, c.markers)
    if (c.classes) assert.deepEqual(markers(controlled.html).classes, c.classes)

    // A controller started after the bootstrap resolves the same state and changes no marker.
    install(booted)
    const seeded = createDesignController(options)
    const before = markers(booted.html)
    seeded.start()
    assert.deepEqual(record(seeded.get()), record(state))
    assert.deepEqual(markers(booted.html), before)
    uninstall()

    // Reading is non-destructive: every stored record, malformed ones included, is still there.
    const initial = Object.entries(c.storage ?? {}).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)])
    for (const env of [booted, external, controlled]) assert.deepEqual([...env.map], initial)
  })
}
