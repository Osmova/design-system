import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import postcss from 'postcss'
import { ODS_TOKENS } from '../../dist/tokens/index.js'
import { VARIANT_SCOPES, compileEntry } from '../../scripts/css-partition.mjs'

const root = new URL('../../', import.meta.url)
const fromCompiled = (...parts) => postcss.parse(readFileSync(new URL(`dist/css/${parts.join('/')}.css`, root), 'utf8'))
const fromSource = (path) => postcss.parse(compileEntry(new URL(`src/${path}.scss`, root).pathname))
const props = (css, qualifies = () => true) => {
  const names = new Set()
  css.walkDecls(/^--ods-/, (decl) => { if (qualifies(decl)) names.add(decl.prop) })
  return names
}

// Tokens a real consumer reads through var(), kept independent of the ODS output.
const vendor = [
  'border', 'border-subtle',
  ...['primary', 'primary-dark', 'primary-light', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']
    .flatMap((role) => [`color-${role}`, `color-${role}-rgb`]),
  'elevation-1', 'elevation-2', 'elevation-3',
  'field-bg', 'field-bg-disabled', 'field-bg-hover', 'field-border', 'field-border-strong', 'field-placeholder',
  'focus-ring-opacity', 'focus-ring-width', 'font-family', 'font-family-display',
  'font-weight-regular', 'font-weight-medium', 'font-weight-semibold', 'font-weight-bold',
  'interactive-bg', 'interactive-bg-active', 'interactive-bg-hover', 'interactive-border', 'interactive-border-strong', 'interactive-icon', 'interactive-text', 'interactive-text-muted',
  'motion-base', 'motion-duration-base', 'motion-duration-fast', 'motion-ease-in-out', 'motion-ease-out', 'motion-fast',
  'radius-control', 'radius-full', 'radius-lg', 'radius-md', 'radius-sm', 'radius-xl', 'radius-xs',
  'shadow-lg', 'shadow-md', 'shadow-sm', 'space-lg', 'space-md', 'space-sm', 'space-xl', 'space-xs',
  'state-drag-opacity', 'state-focus-opacity', 'state-hover-opacity', 'state-press-opacity',
  'surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-glass', 'tab-active-bg',
  'text', 'text-muted', 'text-on-solid', 'text-strong', 'tonal-bg-opacity', 'tonal-border-opacity', 'tonal-hover-opacity',
].map((name) => `--ods-${name}`)

test('public fallback and native consumer tokens survive both CSS deliveries', () => {
  const inventory = new Set(ODS_TOKENS)
  assert.equal(inventory.size, ODS_TOKENS.length, 'duplicate public names')
  const fallback = props(fromSource('themes/_fallbacks'))
  for (const name of fallback) assert.ok(inventory.has(name), `unregistered fallback ${name}`)
  for (const name of vendor) assert.ok(fallback.has(name), `vendor fallback ${name}`)

  for (const path of [['variants'], ['layered', 'variants']]) {
    const themeNames = new Set()
    for (const scope of VARIANT_SCOPES) {
      const tokens = props(fromCompiled(...path, scope), (decl) => {
        for (let node = decl.parent; node; node = node.parent) {
          if (node.name === 'layer' && node.params === 'ods.tokens') return true
        }
        return false
      })
      for (const name of fallback) assert.ok(tokens.has(name), `${path.join('/')}/${scope} loses ${name}`)
      for (const name of tokens) themeNames.add(name)
    }
    assert.deepEqual(themeNames, inventory, path.join('/'))
  }
})

test('optional window deliveries read registered tokens or their own local properties', () => {
  for (const entry of ['qwindow', 'qwindow.layered']) {
    const css = fromSource(`css/extensions/${entry}`)
    const definitions = props(css)
    css.walkDecls((decl) => {
      for (const [, name] of decl.value.matchAll(/var\((--ods-[\w-]+)/g)) {
        assert.ok(definitions.has(name) || ODS_TOKENS.includes(name), `${entry}: unknown ${name}`)
      }
    })
  }
})

test('consumer hook tokens stay unset: only the :root fallback may assign them', () => {
  // Theme-seeded defaults: the variant token layers assign these on purpose (win seeds the touch sizes).
  const themeSeeded = new Set(['--ods-button-rest-shadow', '--ods-segmented-thumb-fg', '--ods-chip-touch-min-height', '--ods-date-touch-item-padding', '--ods-date-touch-day-width'])
  const hooks = new Set()
  fromSource('themes/_fallbacks').walkDecls(/^--ods-/, (decl) => {
    if (decl.value === 'initial' && decl.parent.selector === ':root' && !themeSeeded.has(decl.prop)) hooks.add(decl.prop)
  })
  assert.ok(hooks.has('--ods-chip-fill-rest') && hooks.has('--ods-card-shadow-value'), [...hooks].join())

  const entries = [['index'], ['layered', 'index']]
  for (const path of [['variants'], ['layered', 'variants']]) for (const scope of VARIANT_SCOPES) entries.push([...path, scope])
  for (const entry of entries) {
    fromCompiled(...entry).walkDecls((decl) => {
      if (!hooks.has(decl.prop)) return
      const fallbackRule = decl.parent.selector === ':root' && decl.value === 'initial'
      assert.ok(fallbackRule, `${entry.join('/')}: ${decl.prop} assigned in ${decl.parent.selector}`)
    })
  }
})

// Public-style names a stylesheet sets, reads, and reads through a var() without a fallback.
function scanCss(css, { set, read, required }) {
  const values = (text) => {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [name] of code.matchAll(/(?<![\w-])--ods-[\w-]*/g)) read.add(name)
    for (const [, name] of code.matchAll(/var\(\s*(--ods-[\w-]*)\s*\)/gi)) required.add(name)
  }
  css.walk((node) => {
    if (node.type === 'decl') {
      if (node.prop.startsWith('--ods-')) set.add(node.prop)
      values(node.value)
    } else if (node.type === 'atrule') {
      if (node.name.toLowerCase() === 'property') { if (node.params.startsWith('--ods-')) set.add(node.params.trim()) }
      else values(node.params)
    }
  })
}

const scanSource = (source) => [...source.matchAll(/(?<![\w-])--ods-[\w-]*/g)].map(([name]) => name)

test('the name scan sees at-rules, any var() case and comments inside var()', () => {
  const found = { set: new Set(), read: new Set(), required: new Set() }
  scanCss(postcss.parse(`@property --ods-a { syntax: '*'; inherits: true }
    @container style(--ods-b: 1) { x { --ods-c: VAR( /* note */ --ods-d ); color: var(--ods-e /* note */, red); transition: --ods-f 1s } }
    y { --_ods-private: 1; color: var(--_ods-private) }`), found)
  assert.deepEqual([...found.set], ['--ods-a', '--ods-c'])
  assert.deepEqual([...found.read], ['--ods-b', '--ods-d', '--ods-e', '--ods-f'])
  assert.deepEqual([...found.required], ['--ods-d'])
  assert.deepEqual(scanSource("a ?? 'var(--ods-card-bgg)'; `--ods-color-${role}`; '--_ods-x'"), ['--ods-card-bgg', '--ods-color-'])
})

test('every --ods-* name in the whole CSS and the runtime sources is a public token or listed in css-names.json, and no list entry is stale', () => {
  const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
  const names = json('src/tokens/css-names.json')
  const component = json('../core/dist/tokens/manifest.json').tokens.filter((t) => t.$extensions.ods.contract || t.$extensions.ods.status === 'component').map((t) => t.name)
  const inventory = new Set(ODS_TOKENS)
  const set = new Set(), read = new Set(), required = new Set()
  const scan = (css) => scanCss(css, { set, read, required })
  for (const path of [['index'], ['layered', 'index']]) scan(fromCompiled(...path))
  for (const scope of VARIANT_SCOPES) for (const path of [['variants'], ['layered', 'variants']]) scan(fromCompiled(...path, scope))
  for (const entry of ['qwindow', 'qwindow.layered']) scan(fromSource(`css/extensions/${entry}`))
  const sources = readdirSync(new URL('src', root), { recursive: true }).filter((file) => /\.(ts|vue)$/.test(file))
  assert.ok(sources.includes('qwindow.ts') && sources.includes('runtime/theme.ts'), sources.join())
  for (const file of sources) for (const name of scanSource(readFileSync(new URL(`src/${file}`, root), 'utf8'))) read.add(name)

  const minus = (a, b) => [...a].filter((name) => !b.has(name)).sort()
  assert.deepEqual(minus(set, inventory), [...names.component, ...names.internal].sort(), 'names the CSS sets outside the token layer')
  assert.deepEqual(minus(minus(read, inventory), set), names.optional.toSorted(), 'names read but never set')
  assert.deepEqual(names.optional.filter((name) => required.has(name)), [], 'optional names need a var() fallback')
  assert.deepEqual(minus(component, read), Object.keys(names.unread).sort(), 'component tokens Quasar never reads')
  for (const [name, reason] of Object.entries(names.unread)) assert.ok(reason, name)
})
