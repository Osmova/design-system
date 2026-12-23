import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as phosphor from 'quasar-extras-svg-icons/phosphor-icons-v2'
import { odsIconSet } from '../../dist/icons/quasar-icon-set.js'
import { odsZenIconSet } from '../../dist/icons/zen-icon-set.js'

const names = new Map(Object.entries(phosphor).map(([name, glyph]) => [glyph, name]))

test('the Zen set draws every default glyph in Phosphor Light, with Bold stepper marks', () => {
  assert.equal(odsZenIconSet.name, 'ods-zen')
  const groups = Object.keys(odsIconSet).filter((group) => group !== 'name')
  assert.deepEqual(Object.keys(odsZenIconSet).filter((group) => group !== 'name'), groups)
  for (const group of groups) {
    assert.deepEqual(Object.keys(odsZenIconSet[group]), Object.keys(odsIconSet[group]), `${group} keys`)
    for (const [key, glyph] of Object.entries(odsIconSet[group])) {
      const name = names.get(glyph)
      const expected = name.endsWith('Bold') ? name : `${name}Light`
      assert.ok(phosphor[expected], expected)
      assert.equal(names.get(odsZenIconSet[group][key]), expected, `${group}.${key}`)
    }
  }
})
