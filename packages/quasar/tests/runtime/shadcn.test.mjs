import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as sass from 'sass'
import postcss from 'postcss'
import { ODS_TOKENS } from '@osmova/quasar-design-system/tokens'
import { palettes, roles, sourceProfiles, emittedProfiles, sourceRgb, parseRgb, mix, contrast } from './shadcn-fixtures.mjs'
import { expectationSlots, expectations, stateExpectationSlots, stateExpectations } from './shadcn-expectations.mjs'

const sources = sourceProfiles()
const emitted = emittedProfiles()

test('all 140 actual role-state fills pass 4.5 with the unchanged pair, coherent RGB and 100% pressed text mix', () => {
  let checked = 0
  for (const [profile, p] of Object.entries(emitted)) {
    const card = parseRgb(p['--ods-shadcn-card'])
    for (const role of roles) {
      const rest = parseRgb(p[`--ods-color-${role}`])
      const pair = parseRgb(p[`--ods-text-on-${role}`])
      assert.equal(p[`--ods-text-on-${role}-pressed-mix`], '100%')
      for (const [state, weight] of [['hover', 0.9], ['pressed', 0.8]]) {
        const paint = parseRgb(p[`--ods-color-${role}-${state}`])
        assert.equal(paint[3], 1, `${profile}/${role}/${state} is opaque`)
        assert.ok(contrast(pair, paint) >= 4.5, `${profile}/${role}/${state}: ${contrast(pair, paint)}`)
        assert.deepEqual(p[`--ods-color-${role}-${state}-rgb`].split(',').map(Number), paint.slice(0, 3))
        const initial = mix(rest, card, weight).slice(0, 3).map(Math.round).concat(1)
        if (contrast(pair, initial) >= 4.5) assert.deepEqual(paint, initial, `${profile}/${role}/${state} passing start must stay unchanged`)
        checked++
      }
    }
  }
  assert.equal(checked, 140)
})

test('frozen ten-profile expectation table stays stable', () => {
  assert.equal(expectations.length, 10)
  for (const [profile, ...values] of expectations) {
    assert.equal(values.length, expectationSlots.length)
    expectationSlots.forEach((slot, i) => {
      assert.deepEqual(parseRgb(emitted[profile][`--ods-${slot}`]), parseRgb(`#${values[i]}`), `${profile}/${slot}`)
    })
  }
})

test('frozen 140-state expectation table stays stable and every state token is registered in the source inventory', () => {
  const inventory = readFileSync(new URL('../../src/tokens/index.ts', import.meta.url), 'utf8')
  assert.equal(stateExpectations.length, 10)
  for (const [profile, ...values] of stateExpectations) {
    assert.equal(values.length, stateExpectationSlots.length)
    stateExpectationSlots.forEach((slot, i) => {
      assert.deepEqual(parseRgb(emitted[profile][`--ods-${slot}`]), parseRgb(`#${values[i]}`), `${profile}/${slot}`)
      assert.ok(inventory.includes(`'--ods-${slot}'`), `inventory: ${slot}`)
      assert.ok(inventory.includes(`'--ods-${slot}-rgb'`), `RGB inventory: ${slot}`)
    })
  }
  for (const role of roles) assert.ok(inventory.includes(`'--ods-text-on-${role}-pressed-mix'`))
})

test('both compiled entries register spinner geometry and emit every frozen shadcn profile', () => {
  const spinner = { '--ods-spinner-static-arc': '89 200', '--ods-spinner-static-offset': '0' }
  for (const name of Object.keys(spinner)) assert.ok(ODS_TOKENS.includes(name), name)
  for (const path of ['index.css', 'layered/index.css']) {
    const core = postcss.parse(readFileSync(new URL(`../../dist/css/${path}`, import.meta.url), 'utf8'))
    const profile = postcss.parse(readFileSync(new URL(`../../dist/css/${path.replace('index.css', 'variants/shadcn.css')}`, import.meta.url), 'utf8'))
    for (const [name, value] of Object.entries(spinner)) {
      let found = false
      core.walkDecls(name, (decl) => { found ||= decl.value === value })
      assert.ok(found, `${path}: ${name} ${value}`)
    }
    const emittedValues = new Map()
    profile.walkDecls(/^--ods-shadcn-/, (decl) => {
      if (!emittedValues.has(decl.prop)) emittedValues.set(decl.prop, new Set())
      emittedValues.get(decl.prop).add(decl.value)
    })
    for (const [name, profile] of Object.entries(emitted)) {
      for (const slot of expectationSlots.filter((slot) => slot.startsWith('shadcn-'))) {
        const token = `--ods-${slot}`
        const pinned = parseRgb(profile[token])
        assert.ok([...emittedValues.get(token) ?? []].some((value) => {
          try { return parseRgb(value).every((channel, i) => channel === pinned[i]) } catch { return false }
        }), `${path}/${name}/${token}`)
      }
    }
  }
})

test('all ten full profiles match their pinned official source, including alpha, charts and sidebar aliases', () => {
  for (const palette of palettes) {
    for (const scheme of ['light', 'dark']) {
      const output = emitted[`${palette}-${scheme}`]
      for (const [slot, source] of Object.entries(sources[palette][scheme])) {
        const property = `--ods-shadcn-${slot}`
        assert.ok(ODS_TOKENS.includes(property), `inventory: ${property}`)
        assert.deepEqual(parseRgb(output[property]), sourceRgb(source), `${palette}/${scheme}/${slot}`)
      }
    }
  }
})

test('native role fills, pairs and RGB come from the same profile with exact shared Quasar roles', () => {
  for (const palette of palettes) {
    for (const scheme of ['light', 'dark']) {
      const p = emitted[`${palette}-${scheme}`]
      const expected = {
        primary: p['--ods-shadcn-primary'], secondary: p['--ods-shadcn-secondary'], accent: p['--ods-shadcn-accent'],
        // Dark destructive fills are upstream's destructive/60 composited over the background.
        negative: scheme === 'light' ? p['--ods-shadcn-destructive'] : `rgb(${mix(parseRgb(p['--ods-shadcn-destructive']), parseRgb(p['--ods-shadcn-background']), 0.6).slice(0, 3).map(Math.round).join(', ')})`, positive: scheme === 'light' ? '#15803d' : '#22c55e',
        warning: '#f59e0b', info: scheme === 'light' ? '#2563eb' : '#60a5fa',
      }
      for (const role of roles) {
        const fill = parseRgb(p[`--ods-color-${role}`])
        assert.deepEqual(fill, parseRgb(expected[role]))
        assert.deepEqual(p[`--ods-color-${role}-rgb`].split(',').map(Number), fill.slice(0, 3))
        assert.equal(p[`--q-${role}`], `var(--ods-color-${role})`)
        if (['primary', 'secondary', 'accent'].includes(role)) {
          assert.equal(p[`--ods-text-on-${role}`], p[`--ods-shadcn-${role}-foreground`])
        }
        const pair = parseRgb(p[`--ods-text-on-${role}`])
        assert.ok(contrast(pair, fill) >= 4.5, `${palette}/${scheme}/${role} on-fill`)
      }
      const negative = parseRgb(p['--ods-color-negative'])
      const candidates = ['#ffffff', '#18181b'].map(parseRgb)
      assert.equal(contrast(parseRgb(p['--ods-text-on-negative']), negative), Math.max(...candidates.map((c) => contrast(c, negative))))
      assert.equal(p['--q-dark'], undefined)
      assert.equal(p['--q-primary-rgb'], undefined)
    }
  }
})

test('quantized role text and muted text meet 4.5 on actual float-composited scheme backgrounds; strong/focus stroke meets 3', () => {
  for (const palette of palettes) {
    for (const scheme of ['light', 'dark']) {
      const p = emitted[`${palette}-${scheme}`]
      const card = parseRgb(p['--ods-shadcn-card'])
      const backgrounds = ['background', 'card', 'popover', 'muted', 'accent'].map((slot) => parseRgb(p[`--ods-shadcn-${slot}`]))
      for (const role of roles) backgrounds.push(mix(parseRgb(p[`--ods-color-${role}`]), card, 0.1))
      for (const property of ['--ods-text-muted', ...roles.map((role) => `--ods-fg-${role}`), '--ods-stroke-strong']) {
        const threshold = property === '--ods-stroke-strong' ? 3 : 4.5
        const fg = parseRgb(p[property])
        for (const bg of backgrounds) {
          assert.ok(contrast(fg, bg) >= threshold, `${palette}/${scheme}/${property}: ${contrast(fg, bg)}`)
          if (property === '--ods-stroke-strong') assert.ok(contrast(mix(fg, bg, 0.5), bg) >= 3, `${palette}/${scheme} painted focus halo`)
        }
      }
    }
  }
})

test('local emitter rebinds native surfaces, control/button/nav/material/typography/shadows without Fluent literals', () => {
  for (const p of Object.values(emitted)) {
    for (const [name, value] of Object.entries({
      'surface-0': 'var(--ods-shadcn-background)', 'surface-1': 'var(--ods-shadcn-card)',
      'surface-2': 'var(--ods-shadcn-muted)', 'surface-3': 'var(--ods-shadcn-accent)',
      'bg-card': 'var(--ods-shadcn-card)', 'bg-flyout': 'var(--ods-shadcn-popover)',
      'fg-default': 'var(--ods-text)', 'fg-brand': 'var(--ods-fg-primary)', 'fg-on-brand': 'var(--ods-text-on-primary)',
      'control-size-sm': '2rem', 'control-size-md': '2.25rem', 'control-size-lg': '2.5rem',
      'button-min-height': 'var(--ods-control-size-md)', 'button-radius': 'var(--ods-radius-control)',
      'radius-control': '0.5rem', 'card-radius': '0.875rem', 'font-size-body': '0.875rem',
      'menu-bg': 'var(--ods-shadcn-popover)', 'toolbar-bg': 'var(--ods-shadcn-background)',
      'tab-active-text': 'var(--ods-text)', 'material-regular-bg': 'var(--ods-shadcn-popover)',
      'material-regular-filter': 'none', 'card-bg': 'var(--ods-shadcn-card)',
      'card-backdrop-blur': '0px', 'field-focus-stroke': 'var(--ods-stroke-focus)',
      'fill-hover-mix': '90%', 'fill-pressed-mix': '80%', 'fill-state-base': 'var(--ods-bg-card)',
      'button-elevated-shadow': 'none',
    })) assert.equal(p[`--ods-${name}`], value, name)
    // Every var() alias emitted by the local emitter points to a declaration in
    // that emitter or the universal base contract, never an unregistered token.
    for (const value of Object.values(p)) {
      for (const ref of value.matchAll(/var\((--ods-[\w-]+)/g)) assert.ok(ODS_TOKENS.includes(ref[1]), ref[1])
    }
  }
})

test('emitter rejects unknown profiles and mathematically impossible contrast instead of hiding failure', () => {
  const options = { loadPaths: [new URL('../../', import.meta.url).pathname, new URL('../../node_modules/', import.meta.url).pathname], silenceDeprecations: ['if-function'] }
  assert.throws(() => sass.compileString("@use 'src/themes/shadcn'; .x { @include shadcn.scheme('unknown'); }", options), /Unknown shadcn profile/)
  assert.throws(() => sass.compileString("@use 'src/tokens/variants/shadcn'; .x { color: shadcn.readable(#888, (white, black), light, 7); }", options), /contrast conflict/)
  assert.throws(() => sass.compileString("@use 'src/tokens/variants/shadcn'; .x { color: shadcn.state-fill(#888, white, white, 90%, 7); }", options), /rest fill\/pair conflict/)
})

test('local state container uses inner surface over card over canvas and can be supplied to the complete emitter', () => {
  const root = new URL('../../', import.meta.url)
  const css = sass.compileString(`@use 'src/themes/shadcn'; @use 'src/tokens/variants/shadcn' as tokens; @use 'sass:map';
    .a { @include shadcn.scheme('stone', dark, true, rgba(255,255,255,.2)); }
    $profile: tokens.profile('stone', dark); $fills: tokens.role-fills($profile, dark); $pairs: tokens.role-pairs($profile, dark);
    .b { @each $role, $fill in $fills { @each $state, $weight in (hover:90%, pressed:80%) {
      --ods-color-#{$role}-#{$state}: #{tokens.state-fill($fill,map.get($pairs,$role),rgb(73.4,71,69.4),$weight)};
    } } }`, {
    loadPaths: [root.pathname, new URL('node_modules/', root).pathname], silenceDeprecations: ['if-function'],
  }).css
  const properties = (selector) => Object.fromEntries([...css.match(new RegExp(`\\.${selector} \\{([^}]+)\\}`))[1].matchAll(/(--[\w-]+): ([^;]+);/g)].map((p) => [p[1], p[2]]))
  const a = properties('a'), b = properties('b')
  for (const role of roles) {
    for (const state of ['hover', 'pressed']) assert.equal(a[`--ods-color-${role}-${state}`], b[`--ods-color-${role}-${state}`])
  }
})

test('theme modules contain declarations only; scoped selectors never target components or element tags', () => {
  const root = new URL('../../', import.meta.url)
  const source = readFileSync(new URL('../core/scss/themes/_shadcn.scss', root), 'utf8')
  assert.doesNotMatch(source, /\.q-(?:btn|card|field|menu|dialog)|!important/)
  const css = sass.compileString("@use 'src/themes/shadcn'; @include shadcn.scopes;", {
    loadPaths: [root.pathname, new URL('node_modules/', root).pathname], silenceDeprecations: ['if-function'],
  }).css
  // @use fallbacks emits the unchanged universal root contract first.
  const shadcnCss = css.slice(css.indexOf('  :is(body.ods-ui.ods-variant-shadcn'))
  for (const rule of shadcnCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!rule[1].trim().startsWith('@')) {
      assert.match(rule[1], /\.ods-variant-shadcn/)
      assert.doesNotMatch(rule[2], /(?:^|;)\s*(?!color-scheme\b)[a-z][\w-]*\s*:/)
    }
  }
  assert.match(css, /\}\s*\.ods-variant-shadcn \{\s*--q-primary:/)
})

test('final declaration map emits no overwritten fallback assignments or duplicate properties', () => {
  const root = new URL('../../', import.meta.url)
  const css = sass.compileString("@use 'src/themes/shadcn'; .aliases { @include shadcn.aliases; } .boundary { @include shadcn.boundary-aliases; }", {
    loadPaths: [root.pathname, new URL('node_modules/', root).pathname], silenceDeprecations: ['if-function'],
  }).css
  for (const block of css.matchAll(/\.(aliases|boundary) \{([^}]+)\}/g)) {
    const names = [...block[2].matchAll(/(--[\w-]+):/g)].map((m) => m[1])
    assert.equal(new Set(names).size, names.length, `${block[1]} emits duplicates`)
    if (block[1] === 'boundary') {
      for (const name of names) assert.doesNotMatch(name, /--ods-(?:radius-|control-size-|font-|line-height-|selection-|scrollbar-size|table-row-height|table-header-height)/)
      for (const required of ['--ods-fg-default','--ods-bg-card','--ods-field-label-bg','--ods-banner-text','--ods-table-header-text','--ods-material-regular-bg','--ods-card-header-bg']) assert.ok(names.includes(required), `${required} stranded`)
    }
  }
})
