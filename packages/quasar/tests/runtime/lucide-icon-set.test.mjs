import assert from 'node:assert/strict'
import { test } from 'node:test'
import { odsLucideIconSet } from '../../dist/icons/lucide-icon-set.js'
import { odsIconSet } from '../../dist/icons/quasar-icon-set.js'

const commandArity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }
const numberPattern = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y

function assertValidPathData(data, label) {
  let position = 0
  let sawMove = false
  let command
  const skipSeparators = () => {
    while (position < data.length && /[\s,]/.test(data[position])) position++
  }
  const readNumber = () => {
    skipSeparators()
    numberPattern.lastIndex = position
    const match = numberPattern.exec(data)
    assert.ok(match, `${label} expected a number near ${data.slice(position)}`)
    position = numberPattern.lastIndex
    assert.ok(Number.isFinite(Number(match[0])), `${label} non-finite number ${match[0]}`)
    return Number(match[0])
  }
  const readArcFlag = () => {
    skipSeparators()
    assert.ok(data[position] === '0' || data[position] === '1', `${label} invalid arc flag near ${data.slice(position)}`)
    position++
  }

  while (position < data.length) {
    skipSeparators()
    if (position >= data.length) break
    assert.match(data[position], /^[A-Za-z]$/, `${label} expected a path command near ${data.slice(position)}`)
    command = data[position++]
    const upper = command.toUpperCase()
    const arity = commandArity[upper]
    assert.ok(arity !== undefined, `${label} unsupported path command ${command}`)
    if (upper === 'M') sawMove = true
    if (upper === 'Z') continue

    let groups = 0
    while (position < data.length) {
      skipSeparators()
      if (position >= data.length || /[A-Za-z]/.test(data[position])) break
      if (upper === 'A') {
        readNumber(); readNumber(); readNumber()
        readArcFlag(); readArcFlag()
        readNumber(); readNumber()
      } else {
        for (let value = 0; value < arity; value++) readNumber()
      }
      groups++
      if (upper === 'M') command = command === 'M' ? 'L' : 'l'
    }
    assert.ok(groups > 0, `${label} command ${command} has no arguments`)
  }
  assert.ok(sawMove, `${label} path must contain a move command`)
}

test('generated Lucide set covers Quasar icon-set keys with stroke-preserving raw SVG paths', () => {
  assert.equal(odsLucideIconSet.name, 'ods-lucide')
  assert.deepEqual(Object.keys(odsLucideIconSet), [...Object.keys(odsIconSet), 'ods'], 'Quasar top-level icon-set keys plus the OdsWindow group')
  assert.deepEqual(Object.keys(odsLucideIconSet.ods), ['close', 'minimize', 'fullscreen', 'pinned', 'embedded', 'maximize'])
  const { embedded, maximize, ...flatOds } = odsLucideIconSet.ods
  const sets = [...Object.entries(odsIconSet).filter(([group]) => group !== 'name')
    .map(([group, sourceGroup]) => {
      assert.deepEqual(Object.keys(odsLucideIconSet[group]), Object.keys(sourceGroup), `${group} keys`)
      return [group, odsLucideIconSet[group]]
    }),
    ['ods', { ...flatOds, embeddedOn: embedded.on, embeddedOff: embedded.off, maximizeOn: maximize.on, maximizeOff: maximize.off }]]
  assert.equal(embedded.on, maximize.off)
  assert.equal(embedded.off, maximize.on)
  for (const [group, glyphs] of sets) {
    for (const [key, value] of Object.entries(glyphs)) {
      assert.equal(typeof value, 'string', `${group}.${key} should be a Quasar icon string`)
      const [paths, viewBox, extra] = value.split('|')
      assert.equal(viewBox, '0 0 24 24', `${group}.${key} viewBox`)
      assert.equal(extra, undefined, `${group}.${key} should have a single viewBox suffix`)
      for (const segment of paths.split('&&')) {
        const [data, style, extraSegment] = segment.split('@@')
        assertValidPathData(data, `${group}.${key}`)
        assert.equal(extraSegment, undefined, `${group}.${key} path encoding`)
        assert.match(style, /stroke-width:var\(--ods-icon-stroke-width,2\)/, `${group}.${key} uses the registered stroke token`)
        assert.equal(style, 'fill:none;stroke:currentColor;stroke-width:var(--ods-icon-stroke-width,2);stroke-linecap:round;stroke-linejoin:round', `${group}.${key} stroke style`)
      }
    }
  }
})
