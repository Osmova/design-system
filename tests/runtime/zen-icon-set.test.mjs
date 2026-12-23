import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as phosphor from 'quasar-extras-svg-icons/phosphor-icons-v2'
import { qdsIconSet } from '../../dist/icons/quasar-icon-set.js'
import { qdsZenIconSet } from '../../dist/icons/zen-icon-set.js'

const names = new Map(Object.entries(phosphor).map(([name, glyph]) => [glyph, name]))

test('the Zen set draws every default glyph in Phosphor Light, with Bold stepper marks', () => {
  assert.equal(qdsZenIconSet.name, 'qds-zen')
  const groups = Object.keys(qdsIconSet).filter((group) => group !== 'name')
  assert.deepEqual(Object.keys(qdsZenIconSet).filter((group) => group !== 'name'), groups)
  for (const group of groups) {
    assert.deepEqual(Object.keys(qdsZenIconSet[group]), Object.keys(qdsIconSet[group]), `${group} keys`)
    for (const [key, glyph] of Object.entries(qdsIconSet[group])) {
      const name = names.get(glyph)
      const expected = name.endsWith('Bold') ? name : `${name}Light`
      assert.ok(phosphor[expected], expected)
      assert.equal(names.get(qdsZenIconSet[group][key]), expected, `${group}.${key}`)
    }
  }
})
