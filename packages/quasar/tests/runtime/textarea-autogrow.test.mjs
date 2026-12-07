import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { applyDeclaredFixes } from './declared-fluent-changes.mjs'

// Quasar marks an autogrow QInput with `.q-textarea--autogrow` (QInput.sass `&--autogrow`); there is no
// `.q-field--autogrow`. A rule aimed at the latter never matched, so the shadcn `resize: vertical` put a
// resize grip on every autogrow textarea, in the rounded corner.
// 0.12 moved the shadcn field block from components/_field.scss into the shadcn variant stream.
test('autogrow textareas drop the resize grip through the class Quasar actually sets', () => {
  const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  const source = read('src/css/variants/shadcn/_actions-forms.scss')
  assert.doesNotMatch(source, /q-field--autogrow/)
  assert.match(source, /\.q-textarea\.q-textarea--autogrow \.q-field__native \{ resize: none; \}/)
  for (const bundle of ['dist/css/variants/shadcn.css', 'dist/css/layered/variants/shadcn.css']) {
    const css = read(bundle)
    assert.doesNotMatch(css, /q-field--autogrow/, bundle)
    assert.match(css, /\.q-textarea\.q-textarea--autogrow \.q-field__native\{resize:none\}/, bundle)
  }
})

const shadcnTextarea = '.ods-variant-shadcn:is(.ods-ui,.ods-ui *) .q-textarea'
const oldResize = `${shadcnTextarea}.q-field--autogrow .q-field__native{resize:none}`
const newResize = `${shadcnTextarea}.q-textarea--autogrow .q-field__native{resize:none}`

test('the declared autogrow migration replaces the exact historical rule in place', () => {
  for (const layer of ['', '@layer ods.quasar|']) {
    const manual = `${layer}${shadcnTextarea} .q-field__native{resize:vertical}`
    const next = `${layer}${shadcnTextarea} .q-field__native:focus{outline:none}`
    assert.deepEqual(applyDeclaredFixes([manual, `${layer}${oldResize}`, next]), [manual, `${layer}${newResize}`, next])
  }
})

test('the declared autogrow migration leaves near matches immutable', () => {
  const nearMatches = [
    oldResize.replace('resize:none', 'resize:vertical'),
    oldResize.replace('resize:none', 'resize:none;color:red'),
    oldResize.replace('.q-field__native{', '.q-field__native:focus{'),
    oldResize.replace('ods-variant-shadcn', 'ods-variant-glass'),
    `${shadcnTextarea},${oldResize}`,
    `@layer ods.base|${oldResize}`,
    `@layer ods.quasar|@media(print)|${oldResize}`,
  ]
  assert.deepEqual(applyDeclaredFixes(nearMatches), nearMatches)
})
