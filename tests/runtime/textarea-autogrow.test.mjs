import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Quasar marks an autogrow QInput with `.q-textarea--autogrow` (QInput.sass `&--autogrow`); there is no
// `.q-field--autogrow`. A rule aimed at the latter never matched, so the shadcn `resize: vertical` put a
// resize grip on every autogrow textarea, in the rounded corner.
test('autogrow textareas drop the resize grip through the class Quasar actually sets', () => {
  const field = readFileSync(new URL('../../src/css/components/_field.scss', import.meta.url), 'utf8')
  assert.doesNotMatch(field, /q-field--autogrow/)
  assert.match(field, /\.q-textarea\.q-textarea--autogrow \.q-field__native \{ resize: none; \}/)
})
