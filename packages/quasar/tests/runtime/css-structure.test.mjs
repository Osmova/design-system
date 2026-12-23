import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import postcss from 'postcss'
import { DEFAULT_SCOPE, VARIANT_SCOPES, compileEntry, ownerOfSelector, partitionCss } from '../../scripts/css-partition.mjs'
import { DESIGN_SYSTEM_VARIANTS } from '../../dist/themes/index.js'
import { inspectSpecificity } from './css-specificity.mjs'

const root = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const entries = [['index', ''], ['index.layered', 'layered/']]
const bridges = /^--q-(primary|secondary|accent|positive|negative|warning|info)$/
const order = ['ods.base', 'ods.utilities', 'ods.quasar']
const explicitModifier = /\.ods-(?:card--borderless|tabs--(?:ink|line))(?![\w-])/
const modifierOverrides = [
  'glass|.q-tab__content|false|color|color',
  'glass|.q-tab__indicator|false|display|display',
  'ink|.q-tab__indicator|false|display|display',
  'one|.q-tab__indicator|false|display|display',
  'shadcn|.q-tab__indicator|false|display|display',
  // Zen re-shows its 0.11 underline after 86798b0's shared hide; the ink-tabs modifier still hides it.
  'zen|.q-tab__indicator|false|display|display',
  'zen|.q-tab__indicator|false|height|height',
]
// Keyframes carry no selector scope: like the partition, a `ods-variant-<name>-*` name belongs to that variant, any other name is shared.
const keyframesOwner = (at) => VARIANT_SCOPES.find((name) => at.some((node) => node.name.endsWith('keyframes') && node.params.startsWith(`ods-variant-${name}-`))) ?? null
const owner = (selector, at) => at.some((node) => node.name.endsWith('keyframes')) ? keyframesOwner(at) : ownerOfSelector(selector)

function rules(css) {
  const rules = []
  postcss.parse(css).walkRules((rule) => {
    const at = []
    for (let p = rule.parent; p.type !== 'root'; p = p.parent) at.unshift({ name: p.name, params: p.params })
    const declarations = rule.nodes.filter((n) => n.type === 'decl').map(({ prop, value, important }) => [prop, value, Boolean(important)])
    for (const selector of rule.selectors) rules.push({ at, selector, declarations, owner: owner(selector, at) })
  })
  return rules
}

function checkOrder(rows, layered) {
  const stages = new Map()
  const sentinels = new Set()
  let lastNormalLayer = -1
  for (const { at, selector, declarations, owner } of rows) {
    const layers = at.filter((n) => n.name === 'layer').map((n) => n.params)
    assert.ok(layers.length <= 1, `${selector}: nested layers are unsupported`)
    const layer = layers[0]
    for (const [prop, value, important] of declarations) {
      if (prop === '--_ods-variant') {
        assert.equal(layer, 'ods.tokens', selector)
        assert.equal(owner, value, selector)
        sentinels.add(value)
      }
      if (bridges.test(prop)) assert.equal(layer, undefined, `${selector}: ${prop} is a native bridge`)
      if (layer === 'ods.tokens' || bridges.test(prop) || at.some((n) => n.name.endsWith('keyframes'))) continue
      if (!layered) assert.equal(layer, undefined, selector)
      else if (important) assert.equal(layer, 'ods-important', selector)
      else {
        assert.ok(order.includes(layer), `${selector}: unexpected layer ${layer}`)
        if (owner) assert.equal(layer, 'ods.quasar', selector)
        const index = order.indexOf(layer)
        assert.ok(index >= lastNormalLayer, `${selector}: layer stream out of order`)
        lastNormalLayer = index
      }
      const bucket = `${layer}/${important}`
      const stage = owner ? 1 : Number(!important && explicitModifier.test(selector)) * 2
      assert.ok(stage >= (stages.get(bucket) ?? 0), `shared/variant/modifier order ${bucket}: ${selector} { ${prop} }`)
      stages.set(bucket, stage)
    }
  }
  return [...sentinels].sort()
}

test('selector ownership parses branches, quoted attributes and the Zen reading marker', () => {
  assert.equal(ownerOfSelector('.ods-ui [title=".ods-variant-win"]'), null)
  assert.equal(ownerOfSelector(':is(.ods-ui,.ods-ui *) .ods-reading h1'), 'zen')
  assert.throws(() => ownerOfSelector(':is(.ods-variant-win,.ods-variant-glass) .q-btn'), /Ambiguous owner/)
  assert.throws(() => ownerOfSelector('.ods-variant-unknown .q-btn'), /Unknown owner/)
  const mixed = '.a,.ods-variant-win .b,.ods-reading .c,.d{color:inherit}'
  assert.deepEqual(rules(partitionCss(mixed).win).map((row) => row.selector), ['.a', '.ods-variant-win .b', '.d'])
  assert.deepEqual(rules(partitionCss(mixed).zen).map((row) => row.selector), ['.a', '.ods-reading .c', '.d'])
})

test('selector ownership, layer/routing and ordered partitions match both compiled entries', () => {
  assert.deepEqual([...VARIANT_SCOPES].sort(), Object.keys(DESIGN_SYSTEM_VARIANTS).sort())
  const shared = ['_base.scss', '_utilities.scss', ...readdirSync(new URL('src/css/components/', root)).filter((f) => f.endsWith('.scss')).map((f) => `components/${f}`)]
  for (const name of shared) assert.doesNotMatch(read(`src/css/${name}`), /\.ods-(?:variant-|reading\b)/, name)
  for (const [entry, prefix] of entries) {
    const full = rules(compileEntry(new URL(`src/css/${entry}.scss`, root).pathname))
    assert.deepEqual(checkOrder(full, Boolean(prefix)), [...VARIANT_SCOPES].sort(), entry)
    const { inherited, unexpected } = inspectSpecificity(full)
    const isModifier = (entry) => explicitModifier.test(entry)
    assert.deepEqual(unexpected.filter((e) => !isModifier(e)), [], `${entry}: new shared-over-variant specificity exceptions`)
    assert.deepEqual([...new Set(unexpected.filter(isModifier).map((e) => e.split(' (')[0]))].sort(), modifierOverrides, `${entry}: explicit modifiers override exactly these variant declarations`)
    const edges = full.filter((r) => /\.q-(?:header|footer)\b/.test(r.selector) && r.declarations.some(([p]) => p.startsWith('border')))
    assert.deepEqual(inspectSpecificity(edges, { hookPattern: /\.q-(?:header|footer)\b/g }).unexpected, [], `${entry}: a shared header/footer edge must not out-rank a variant edge`)
    console.log(`${entry}: ${inherited} inherited same-hook specificity exceptions`)
    const variantsDir = `dist/css/${prefix}variants/`
    assert.deepEqual(readdirSync(new URL(variantsDir, root)).sort(), VARIANT_SCOPES.map((v) => `${v}.css`).sort())
    for (const [name, path] of [[DEFAULT_SCOPE, `dist/css/${prefix}index.css`], ...VARIANT_SCOPES.map((v) => [v, `${variantsDir}${v}.css`])]) {
      const split = rules(read(path))
      assert.deepEqual(checkOrder(split, Boolean(prefix)), [name], path)
      assert.deepEqual(split, full.filter((r) => r.owner === null || r.owner === name), path)
    }
    assert.equal(read(`dist/css/${prefix}index.css`), read(`${variantsDir}default.css`), `core is the byte-identical Osmova alias: ${entry}`)
    assert.notEqual(read(`dist/css/${prefix}index.css`), read(`${variantsDir}win.css`), `win ships only as its variant file: ${entry}`)
    console.log(`${entry}: ${full.length} selector branches, ${VARIANT_SCOPES.length + 1} ordered partitions`)
  }
})

test('runtime and publish still require the structure, native and parity gates', () => {
  const { scripts } = JSON.parse(read('package.json'))
  assert.ok(scripts['test:runtime:ssr'].includes('tests/runtime/*.test.mjs'))
  for (const gate of ['ssr', 'colorjs', 'fill-contrast', 'native:browser', 'variants:browser', 'parity:browser']) {
    assert.match(scripts['test:runtime'], new RegExp(`\\btest:runtime:${gate}(?:\\s|$)`))
  }
  assert.match(scripts['verify:publish'], /\btest:runtime(?:\s|$)/)
})

// An unqualified Sass call (`ods-shadow(4)` without its module namespace) is emitted
// verbatim and the custom property becomes invalid at computed-value time.
test('no built bundle ships an unevaluated ods-* function in a custom property', () => {
  const files = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(`${dir}${entry.name}/`) : entry.name.endsWith('.css') ? [`${dir}${entry.name}`] : [])
  const bundles = files('dist/css/')
  assert.ok(bundles.length >= 18, `found ${bundles.length} built bundles`)
  const unevaluated = new Set()
  for (const path of bundles) {
    postcss.parse(read(path)).walkDecls(/^--_?ods-/, (decl) => {
      if (/(?<![\w-])ods-[a-z0-9-]+\(/.test(decl.value)) unevaluated.add(`${path}: ${decl.prop}: ${decl.value}`)
    })
  }
  assert.deepEqual([...unevaluated], [])
})
