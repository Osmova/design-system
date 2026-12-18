import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compileString } from 'sass'

const loadPaths = [new URL('../../', import.meta.url).pathname, new URL('../../node_modules/', import.meta.url).pathname]
const compile = (source) => compileString(source, { loadPaths, style: 'compressed', silenceDeprecations: ['if-function'] }).css
const emptyTerm = "@use 'src/tokens/variants/term' with ($values: (light: (), dark: ()));"

test('an unknown variant key fails compilation', () => {
  assert.throws(() => compile(`@use 'src/tokens/variants/term' with ($values: (bogus-slot: 1, light: (), dark: ()));
    @use 'src/tokens/variants/index';`), /Unknown term key: bogus-slot/)
  assert.throws(() => compile(`@use 'src/tokens/variants/term' with ($values: (light: (bogus-paint: #000), dark: ()));
    @use 'src/tokens/variants/index';`), /Unknown term light key: bogus-paint/)
})

test('a missing variant key fails compilation', () => {
  assert.throws(() => compile(`${emptyTerm} @use 'src/themes/variant-emitter' as emitter;
    .probe { --x: #{emitter.token(term, radius-control)}; }`), /Missing term key: radius-control/)
  assert.throws(() => compile(`${emptyTerm} @use 'src/themes/variant-emitter' as emitter;
    .probe { --x: #{emitter.token(term, primary, light)}; }`), /Missing term light key: primary/)
})

test('flat variants zero every shadow step, including the base xs control shadow', () => {
  for (const variant of ['term', 'ink']) for (const scheme of ['light', 'dark']) {
    const css = compile(`@use 'sass:map'; @use 'src/themes/variant-emitter' as emitter;
      .probe { @each $step in xs, sm, md, lg { --#{$step}: #{map.get(emitter.scheme(${variant}, ${scheme}), '--ods-shadow-#{$step}')}; } }`)
    assert.equal(css.match(/\.probe\{[^}]*\}/)?.[0], '.probe{--xs: none;--sm: none;--md: none;--lg: none}', `${variant} ${scheme}`)
  }
})
