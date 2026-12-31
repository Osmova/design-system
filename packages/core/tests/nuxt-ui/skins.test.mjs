// Static token scan of the shipped Nuxt UI skins (architecture 4.3): what each skin's classes and
// `.css` read must be manifest tokens, ODS theme keys or the skin layer's own private variables.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { ODS_TAILWIND_KEYS, mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { inkSkin } from '@osmova/design-system/nuxt-ui/skins/ink'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'
import { ROLE } from '../../dist/nuxt-ui/skins/roles.js'
import * as SHARED from '../../dist/nuxt-ui/skins/shared.js'

const SKINS = { default: defaultSkin, ink: inkSkin, shadcn: shadcnSkin, zen: zenSkin }
const manifest = new Set(JSON.parse(readFileSync(new URL('../../dist/tokens/manifest.json', import.meta.url), 'utf8')).tokens.map((t) => t.name))
const keys = new Set(Object.values(ODS_TAILWIND_KEYS).flat())
// Private names a skin's classes read that its CSS leaves unset on purpose: the class fallback (Nuxt UI's
// value) is that variant's design.
const FALLBACK_BY_DESIGN = {
  // ink underlines a link with the pen, not with a text decoration.
  ink: ['--_ods-nx-button-link-line'],
  // shadcn draws a read-only field like an editable one (Nuxt UI's 1px ring, no dashed border).
  shadcn: ['--_ods-nx-field-readonly-ring', '--_ods-nx-field-readonly-border', '--_ods-nx-field-readonly-style', '--_ods-nx-field-readonly-stroke'],
}
const cssOf = (v) => readFileSync(new URL(`../../nuxt-ui/skins/${v}.css`, import.meta.url), 'utf8')

const inkPen = readFileSync(new URL('../../nuxt-ui/skins/ink-pen.css', import.meta.url), 'utf8')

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

test('every class of a skin is written out in a file Tailwind scans', () => {
  const dir = new URL('../../dist/nuxt-ui/skins/', import.meta.url)
  const text = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n')
  const written = new Set(text.split(/[\s'"`]+/))
  for (const skin of Object.values(SKINS)) {
    assert.deepEqual([...new Set(classes(skin).map(([, c]) => c))].filter((c) => !written.has(c)), [], `${skin.variant}: composed classes, which Tailwind never generates`)
  }
})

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
  const nativeCheckbox = cssOf('checkbox')
  const css = [...Object.keys(SKINS).flatMap((v) => [...defined(cssOf(v))]), ...defined(nativeCheckbox)]
  const roleTokens = new Set(Object.values(ROLE).flatMap(tokens))
  const bound = Object.values(SKINS).flatMap((s) => classes(s).flatMap(([path, c]) => {
    const name = /^\[(--_?ods-[\w-]+):/.exec(c)?.[1]
    if (name) assert.ok(roleTokens.has(c), `${path}: ${c} sets ${name} outside roles.ts`)
    return name ? [name] : []
  }))
  for (const v of css) assert.match(v, /^--_ods-nx-[a-z]+-[\w-]+$/, `${v} is not a --_ods-nx-<component>-<property> name`)
  for (const v of bound) assert.match(v, /^--_ods-nx-role-[a-z]+$/, `${v} is not a role binding`)
  // A variant's private tokens (zen's relief, ink's drawings) may be read by that variant's skin CSS only, and must exist in its stylesheet.
  const ownPrivate = new Set(Object.keys(SKINS).flatMap((v) => {
    const emitted = defined(readFileSync(new URL(`../../dist/css/variants/${v}.css`, import.meta.url), 'utf8') + (v === 'ink' ? inkPen : ''))
    return reads(cssOf(v)).filter((r) => r.startsWith(`--_ods-${v}-`) && emitted.has(r))
  }))
  const all = [...css, ...bound]
  const read = new Set([
    ...Object.values(SKINS).flatMap((s) => classes(s).flatMap(([, c]) => reads(c))),
    ...Object.keys(SKINS).flatMap((v) => reads(cssOf(v))),
    ...reads(nativeCheckbox),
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
  // Deliberate local aliases: the alert's inverted colour, Zen checkbox parity, and a card's counter-moving link.
  const alert = ['--_ods-nx-alert-on', '--_ods-nx-alert-close-color']
  const aliases = {
    ink: alert,
    zen: [...alert, '--_ods-nx-action-wash', '--_ods-nx-check-radius', '--_ods-nx-check-selected-edge', '--_ods-nx-check-depth', '--_ods-nx-tile-shift', '--_ods-nx-card-rise', '--_ods-nx-button-press-shift', '--_ods-nx-button-neutral-fill'],
  }
  for (const v of Object.keys(SKINS)) {
    const local = defined(cssOf(v))
    for (const r of reads(cssOf(v)).filter((r) => r.startsWith('--_ods-'))) {
      if ((r.startsWith(`--_ods-${v}-`) && ownPrivate.has(r)) || (aliases[v]?.includes(r) && local.has(r))) continue
      assert.match(r, /^--_ods-nx-role-/, `${v}.css reads ${r}`)
    }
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
  const all = (values) => [...strings(values, '')].flatMap(([, s]) => tokens(s))
  const sharedTokens = new Set(all(SHARED))
  const owned = new Set([...sharedTokens].flatMap((c) => reads(c).filter((v) => v.startsWith('--_ods-nx-')).slice(0, 1)))
  assert.ok(owned.size > 0)
  for (const skin of Object.values(SKINS)) {
    for (const [path, c] of classes(skin)) {
      const first = reads(c).find((v) => v.startsWith('--_ods-nx-'))
      if (first && owned.has(first)) assert.ok(sharedTokens.has(c), `${path}: ${c} re-spells a shared property (${first}); use shared.ts`)
    }
  }
  // The default skin uses the shared classes except for controls and popup motion only ink and zen style.
  const used = new Set(classes(SKINS.default).map(([, c]) => c))
  const rows = new Set(all([SHARED.AREA_SIZES, SHARED.ITEM_STATES, SHARED.MARK, SHARED.PLAIN, SHARED.PLAIN_DARK, SHARED.PLAIN_HOVER, SHARED.COMBO, SHARED.COMBO_TRIGGER, SHARED.CHOICE_EDGE, SHARED.TAG_INPUT, SHARED.TAG_SIZES, SHARED.CLOSE, SHARED.NOTE_CLOSE, SHARED.FLOAT, SHARED.PANEL]))
  for (const c of sharedTokens) assert.ok(used.has(c) || rows.has(c), `shared class ${c} is unused by the default skin`)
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

test('ink: the generated drawings are up to date, take the token colours and are all used', () => {
  // The generator lives with the Quasar variant, which draws with the same shapes.
  execFileSync(process.execPath, [fileURLToPath(new URL('../../../quasar/scripts/gen-ink-pen.mjs', import.meta.url)), '--check'], { stdio: 'pipe' })
  assert.match(cssOf('ink'), /@import "\.\/ink-pen\.css";/)
  // Bundlers rewrite a reference found inside a data URI.
  assert.doesNotMatch(inkPen, /url\((?!"data:)/)
  const { inks } = JSON.parse(readFileSync(new URL('../../tokens/variants/ink.tokens.json', import.meta.url), 'utf8')).ink
  const block = (selector) => inkPen.split('\n  :where(').filter((b) => b.startsWith(`${selector})`)).join('')
  for (const [name, schemes] of Object.entries(inks)) {
    for (const scheme of ['light', 'dark']) {
      const colors = schemes[scheme]
      const css = block(`[data-ods-variant=ink]${name === 'charcoal' ? '' : `[data-ods-ink=${name}]`}${scheme === 'dark' ? '[data-ods-scheme=dark]' : ''}`)
      for (const drawing of ['frame', 'frame-bold', 'sheet']) {
        assert.ok(css.includes(`--_ods-ink-${drawing}: url("data:image/svg+xml,%3Csvg fill='${colors.ink.$value.replace('#', '%23')}'`), `${name} ${scheme} ${drawing}`)
      }
      // One red for every ink.
      assert.equal(colors.danger.$value, inks.charcoal[scheme].danger.$value)
    }
  }
  const used = new Set(reads(cssOf('ink')))
  for (const v of defined(inkPen)) assert.ok(used.has(v), `${v} is drawn but unused`)
})

test('ink: no color-mix() takes two colours that are not plain, which crashes WebKit', () => {
  const css = cssOf('ink')
  for (const [mix] of css.matchAll(/color-mix\((?:[^()]|\([^()]*\))*\)/g)) {
    assert.doesNotMatch(mix.slice(9), /color-mix|currentcolor/i, mix)
    for (const name of reads(mix)) assert.match(name, /^--(ods-surface-[01]|ods-stroke-strong|_ods-nx-role-(fill|on)|_ods-ink-(wash-strong|press|red-wash|red-strong))$/, `${mix}: check that ${name} is a plain colour in ink`)
  }
})

test('ink merges with zen, alone or with every skin, and leaves the classes of each one in place', () => {
  const words = (ui) => new Set([...strings(ui, 'ui')].flatMap(([, s]) => tokens(s)))
  for (const skins of [[zenSkin, inkSkin], [inkSkin, zenSkin], Object.values(SKINS)]) {
    const merged = words(mergeSkins(skins))
    for (const skin of skins) for (const [path, c] of classes(skin)) assert.ok(merged.has(c), `${path}: ${c}`)
  }
  assert.deepEqual(JSON.stringify(mergeSkins([zenSkin, inkSkin])), JSON.stringify(mergeSkins([inkSkin, zenSkin])))
})

test('ink-only classes fall back to a value that draws nothing in another variant', () => {
  const others = new Set(Object.values(SKINS).filter((s) => s !== inkSkin).flatMap((s) => classes(s).map(([, c]) => c)))
  for (const [path, c] of classes(inkSkin)) {
    if (others.has(c) || !/content-\[|\[(?:mask|border-image|position|overflow)/.test(c)) continue
    assert.match(c, /(?:,none|,static|,hidden)\)\]!?$|^focus-visible:before:\[mask:none\]$/, `${path}: ${c}`)
  }
})

test('zen and ink: a class only one of them has reads no name the other sets', () => {
  // Under the other variant it would paint there what that variant alone does not. These paint nothing in ink:
  // a transparent fill, a link's fill (ink.css clears it) and the colour of a border without width. A field keeps its shadow.
  // The last three fall back to the value ink gives the same part without them.
  const HARMLESS = /button-outline-fill,transparent|action-(wash|down),transparent|button-neutral-stroke,currentColor|field-(lift|focus),var|combo-lift,var|item-chosen-hover,var|switch-thumb-shadow-on,var|switch-neutral-on,var/
  // ink.css sets the text colour of a muted action only, the neutral link: these buttons of zen are not muted.
  const TEXT = { soft: 'ui-text', ghost: 'ui-text', subtle: 'ui-text|_ods-nx-role-ui', link: '_ods-nx-role-ui' }
  const ownText = (c, name, ui, path) => {
    const entry = name === 'button' && ui.compoundVariants?.[/^\.compoundVariants\[(\d+)\]\.class/.exec(path)?.[1]]
    return Boolean(entry) && [entry.variant].flat().every((v) => TEXT[v]
      && new RegExp(`^((aria-)?disabled:)?text-\\[color:var\\(--_ods-nx-action-text,var\\(--(${TEXT[v]})\\)\\)\\]$`).test(c))
  }
  const leaks = (name, ui, other) => {
    const names = defined(cssOf(other))
    const theirs = new Set([...strings(SKINS[other].ui[name] ?? {}, '')].flatMap(([, s]) => tokens(s)))
    return [...strings(ui, '')].flatMap(([path, s]) => tokens(s).map((c) => [path, c]))
      .filter(([path, c]) => !theirs.has(c) && !HARMLESS.test(c) && !ownText(c, name, ui, path) && reads(c).some((v) => names.has(v) && !v.startsWith('--_ods-nx-role-')))
      .map(([path, c]) => `${name}${path}: ${c}`)
  }
  for (const [mine, other] of [['zen', 'ink'], ['ink', 'zen']]) {
    for (const [name, ui] of Object.entries(SKINS[mine].ui)) assert.deepEqual(leaks(name, ui, other), [], `${mine} classes painted by ${other}.css`)
  }
  const muted = [...cssOf('ink').matchAll(/([^{}]*)\{[^{}]*--_ods-nx-action-text:/g)].map((m) => m[1])
  assert.ok(muted.length > 0 && muted.every((selector) => selector.includes('[class*="action-text,var(--ui-text-muted)"]')), 'ink.css sets it on a muted action only')
  // The exception holds for that property of those buttons, and for nothing else.
  const text = 'text-[color:var(--_ods-nx-action-text,var(--ui-text))]'
  const button = (variant, c) => ({ compoundVariants: [{ color: 'neutral', variant, class: c }] })
  assert.deepEqual(leaks('button', button('ghost', text), 'ink'), [])
  for (const [name, ui] of [['card', { slots: { title: text } }], ['button', { slots: { base: text } }], ['button', button('solid', text)], ['button', button(['ghost', 'solid'], text)], ['button', button('ghost', text.replace('text-', 'bg-'))]]) {
    assert.equal(leaks(name, ui, 'ink').length, 1, JSON.stringify(ui))
  }
})

test('zen and ink: forced colours mark a button in every state their .css shows as open or chosen', () => {
  const states = (text) => new Set([...text.matchAll(/\[(?:aria|data)-[a-z-]+=\w+\]/g)].map((m) => m[0]))
  const marked = states(SHARED.MARK)
  for (const variant of ['zen', 'ink']) {
    const shown = states([...cssOf(variant).matchAll(/\.ods-nx-key[^{,]*?:is\((\[[^)]*)\)/g)].map((m) => m[1]).join())
    assert.ok(shown.size >= 8, `${variant}: ${[...shown]}`)
    assert.deepEqual([...shown].filter((s) => !marked.has(s)), [], variant)
  }
})
