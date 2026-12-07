import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'

// Flush tab panels rely on overflow-clip-margin; where it is unsupported (Safari, iOS) the bundles must inset the panel
// by at least that margin instead, without reducing win's own padding.
const fallback = '@supports not (overflow-clip-margin: 1px){'
const read = (path) => readFileSync(new URL(`../../dist/css/${path}`, import.meta.url), 'utf8')
const px = (length) => {
  const match = /^(\d*\.?\d+)(rem|px)$/.exec(length)
  assert.ok(match, `plain length expected, got ${length}`)
  return Number(match[1]) * (match[2] === 'rem' ? 16 : 1)
}

for (const layered of [false, true]) {
  for (const variant of VARIANT_SCOPES) {
    test(`${layered ? 'layered ' : ''}${variant} tab panels keep the clip margin as inset without overflow-clip-margin`, () => {
      const css = read(`${layered ? 'layered/' : ''}variants/${variant}.css`)
      const margin = px(/\.q-tab-panels\.q-panel-parent\{overflow-clip-margin:([^;}]+)\}/.exec(css)?.[1] ?? 'missing')
      assert.ok(margin >= 8, `clip margin ${margin}px covers a 7px focus ring`)
      if (variant === 'win') {
        assert.ok(!css.includes(fallback), 'win keeps its own padding, untouched by the fallback')
        assert.match(css, /--ods-tab-panel-padding:var\(--ods-space-md\)/)
        assert.ok(px(/--ods-space-md: ?([^;}]+)/.exec(css)[1]) >= margin, 'win padding covers the clip margin')
        return
      }
      const start = css.indexOf(fallback)
      assert.ok(start >= 0, 'fallback block present')
      const block = css.slice(start)
      const scope = `.ods-variant-${variant}:is(.ods-ui,.ods-ui *) .q-tab-panels.q-panel-parent>.q-panel>.q-tab-panel{padding:`
      const at = block.indexOf(scope)
      assert.ok(at >= 0, `fallback pads ${variant} tab panels`)
      assert.ok(px(/^[^;}]+/.exec(block.slice(at + scope.length))[0]) >= margin, 'inset covers the clip margin on every side')
    })
  }
}
