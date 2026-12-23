import assert from 'node:assert/strict'
import { test } from 'node:test'
import { qdsInkIconSet } from '../../dist/icons/ink-icon-set.js'
import { qdsIconSet } from '../../dist/icons/quasar-icon-set.js'

const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }

test('the Ink set covers the base icon-set keys with valid SVG paths', () => {
  const groups = Object.keys(qdsIconSet).filter((group) => group !== 'name')
  assert.deepEqual(Object.keys(qdsInkIconSet).filter((group) => group !== 'name'), groups)
  for (const group of groups) {
    assert.deepEqual(Object.keys(qdsInkIconSet[group]), Object.keys(qdsIconSet[group]), `${group} keys`)
    for (const [key, value] of Object.entries(qdsInkIconSet[group])) {
      const [paths, viewBox, extra] = value.split('|')
      assert.match(viewBox, /^0 0 \d+ \d+$/, `${group}.${key} viewBox`)
      assert.equal(extra, undefined, `${group}.${key} has one viewBox`)
      for (const segment of paths.split('&&')) {
        const [data] = segment.split('@@')
        assert.match(data, /^[Mm]/, `${group}.${key} starts with a move`)
        assert.match(data, /^[MLHVCSQTAZmlhvcsqtaz\d\s,.eE+-]+$/, `${group}.${key} characters`)
        for (const [, command, args] of data.matchAll(/([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g)) {
          const count = (args.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []).length
          const size = arity[command.toUpperCase()]
          if (command.toUpperCase() === 'A') continue
          assert.ok(size === 0 ? count === 0 : count > 0 && count % size === 0, `${group}.${key} ${command} takes ${size}, got ${count}`)
        }
      }
    }
  }
})
