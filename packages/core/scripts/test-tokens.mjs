// Node checks of the core token pipeline (run after build:tokens and the Quasar build).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import * as sass from 'sass'
import { SASS_OPTIONS, VARIANTS, generateSass, ownerOf, readTokens, sassLiteral, tokenNames } from './build-tokens.mjs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const compile = (source) => sass.compileString(source, { ...SASS_OPTIONS, loadPaths: [fileURLToPath(root)] }).css

test('generated Sass is fresh', () => {
  for (const [path, content] of Object.entries(generateSass(readTokens()))) assert.equal(read(path), content, path)
})

test('the unknown-key guards reject a bad key coming from the JSON source', () => {
  const term = structuredClone(readTokens()['variants/term'].term.values)
  term['bogus-slot'] = { $type: 'number', $value: 1, $extensions: { ods: { sass: '1' } } }
  assert.throws(() => compile(`@use 'scss/tokens/variants/term' with ($values: ${sassLiteral(term)}); @use 'scss/tokens/variants/index';`), /Unknown term key: bogus-slot/)
  const paint = structuredClone(readTokens()['variants/term'].term.values)
  paint.light['bogus-paint'] = { $type: 'color', $value: '#000', $extensions: { ods: { sass: '#000' } } }
  assert.throws(() => compile(`@use 'scss/tokens/variants/term' with ($values: ${sassLiteral(paint)}); @use 'scss/tokens/variants/index';`), /Unknown term light key: bogus-paint/)
})

test('an unknown emitter scope fails', () => {
  assert.throws(() => compile(`@use 'scss/scope' with ($scope: bogus);`), /Unknown \$scope: bogus/)
})

test('the manifest lists exactly the Quasar token-layer public names', () => {
  const manifest = JSON.parse(read('dist/tokens/manifest.json'))
  const quasar = new Set()
  for (const variant of VARIANTS) {
    postcss.parse(read(`../quasar/dist/css/variants/${variant}.css`)).walkDecls(/^--ods-/, (decl) => {
      for (let node = decl.parent; node; node = node.parent) if (node.name === 'layer' && node.params === 'ods.tokens') { quasar.add(decl.prop); return }
    })
  }
  assert.equal(manifest.count, 556)
  assert.deepEqual(manifest.tokens.map((t) => t.name), [...quasar].sort())
  assert.deepEqual(JSON.parse(read('tokens/ods-tokens.json')), manifest.tokens.map((t) => t.name))
  assert.ok(manifest.tokens.filter((t) => t.$extensions?.ods.contract === 'component').length > 100)
})

test('core CSS is attribute-scoped, layered, carries color-scheme and one sentinel per variant', () => {
  const all = read('dist/css/tokens.css')
  assert.equal(tokenNames(all).length, 556)
  for (const css of [all, ...VARIANTS.map((v) => read(`dist/css/variants/${v}.css`))]) {
    const parsed = postcss.parse(css)
    parsed.walkRules((rule) => {
      assert.doesNotMatch(rule.selector, /\.ods-|body|\.q-/, rule.selector)
      let layered = false
      for (let node = rule.parent; node; node = node.parent) if (node.name === 'layer' && node.params === 'ods.tokens') layered = true
      assert.ok(layered, `unlayered rule ${rule.selector}`)
    })
  }
  assert.match(all, /:root\{color-scheme:light;/)
  assert.match(all, /\[data-ods-scheme=dark\]\{color-scheme:dark;/)
  for (const variant of VARIANTS) {
    assert.ok(all.includes(`[data-ods-variant=${variant}]{--_ods-variant: ${variant}}`), `sentinel ${variant}`)
    const own = read(`dist/css/variants/${variant}.css`)
    assert.ok(own.includes(`--_ods-variant: ${variant}`), `${variant} file sentinel`)
    postcss.parse(own).walkRules((rule) => {
      for (const selector of rule.selectors) assert.ok([null, variant].includes(ownerOf(selector)), `${variant} file holds ${selector}`)
    })
  }
})
