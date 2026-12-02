import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { applyDeclaredFixes } from './declared-fluent-changes.mjs'

// Quasar marks an autogrow QInput with `.q-textarea--autogrow` (QInput.sass `&--autogrow`); there is no
// `.q-field--autogrow`. A rule aimed at the latter never matched, so the shadcn `resize: vertical` put a
// resize grip on every autogrow textarea, in the rounded corner.
test('autogrow textareas drop the resize grip through the class Quasar actually sets', () => {
  const field = readFileSync(new URL('../../src/css/components/_field.scss', import.meta.url), 'utf8')
  assert.doesNotMatch(field, /q-field--autogrow/)
  assert.match(field, /\.q-textarea\.q-textarea--autogrow \.q-field__native \{ resize: none; \}/)
})

const shadcnTextarea = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-textarea'
const oldResize = `${shadcnTextarea}.q-field--autogrow .q-field__native{resize:none}`
const newResize = `${shadcnTextarea}.q-textarea--autogrow .q-field__native{resize:none}`

test('the declared autogrow migration replaces the exact historical rule in place', () => {
  for (const layer of ['', '@layer qds.quasar|']) {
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
    oldResize.replace('qds-variant-shadcn', 'qds-variant-glass'),
    `${shadcnTextarea},${oldResize}`,
    `@layer qds.base|${oldResize}`,
    `@layer qds.quasar|@media(print)|${oldResize}`,
  ]
  assert.deepEqual(applyDeclaredFixes(nearMatches), nearMatches)
})
