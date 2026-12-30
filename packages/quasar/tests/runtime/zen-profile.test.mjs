import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compileString } from 'sass'
import { fileURLToPath } from 'node:url'
import { contrast, parseRgb, mix } from './shadcn-fixtures.mjs'
import { flattenRules } from './css-rules.mjs'

const root = new URL('../../', import.meta.url)
const loadPaths = [fileURLToPath(root), fileURLToPath(new URL('node_modules/', root))]
const compile = (source) => compileString(source, { loadPaths, style: 'compressed', silenceDeprecations: ['if-function'] }).css
const families = ['button', 'field', 'menu', 'tabs']
const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']

// Zen owns its grammar outright: the partial must compile and emit identical
// rules with every compatibility module physically absent from the program.
test('the Zen profile compiles and emits identically with no compatibility grammar loaded', () => {
  const standalone = compile(`@use 'src/css/variants/zen/components' as zen;
    @include zen.styles;`)
  const withCompatibility = compile(`@use 'src/css/variants/zen/components' as zen;
    ${families.map((family) => `@use 'src/css/components/${family}';`).join('')}
    @include zen.styles;`)
  assert.equal(standalone, withCompatibility)
  assert.ok(standalone.length > 0)
  for (const selector of ['.q-btn', '.q-field__control', '.q-tab--active', '.q-menu', '.q-toggle__track', '.q-chip', '.q-card', '.q-stepper__dot', '.q-breadcrumbs', '.q-drawer', '.q-notification', '.q-skeleton']) {
    assert.ok(standalone.includes(selector), `Zen grammar must own ${selector}`)
  }
})

test('every Zen rule is scoped to the Zen profile and borrows no other profile scope', () => {
  const css = compile(`@use 'src/css/variants/zen/components' as zen;
    @include zen.styles;`)
  for (const [path] of flattenRules(css)) {
    assert.match(path, /\.ods-variant-zen/, `unscoped Zen rule: ${path}`)
    assert.doesNotMatch(path, /ods-variant-(fluent|ink|one|term|shadcn|glass)/, `Zen borrowed another profile scope: ${path}`)
  }
})

// Independence is behavioural, not just textual: no Fluent focus bar or rail,
// no Ink drawn rule, and frost on floating panes only.
test('Zen declares no inherited Fluent focus bar, rail or Ink sketch treatment', () => {
  const css = compile(`@use 'src/css/variants/zen/components' as zen;
    @include zen.styles;`)
  for (const pattern of [/tab-active-rail/, /border-image/, /repeating-linear-gradient/]) {
    assert.doesNotMatch(css, pattern, `Zen must not inherit ${pattern}`)
  }
  // A bottom-edge focus bar is painted on the field control's ::after; Zen
  // removes that pseudo entirely and rings the whole control instead.
  assert.match(css, /\.q-field__control::after\{content:none\}|\.q-field__control::before,[^{]*::after\{content:none\}/)
  assert.match(css, /\.q-field--focused .q-field__control\{[^}]*outline:/)
  // Where a raised key cannot sit, the active tab is a short drawn underline, never a full-width rail.
  assert.match(css, /\.q-tabs--horizontal \.q-tab>\.q-tab__indicator\{inset-inline:calc\(50% - 0?\.75rem\)/)
})

const frostedPanes = ['.q-menu', '.q-footer:not(:is(.bg-primary,.bg-secondary,.bg-accent,.bg-positive,.bg-negative,.bg-warning,.bg-info,.bg-dark))>.q-tabs:not(:is(.bg-primary,.bg-secondary,.bg-accent,.bg-positive,.bg-negative,.bg-warning,.bg-info,.bg-dark))', '.q-page-sticky--shrink>div>.q-toolbar:not([class*=bg-])']
test('frost stays on floating panes, behind @supports, with an opaque fallback in every calmer mode', () => {
  const rules = flattenRules(compile(`@use 'src/css/variants/zen/components' as zen;
    @include zen.styles;`)).map(([path, body]) => [path.replaceAll('"', ''), body])
  const panes = (scope) => frostedPanes.map((pane) => `${scope} ${pane}`).join(',')
  const reading = '.ods-variant-zen.ods-reading:is(.ods-ui,.ods-ui *)'
  const frosted = rules.filter(([, body]) => /backdrop-filter:\s*(?!none)/.test(body))
  assert.equal(frosted.length, 1)
  assert.match(frosted[0][0], /@supports[^.]*backdrop-filter/)
  assert.ok(frosted[0][0].endsWith(panes(zenSelector)), frosted[0][0])
  const opaque = rules.filter(([path, body]) => (path.endsWith(panes(zenSelector)) || path.endsWith(panes(reading))) && /background:var\(--ods-surface-transient\)/.test(body) && /(^|;)backdrop-filter:none/.test(body))
  assert.equal(opaque.length, 2)
  for (const query of ['prefers-reduced-transparency: reduce', 'prefers-contrast: more', 'forced-colors: active']) {
    assert.ok(opaque.some(([path]) => path.replace(/:\s*/g, ': ').includes(query)), query)
  }
  assert.ok(opaque.some(([path]) => path === panes(reading)))
})

// Reading presentation is an explicit class, removes decorative depth and
// motion, and keeps every boundary. It claims nothing about e-paper hardware.
test('the .ods-reading modifier removes depth and motion while every Zen boundary survives', () => {
  const css = compile(`@use 'src/css/variants/zen/components' as zen;
    @include zen.styles;`)
  const reading = flattenRules(css).filter(([path]) => path.includes('.ods-reading'))
  assert.ok(reading.length >= 3)
  for (const [path] of reading) {
    assert.match(path, /\.ods-variant-zen\.ods-reading/, `reading rules stay scoped to Zen: ${path}`)
  }
  const declarations = reading.map(([, body]) => body.replace(/:\s+/g, ':').replaceAll('rgba(0,0,0,0)', 'transparent')).join(';')
  for (const removed of ['box-shadow:none', 'transition:none', 'animation:none', 'backdrop-filter:none']) {
    assert.ok(declarations.includes(removed), `reading must set ${removed}`)
  }
  // Faces are flat: there is no gradient to take away.
  assert.doesNotMatch(css, /gradient\(/)
  // Every depth token the grammar draws with goes blank, on the root and on local-dark surfaces.
  const depths = new Set([...css.matchAll(/box-shadow:\s*([^;}]+)/g)].flatMap(([, value]) => [...value.matchAll(/var\((--(?:_ods-zen|ods-shadow)[\w-]+)/g)].map((match) => match[1])))
  assert.ok(depths.size >= 6)
  const blanked = (depth) => {
    if (declarations.includes(`${depth}:0 0 transparent`)) return true
    // A forwarding token is blank when everything it can point at is.
    const values = [...css.matchAll(new RegExp(`${depth}:\\s*([^;}]+)`, 'g'))].map(([, value]) => value.trim()).filter((value) => !['initial', 'none'].includes(value))
    return values.every((value) => /^var\(--/.test(value) && [...value.matchAll(/var\((--(?:_ods-zen|ods-shadow)[\w-]+)/g)].every((match) => blanked(match[1])))
  }
  // Only buttons read --_ods-zen-depth, and reading drops their shadow whole.
  depths.delete('--_ods-zen-depth')
  for (const depth of depths) assert.ok(blanked(depth), `reading must blank ${depth}`)
  assert.doesNotMatch(declarations, /border(-[a-z]+)?:\s*(none|0)/, 'reading must not remove a Zen boundary')
  assert.doesNotMatch(css, /@media\b[^{}]*\{[^{}]*\.ods-reading|pointer:|hover:|-webkit-min-device|monochrome|update:/)
})

// ── Contrast is a hard gate, computed from the shipped token values ──────────
const schemes = ['light', 'dark']
function zenTokens(scheme) {
  const keys = [
    ...[0, 1, 2, 3].map((step) => `surface-${step}`), 'text', 'text-strong', 'text-muted', 'stroke-strong', 'border', 'focus', 'hover', ...roles,
  ]
  const css = compile(`@use 'sass:map';@use 'src/tokens/default' as t;
    $zen: map.get(t.$variants, zen, ${scheme});
    .probe{${keys.map((key) => `--${key}:#{map.get($zen, '${key}')};`).join('')}
    ${['brand', 'accent', 'positive', 'warning', 'negative', 'info', 'focus-block', 'transient'].map((wash) => `--soft-${wash}:#{map.get($zen, soft, ${wash})};`).join('')}
    --on-fill:#{map.get($zen, on-fill, primary)};}`)
  return Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;}]+)/g)].map((match) => [match[1], match[2].trim()]))
}

// The variant emitter pins hover/pressed fills to these mixes over fg-strong,
// and keeps the on-fill text unmixed at pressed (text-on-fill-pressed-mix 100%).
const FILL_STATES = { default: 1, hover: 0.88, pressed: 0.76 }
const ROLE_FG_MIX = 0.8

for (const scheme of schemes) {
  test(`Zen ${scheme} text and on-fill pairings all clear 4.5:1`, () => {
    const token = zenTokens(scheme)
    const strong = parseRgb(token['text-strong'])
    const failures = []
    let checked = 0
    const check = (pair, a, b, minimum = 4.5) => {
      const ratio = contrast(a, b)
      checked++
      if (ratio < minimum) failures.push(`${pair}: ${ratio.toFixed(3)} < ${minimum}`)
    }
    for (const step of [0, 1, 2, 3]) {
      check(`text/surface-${step}`, parseRgb(token.text), parseRgb(token[`surface-${step}`]))
      check(`text-strong/surface-${step}`, strong, parseRgb(token[`surface-${step}`]))
    }
    check('text/hover', parseRgb(token.text), parseRgb(token.hover))
    check('text-muted/hover', parseRgb(token['text-muted']), parseRgb(token.hover))
    for (const step of [0, 1, 2, 3]) check(`text-muted/surface-${step}`, parseRgb(token['text-muted']), parseRgb(token[`surface-${step}`]))
    for (const wash of ['brand', 'accent', 'positive', 'warning', 'negative', 'info', 'focus-block', 'transient']) {
      check(`text/soft-${wash}`, parseRgb(token.text), parseRgb(token[`soft-${wash}`]))
      // The chosen colour is too strong for muted text: the grammar rebinds it there (tested below).
      check(`text-muted/soft-${wash}`, wash === 'focus-block' ? strong : parseRgb(token['text-muted']), parseRgb(token[`soft-${wash}`]))
    }
    for (const role of roles) {
      const fill = parseRgb(token[role])
      for (const [state, proportion] of Object.entries(FILL_STATES)) {
        check(`on-fill/${role}-${state}`, parseRgb(token['on-fill']), mix(fill, strong, proportion))
      }
      const foreground = mix(fill, strong, ROLE_FG_MIX)
      for (const step of [0, 1, 2, 3]) check(`fg-${role}/surface-${step}`, foreground, parseRgb(token[`surface-${step}`]))
      // `secondary` has no role wash in any profile, so there is no pair to check.
      const wash = role === 'primary' ? 'brand' : role
      if (token[`soft-${wash}`]) check(`fg-${role}/soft-${wash}`, foreground, parseRgb(token[`soft-${wash}`]))
    }
    assert.deepEqual(failures, [], `${checked} ${scheme} pairings checked`)
    assert.ok(checked >= 70, `${checked} pairings`)
  })

  test(`Zen ${scheme} state and contrast-mode strokes clear 3:1 on every surface and wash`, () => {
    const token = zenTokens(scheme)
    const stroke = parseRgb(token['stroke-strong'])
    const failures = []
    let checked = 0
    for (const key of [0, 1, 2, 3].map((step) => `surface-${step}`)
      .concat(['brand', 'accent', 'positive', 'warning', 'negative', 'info', 'focus-block', 'transient'].map((wash) => `soft-${wash}`))) {
      const ratio = contrast(key === 'soft-focus-block' ? parseRgb(token.text) : stroke, parseRgb(token[key]))
      checked++
      if (ratio < 3) failures.push(`stroke-strong/${key}: ${ratio.toFixed(3)} < 3`)
    }
    // Role fills are their own boundary, so they carry the same minimum.
    for (const role of roles) {
      const ratio = contrast(parseRgb(token[role]), parseRgb(token['surface-0']))
      checked++
      if (ratio < 3) failures.push(`${role}/surface-0: ${ratio.toFixed(3)} < 3`)
    }
    assert.deepEqual(failures, [], `${checked} ${scheme} boundary pairings checked`)
  })
}

test('on the chosen colour, muted text and strong edges take the main ink', () => {
  const rebound = flattenRules(compile(zenProgram())).filter(([, body]) => /--ods-fg-muted: ?var\(--ods-fg-strong\)/.test(body) && /--ods-stroke-strong: ?var\(--ods-fg-default\)/.test(body))
  assert.equal(rebound.length, 1)
  for (const chosen of ['.q-item--active', '.q-tree__node--selected', '.q-table tr.selected', '.ods-option-group--card .ods-active']) assert.ok(rebound[0][0].includes(chosen), chosen)
})

test('hover, chosen and warning are three colours, and no zen rule paints a hover or a choice with the warning', () => {
  const css = compile(zenProgram())
  for (const [path, body] of flattenRules(css)) if (/:hover|--active|selected/.test(path) && !/q-rating/.test(path)) assert.doesNotMatch(body, /background[^;]*warning/, path)
  const distance = (a, b) => Math.hypot(...a.slice(0, 3).map((v, i) => v - b[i]))
  for (const scheme of schemes) {
    const token = zenTokens(scheme)
    const [hover, chosen, warning] = [token.hover, token['soft-focus-block'], token['soft-warning']].map(parseRgb)
    for (const [label, a, b] of [['hover/chosen', hover, chosen], ['hover/warning', hover, warning], ['chosen/warning', chosen, warning]]) {
      assert.ok(distance(a, b) >= 18, `${scheme} ${label}: ${distance(a, b).toFixed(1)}`)
    }
  }
})

// ── Negative controls ───────────────────────────────────────────────────────
// Selector-set equality proves nothing, so the independence checks above are
// only trustworthy if a deliberately corrupted profile makes them fail.
const zenProgram = (extra = '') => `@use 'src/css/variants/zen/components' as zen;
  @include zen.styles; ${extra}`

test('a deliberately cross-profile-corrupted control fails the Zen scope check', () => {
  const corrupt = compile(zenProgram(`
    :is(.ods-ui.ods-variant-fluent, .ods-ui .ods-variant-fluent) .q-btn { border-radius: 12px; }
    .ods-ui .q-tab__indicator { background: red; }`))
  const paths = flattenRules(corrupt).map(([path]) => path)
  assert.ok(paths.some((path) => !/\.ods-variant-zen/.test(path)), 'the corrupted control must contain an unscoped rule')
  assert.ok(paths.some((path) => /ods-variant-fluent/.test(path)), 'the corrupted control must borrow another profile scope')
  assert.throws(() => {
    for (const path of paths) {
      assert.match(path, /\.ods-variant-zen/)
      assert.doesNotMatch(path, /ods-variant-(fluent|ink|one|term|shadcn|glass)/)
    }
  }, 'the scope check must reject the corrupted control')
})

// A `dark` prop on a light page inverts by rebinding the alias tokens and
// treats --ods-surface-N as the value it inverts from. A profile that paints
// straight from --ods-surface-N therefore keeps its light face under a
// local-dark surface while the text flips, which measured 1.00:1 before this
// gate existed.
test('Zen paints every surface through a rebindable alias, never a raw --ods-surface-N', () => {
  const bundle = compile("@use 'src/css/index.scss';")
  const offenders = []
  for (const [path, declarations] of flattenRules(bundle)) {
    if (!/\.ods-variant-zen/.test(path)) continue
    for (const declaration of declarations.split(';')) {
      if (!/^(background|background-color|--_ods-zen-face)\s*:/.test(declaration.trim())) continue
      if (/var\(--ods-surface-[0-9]/.test(declaration)) offenders.push(`${path}{${declaration.trim()}}`)
    }
  }
  assert.deepEqual(offenders, [])
})

test('with the compatibility grammar removed the Zen field still paints its own well in every state', () => {
  const css = compile(zenProgram())
  for (const expected of [
    /\.q-field__control\{[^}]*background:var\(--ods-control-fill-default\)/,
    /\.q-field__control:hover\{background:var\(--ods-control-fill-default\);box-shadow:var\(--_ods-zen-sink, ?var\(--_ods-zen-inset-lift\)\)\}/,
    /\.q-field--focused \.q-field__control\{[^}]*background:var\(--ods-control-fill-default\)/,
  ]) assert.match(css, expected)
})

// ── Depth model ──────────────────────────────────────────────────────────────
// Raised faces lift, wells recess, pressed recedes; the scheme tokens carry that
// contract and the grammar must never add lift on press.
const tokenCss = compile("@use 'src/themes/default';")
function zenScope(dark) {
  const blocks = [...tokenCss.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
    .filter(([, selector]) => dark ? /\.ods-theme-dark\.ods-variant-zen/.test(selector) : selector.trim() === '.ods-variant-zen')
  return Object.fromEntries(blocks.flatMap(([, , body]) => [...body.matchAll(/(--[\w-]+):([^;]+)/g)].map((m) => [m[1], m[2].trim()])))
}

for (const dark of [false, true]) {
  test(`Zen ${dark ? 'dark' : 'light'} depth tokens: lifts are outset, wells and press are inset`, () => {
    const scope = zenScope(dark)
    for (const lift of ['--ods-shadow-sm', '--_ods-zen-lift-2', '--_ods-zen-lift-3', '--_ods-zen-lift-4', '--ods-shadow-md', '--ods-shadow-lg']) {
      assert.ok(scope[lift], `${lift} is emitted`)
      assert.doesNotMatch(scope[lift], /inset/, `${lift} lifts`)
    }
    for (const recess of ['--_ods-zen-inset', '--_ods-zen-inset-lift', '--_ods-zen-press']) {
      assert.ok(scope[recess], `${recess} is emitted`)
      for (const layer of selectorList(scope[recess])) assert.match(layer, /inset/, `${recess} recesses: ${layer}`)
    }
    // Quiet at rest, clearly stronger under the pointer.
    const strength = (name) => Math.max(...[...scope[name].matchAll(/zen-shade\),\s*([\d.]+)\)/g)].map((m) => Number(m[1])))
    for (const [rest, over] of [['--ods-shadow-sm', '--_ods-zen-lift-2'], ['--_ods-zen-lift-3', '--_ods-zen-lift-4'], ['--_ods-zen-inset', '--_ods-zen-inset-lift']]) {
      assert.ok(strength(over) >= strength(rest) * 1.3, `${over} ${strength(over)} against ${rest} ${strength(rest)}`)
    }
  })
}

test('Zen soft fills stay visible: the wash on the page, the row selection on a sheet', () => {
  for (const scheme of schemes) {
    const css = compile(`@use 'sass:map';@use 'src/tokens/default' as t; $zen: map.get(t.$variants, zen, ${scheme});
      .probe{--page:#{map.get($zen, 'surface-1')};--sheet:#{map.get($zen, 'surface-0')};--wash:#{map.get($zen, soft, brand)};--row:#{map.get($zen, soft, focus-block)};}`)
    const token = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;}]+)/g)].map((match) => [match[1], parseRgb(match[2].trim())]))
    for (const [fill, behind] of [['wash', 'page'], ['wash', 'sheet'], ['row', 'sheet']]) {
      const ratio = contrast(token[fill], token[behind])
      assert.ok(ratio >= 1.12, `${scheme} ${fill} on ${behind}: ${ratio.toFixed(3)}`)
    }
  }
})

test('Zen pressed states recede: an inset shadow and no upward travel', () => {
  const css = compile(zenProgram())
  const pressed = flattenRules(css).filter(([path]) => /:active/.test(path))
  assert.ok(pressed.length >= 4)
  for (const [path, body] of pressed) {
    assert.doesNotMatch(body, /translateY\(-/, `pressed must not lift: ${path}`)
    assert.doesNotMatch(body, /--_ods-zen-lift|--ods-shadow-(md|lg)/, `pressed must not add elevation: ${path}`)
  }
  assert.match(css, /\.q-btn:not\(\.disabled\):active\{[^}]*--_ods-zen-depth: ?var\(--_ods-zen-press\)/)
})

test('Zen focus pairs the glow with a real outline or boundary, never the glow alone', () => {
  const rules = flattenRules(compile(zenProgram()))
  const glows = rules.filter(([, body]) => /0 0 0 0?\.25rem color-mix\(in srgb, ?var\(--ods-stroke-(focus|error)\)/.test(body))
  assert.ok(glows.length >= 2)
  for (const [path, body] of glows) {
    // QBtn already carries the shared 2px outline through the importance channel.
    if (/\.q-btn:focus-visible$/.test(path)) continue
    assert.match(body, /outline(-color)?:/, `glow without a boundary: ${path}`)
  }
})

const zenSelector = '.ods-variant-zen:is(.ods-ui,.ods-ui *)'
// Notify and soft banners must stay out: the shared layer repaints them as neutral washes.
const paintedSurface = ':is(:is(.bg-primary,.bg-secondary,.bg-accent,.bg-positive,.bg-negative,.bg-warning,.bg-info,.bg-dark),.q-bar--dark)'
  + ':not(.q-btn,.q-chip,.q-badge,.q-toggle__track,.q-slider__selection,.q-notification,.q-banner:where(.bg-positive,.bg-negative,.bg-warning,.bg-info))'
const paintedTargets = ['', ' :is(.q-tab:not(.disabled),.q-tab__indicator,.q-tabs__arrow)', ' .q-chip--outline:not(.disabled)',
  ' .q-btn:is(.q-btn--flat,.q-btn--outline):not(:is(.bg-primary,.bg-secondary,.bg-accent,.bg-positive,.bg-negative,.bg-warning,.bg-info,.bg-dark),.q-btn-toggle *,.disabled):not(.q-pagination [aria-current=page].q-btn--flat)']
const selectorList = (path) => {
  const selectors = ['']
  let depth = 0
  for (const character of path) {
    if (character === ',' && depth === 0) { selectors.push(''); continue }
    depth += character === '(' ? 1 : character === ')' ? -1 : 0
    selectors[selectors.length - 1] += character
  }
  return selectors
}

test('Zen routes only native color, focus and transparent chrome overrides through the importance layer', () => {
  const css = compile(zenProgram())
  assert.doesNotMatch(css, /@import|@layer/)
  const layered = compile(`@use 'src/css/importance' with ($layered: true);${zenProgram()}`)
  const important = (source) => flattenRules(source).flatMap(([path, body]) =>
    body.split(';').filter((declaration) => declaration.includes('!important')).map((declaration) => [path, declaration]))
  const rules = important(css)
  assert.ok(rules.length > 0)
  for (const [path, declaration] of rules) {
    if (declaration.startsWith('background-color:')) {
      assert.match(path, /prefers-reduced-transparency:\s*reduce/)
      assert.match(path, /\.bg-transparent/)
      assert.match(declaration, /^background-color:var\(--_ods-zen-surface-fill,/)
    } else if (declaration.startsWith('outline:') && path === `${zenSelector} .q-btn:focus-visible`) {
      // Restores the 0.11 shared button outline that ab22671 removed; only !important beats QBtn's `.no-outline`.
      assert.match(declaration, /^outline:var\(--ods-focus-ring-width\) solid var\(--ods-stroke-focus\)\s*!important/i)
    } else if (declaration.startsWith('outline:')) {
      assert.match(path, /\.q-field__focusable-action:focus-visible$/)
      assert.match(declaration, /^outline:var\(--ods-focus-ring-width\) solid currentColor\s*!important/i)
    } else if (/prefers-reduced-transparency/.test(path)) {
      assert.match(path, /\.bg-transparent/)
      assert.match(declaration, /^color:var\(--_ods-zen-surface-ink, ?var\(--ods-fg-default\)\)\s*!important/)
    } else if (/^color:#fff\s*!important/i.test(declaration)) {
      assert.equal(path, `${zenSelector} .q-chip.bg-dark`)
    } else {
      assert.match(declaration, /^color:var\(--_ods-zen-surface-ink,/)
      for (const selector of selectorList(path)) {
        assert.ok(selector.startsWith(`${zenSelector} ${paintedSurface}`), `important ink outside a painted surface: ${selector}`)
        assert.ok(paintedTargets.includes(selector.slice(zenSelector.length + paintedSurface.length + 1)), `unexpected important ink target: ${selector}`)
      }
    }
  }
  assert.equal(important(layered).length, rules.length)
  for (const [path] of important(layered)) assert.match(path, /@layer ods-important/)
})

// Inverted ink surfaces (tooltip, value bubble, dock stop) and the switch glyphs.
for (const scheme of schemes) {
  test(`Zen ${scheme} inverted pills and switch glyphs clear their minimums`, () => {
    const token = zenTokens(scheme)
    const strong = parseRgb(token['text-strong'])
    const raised = parseRgb(token['surface-0'])
    const failures = []
    const check = (pair, a, b, minimum) => { const ratio = contrast(a, b); if (ratio < minimum) failures.push(`${pair}: ${ratio.toFixed(3)} < ${minimum}`) }
    check('raised text on ink pill', raised, strong, 4.5)
    check('switch on glyph', parseRgb(token['on-fill']), parseRgb(token.primary), 3)
    for (const step of [0, 1, 2, 3]) check(`switch off glyph/surface-${step}`, parseRgb(token['text-muted']), parseRgb(token[`surface-${step}`]), 3)
    const focus = parseRgb(token.focus)
    for (const step of [0, 1, 2, 3]) check(`focus outline/surface-${step}`, focus, parseRgb(token[`surface-${step}`]), 3)
    assert.deepEqual(failures, [])
  })
}
