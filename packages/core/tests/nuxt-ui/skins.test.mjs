// Static token scan of the shipped Nuxt UI skins (architecture 4.3): what each skin's classes and
// `.css` read must be manifest tokens, ODS theme keys or the skin layer's own private variables.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { ODS_TAILWIND_KEYS } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'
import { ROLE } from '../../dist/nuxt-ui/skins/roles.js'
import * as SHARED from '../../dist/nuxt-ui/skins/shared.js'

const SKINS = { default: defaultSkin, shadcn: shadcnSkin, zen: zenSkin }
const manifest = new Set(JSON.parse(readFileSync(new URL('../../dist/tokens/manifest.json', import.meta.url), 'utf8')).tokens.map((t) => t.name))
const keys = new Set(Object.values(ODS_TAILWIND_KEYS).flat())
// Private names a skin's classes read that its CSS leaves unset on purpose: the class fallback (Nuxt UI's
// value) is that variant's design.
const FALLBACK_BY_DESIGN = {
  // shadcn draws a read-only field like an editable one (Nuxt UI's 1px ring, no dashed border).
  shadcn: ['--_ods-nx-field-readonly-ring', '--_ods-nx-field-readonly-border', '--_ods-nx-field-readonly-style', '--_ods-nx-field-readonly-stroke'],
}
const cssOf = (v) => readFileSync(new URL(`../../nuxt-ui/skins/${v}.css`, import.meta.url), 'utf8')

/** Every class string in a skin's `ui` data, with its path. */
function* strings(value, path) {
  if (typeof value === 'string') yield [path, value]
  else if (Array.isArray(value)) for (const [i, v] of value.entries()) yield* strings(v, `${path}[${i}]`)
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) yield* strings(v, `${path}.${k}`)
}
const classes = (skin) => [...strings(skin.ui, skin.variant)].flatMap(([path, s]) => s.split(/\s+/).filter(Boolean).map((c) => [path, c]))
const tokens = (s) => s.split(/\s+/).filter(Boolean)
const defined = (text) => new Set([...text.matchAll(/(--_ods-[\w-]+)\s*:/g)].map((m) => m[1]))
// After `var(`: spaces, line breaks, comments, or `_` (a space in a Tailwind class) may precede the name;
// Tailwind v4's shorthand `utility-(--x)` / `utility-(type:--x)` reads it too.
const reads = (text) => [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:var\([\s_]*|-\((?:[a-z-]+:)?)(--_?ods-[\w-]+)/g)].map((m) => m[1])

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

test('private variables: skin CSS sets only --_ods-nx-* names, roles.ts binds --_ods-nx-role-*', () => {
  const css = Object.keys(SKINS).flatMap((v) => [...defined(cssOf(v))])
  const roleTokens = new Set(Object.values(ROLE).flatMap(tokens))
  const bound = Object.values(SKINS).flatMap((s) => classes(s).flatMap(([path, c]) => {
    const name = /^\[(--_?ods-[\w-]+):/.exec(c)?.[1]
    if (name) assert.ok(roleTokens.has(c), `${path}: ${c} sets ${name} outside roles.ts`)
    return name ? [name] : []
  }))
  for (const v of css) assert.match(v, /^--_ods-nx-[a-z]+-[\w-]+$/, `${v} is not a --_ods-nx-<component>-<property> name`)
  for (const v of bound) assert.match(v, /^--_ods-nx-role-[a-z]+$/, `${v} is not a role binding`)
  // A variant's private tokens (zen's relief) may be read by that variant's skin CSS only, and must exist in its stylesheet.
  const ownPrivate = new Set(Object.keys(SKINS).flatMap((v) => {
    const emitted = defined(readFileSync(new URL(`../../dist/css/variants/${v}.css`, import.meta.url), 'utf8'))
    return reads(cssOf(v)).filter((r) => r.startsWith(`--_ods-${v}-`) && emitted.has(r))
  }))
  const all = [...css, ...bound]
  const read = new Set([
    ...Object.values(SKINS).flatMap((s) => classes(s).flatMap(([, c]) => reads(c))),
    ...Object.keys(SKINS).flatMap((v) => reads(cssOf(v))),
  ].filter((v) => v.startsWith('--_ods-')))
  for (const v of [...read].filter((v) => !ownPrivate.has(v))) {
    assert.match(v, /^--_ods-nx-/, `a skin reads ${v}: only --_ods-nx-* private names are allowed`)
    assert.ok(all.includes(v), `${v} is read but no skin sets it`)
  }
  for (const v of all) assert.ok(read.has(v), `${v} is set but nothing reads it`)
  // Per skin: what its classes read is set by its own CSS (or roles.ts), unless the Nuxt UI fallback
  // in the class is the intended value for that variant, declared here.
  for (const [name, skin] of Object.entries(SKINS)) {
    const own = new Set([...defined(cssOf(name)), ...bound])
    const unset = [...new Set(classes(skin).flatMap(([, c]) => reads(c)))].filter((v) => v.startsWith('--_ods-nx-') && !own.has(v))
    assert.deepEqual(unset.sort(), [...(FALLBACK_BY_DESIGN[name] ?? [])].sort(), `${name} reads private names its CSS does not set`)
  }
  // The skin CSS reads only the role bindings among private names; the rest is read by classes.
  for (const v of Object.keys(SKINS)) {
    for (const r of reads(cssOf(v)).filter((r) => r.startsWith('--_ods-') && !(r.startsWith(`--_ods-${v}-`) && ownPrivate.has(r)))) assert.match(r, /^--_ods-nx-role-/, `${v}.css reads ${r}`)
  }
})

test('no other shipped file sets or reads a --_ods-nx-* name', () => {
  const skinFiles = /(?:^|\/)nuxt-ui\/skins\//
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const files = ['dist', 'nuxt-ui', 'scss'].flatMap((d) => walk(join(root, d))).filter((f) => /\.(css|scss|js|mjs)$/.test(f))
  assert.ok(files.length > 0)
  for (const f of files) {
    const rel = f.slice(root.length)
    if (skinFiles.test(rel)) continue
    assert.doesNotMatch(readFileSync(f, 'utf8'), /--_ods-nx-/, `${rel} uses a private skin variable`)
  }
})

test('a property the shared strings cover is spelled with them in every skin (shared.ts, roles.ts)', () => {
  const sharedTokens = new Set(Object.values(SHARED).flatMap(tokens))
  const owned = new Set([...sharedTokens].flatMap((c) => reads(c).filter((v) => v.startsWith('--_ods-nx-')).slice(0, 1)))
  assert.ok(owned.size > 0)
  for (const skin of Object.values(SKINS)) {
    for (const [path, c] of classes(skin)) {
      const first = reads(c).find((v) => v.startsWith('--_ods-nx-'))
      if (first && owned.has(first)) assert.ok(sharedTokens.has(c), `${path}: ${c} re-spells a shared property (${first}); use shared.ts`)
    }
  }
  // The default skin is built from them: every shared class appears in it.
  const used = new Set(classes(SKINS.default).map(([, c]) => c))
  for (const c of sharedTokens) assert.ok(used.has(c), `shared class ${c} is unused by the default skin`)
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

test('--ods-button-elevated-shadow-hover resolves to a shadow or none in every stylesheet', () => {
  const variants = new URL('../../dist/css/variants/', import.meta.url)
  const files = [new URL('../../dist/css/tokens.css', import.meta.url), ...readdirSync(variants).map((file) => new URL(file, variants))]
  for (const file of files) {
    const values = [...readFileSync(file, 'utf8').matchAll(/--ods-button-elevated-shadow-hover:\s*([^;}]+)/g)].map((m) => m[1].trim())
    assert.ok(values.length > 0, file.pathname)
    for (const value of values) assert.match(value, /^(none|0 0 .*rgba\(.*\))$/, file.pathname)
  }
})

test('escape-hatch cap: at most 2 variant-prefixed (structural) classes per component and skin', () => {
  for (const [name, skin] of Object.entries(SKINS)) {
    for (const [component, config] of Object.entries(skin.ui)) {
      const prefixed = new Set(classes({ variant: name, ui: { [component]: config } }).map(([, c]) => c).filter((c) => /(?:^|:)ods-[a-z]+:/.test(c)))
      assert.ok(prefixed.size <= 2, `${name}.${component}: ${prefixed.size} prefixed classes (${[...prefixed].join(' ')})`)
    }
  }
})

test('the reads scanner sees names after spaces, class underscores, comments and line breaks', () => {
  const text = 'a: var( --ods-a); b: var(/* x */--ods-b); c: var(\n  --_ods-nx-c); bg-[color:var(_--ods-d)]'
  assert.deepEqual(reads(text), ['--ods-a', '--ods-b', '--_ods-nx-c', '--ods-d'])
  // Tailwind v4 shorthand: bg-(--x) and bg-(color:--x) read var(--x).
  assert.deepEqual(reads('bg-(--ods-e) text-(color:--_ods-nx-f) hover:p-(--ods-g)'), ['--ods-e', '--_ods-nx-f', '--ods-g'])
})
