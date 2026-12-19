// Static token scan of the shipped Nuxt UI skins (architecture 4.3): what each skin's classes and
// `.css` read must be manifest tokens, ODS theme keys or the skin layer's own private variables.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ODS_TAILWIND_KEYS } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'

const SKINS = { default: defaultSkin, shadcn: shadcnSkin }
const manifest = new Set(JSON.parse(readFileSync(new URL('../../dist/tokens/manifest.json', import.meta.url), 'utf8')).tokens.map((t) => t.name))
const keys = new Set(Object.values(ODS_TAILWIND_KEYS).flat())
const cssOf = (v) => readFileSync(new URL(`../../nuxt-ui/skins/${v}.css`, import.meta.url), 'utf8')

/** Every class string in a skin's `ui` data, with its path. */
function* strings(value, path) {
  if (typeof value === 'string') yield [path, value]
  else if (Array.isArray(value)) for (const [i, v] of value.entries()) yield* strings(v, `${path}[${i}]`)
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) yield* strings(v, `${path}.${k}`)
}
const classes = (skin) => [...strings(skin.ui, skin.variant)].flatMap(([path, s]) => s.split(/\s+/).filter(Boolean).map((c) => [path, c]))
const defined = (text) => new Set([...text.matchAll(/(--_ods-[\w-]+)\s*:/g)].map((m) => m[1]))
const reads = (text) => [...text.matchAll(/var\((--_?ods-[\w-]+)/g)].map((m) => m[1])

test('each skin is the variant its file is named for, and ships its .css', () => {
  for (const [name, skin] of Object.entries(SKINS)) {
    assert.equal(skin.variant, name)
    assert.match(cssOf(name), new RegExp(`@source "\\.\\./\\.\\./dist/nuxt-ui/skins/${name}\\.js";`))
    assert.match(cssOf(name), new RegExp(`:where\\(\\[data-ods-variant=${name}\\]\\)`))
  }
})

test('every var(--ods-*) a skin reads, in its classes or its .css, is a manifest token', () => {
  for (const [name, skin] of Object.entries(SKINS)) {
    const read = [...classes(skin).flatMap(([, c]) => reads(c)), ...reads(cssOf(name))].filter((v) => v.startsWith('--ods-'))
    for (const v of read) assert.ok(manifest.has(v), `${name} reads ${v}, which is not a manifest token`)
  }
})

test('private variables are the skin layer\'s own --_ods-nx-* names, set by a skin and read by one', () => {
  const css = Object.keys(SKINS).flatMap((v) => [...defined(cssOf(v))])
  // Role bindings (roles.ts) are set by arbitrary-property classes on the part.
  const bound = Object.values(SKINS).flatMap((s) => classes(s).flatMap(([, c]) => [...c.matchAll(/^\[(--_ods-[\w-]+):/g)].map((m) => m[1])))
  const all = [...css, ...bound]
  for (const v of all) assert.match(v, /^--_ods-nx-[a-z]+-[\w-]+$/, `${v} is not a --_ods-nx-<component>-<property> name`)
  const read = new Set([
    ...Object.values(SKINS).flatMap((s) => classes(s).flatMap(([, c]) => reads(c))),
    ...Object.keys(SKINS).flatMap((v) => reads(cssOf(v))),
  ].filter((v) => v.startsWith('--_ods-')))
  for (const v of read) assert.ok(all.includes(v), `${v} is read but no skin sets it`)
  for (const v of all) assert.ok(read.has(v), `${v} is set but nothing reads it`)
})

test('ODS utility names in skin classes are registered theme keys', () => {
  for (const skin of Object.values(SKINS)) {
    for (const [path, c] of classes(skin)) {
      const utility = c.split(':').pop().replace(/^!/, '')
      const key = /-(ods-[a-z0-9-]+)$/.exec(utility)?.[1]
      if (key) assert.ok(keys.has(key), `${path}: ${c} uses ${key}, which is not an ODS theme key`)
    }
  }
})

test('structural deltas only use the skin\'s own variant prefix (or ods-dark)', () => {
  for (const [name, skin] of Object.entries(SKINS)) {
    for (const [path, c] of classes(skin)) {
      for (const prefix of c.matchAll(/(?:^|:)(ods-[a-z]+):/g)) {
        assert.ok([`ods-${name}`, 'ods-dark'].includes(prefix[1]), `${path}: ${c} is prefixed for another variant`)
      }
    }
  }
})
