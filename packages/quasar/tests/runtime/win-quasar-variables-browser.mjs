// Frozen-win oracle for the compile-time layer (architecture §2.4): Quasar's real Sass is built
// with each side's own package `quasar-variables` (never the stock dist CSS), loaded under that
// side's own ODS entries, and compared as win computed paint. The stock-Quasar proofs stay in
// native-role-browser.mjs / native-behavior-browser.mjs; this is the only gate that catches a
// `src/quasar.variables.scss` or token change moving win away from the pinned 0.11 look.
//
// Usage: node tests/runtime/win-quasar-variables-browser.mjs [--compile-only]
//   --compile-only  materialize the baseline, compile both sides, run the variable/input probe and
//                   the static declaration inventories. No browser, no lock.
//   default         the above plus the Chromium comparison. Every Chromium run here is serialized
//                   behind flock /tmp/qds-playwright.lock and refuses to start under 2 GiB free.
//
// Env: ODS_CANDIDATE_REF=<git ref> compares a committed tip instead of the working tree;
//      ODS_WIN_VARS_REPORT=<path> moves the JSON drift report; ODS_PLAYWRIGHT_LOCK=<path>
//      moves the lock. Win drift is a gate failure: fix under win scope, do not rebaseline.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { compile, compileString } from 'sass'
import postcss from 'postcss'
import { listFiles, renameText } from '../../../../scripts/rename-prefix.mjs'

const BASELINE_REF = '8525f22'
const LOCK = process.env.ODS_PLAYWRIGHT_LOCK ?? '/tmp/qds-playwright.lock'
const LOCK_WAIT_SECONDS = Number(process.env.ODS_PLAYWRIGHT_LOCK_WAIT ?? 1800)
const MIN_MEMORY_KIB = 2 * 1024 * 1024
const REPORT = process.env.ODS_WIN_VARS_REPORT ?? '/tmp/ods-win-quasar-variables-drift.json'

// Declared changes: value-exact per scheme, so any other value or row still fails, and every
// declared transition must appear in every scope pair of its scheme, so a stale entry fails too.
// owner exception to the 0.11.0 freeze, 0.12: readable/contrast/opaque/solid cards paint their own fill in win.
const CARD_GRADIENT = 'linear-gradient(135deg, rgba(255, 255, 255, 0.03), rgba(0, 0, 0, 0) 72%), none'
const CARD_FILLS = [
  [['#card-readable.ods-card', '#card-contrast.ods-card'], 'color(srgb 1 1 1)', 'color(srgb 0.160784 0.160784 0.160784)'],
  [['#card-opaque.ods-card', '#card-solid-modifier.ods-card'], 'rgb(255, 255, 255)', 'rgb(41, 41, 41)'],
]
const DECLARED = new Map(CARD_FILLS.flatMap(([samples, light, dark]) => samples.flatMap((sample) => [
  [`light|${sample}|background-color`, ['rgba(255, 255, 255, 0.7)', light]],
  [`light|${sample}|background-image`, ['none', CARD_GRADIENT]],
  [`dark|${sample}|background-color`, ['rgba(255, 255, 255, 0.05)', dark]],
  [`dark|${sample}|background-image`, ['none', CARD_GRADIENT]],
])))
// Field icons are at least 24px on touch, so the text beside them is narrower.
const DECLARED_TOUCH = new Map([['#field-outlined .q-field__native|width', ['924px', '916px']]])
const touchKey = (row) => `${row.sample}|${row.property}`
const declaredKey = (row) => `${row.scope.split('/')[1]}|${row.sample}|${row.property}`
const declared = (row) => {
  const values = (row.scope.endsWith('/coarse/core') && DECLARED_TOUCH.get(touchKey(row))) || DECLARED.get(declaredKey(row))
  return Boolean(values) && normalize(row.baseline) === normalize(values[0]) && normalize(row.candidate) === normalize(values[1])
}

const root = new URL('../../', import.meta.url)
const repo = fileURLToPath(root)
const require = createRequire(import.meta.url)
const quasarVersion = JSON.parse(readFileSync(path.join(repo, 'node_modules/quasar/package.json'), 'utf8')).version
const quasarCss = path.join(repo, 'node_modules/quasar/src/css')
const quasarSassEntry = path.join(quasarCss, 'index.sass')
const qwindowCss = path.join(repo, '../../apps/gallery/node_modules/@quasar/quasar-ui-qwindow/dist/index.css')
assert.ok(existsSync(quasarSassEntry), `Quasar Sass sources are missing at ${quasarSassEntry}; install the workspace dependencies (quasar@${quasarVersion})`)

const SASS = {
  style: 'compressed',
  loadPaths: [path.join(repo, 'node_modules')],
  quietDeps: true,
  silenceDeprecations: ['if-function', 'import', 'global-builtin', 'color-functions', 'mixed-decls'],
}

const normalize = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
const short = (value, limit = 90) => {
  const text = String(value ?? '∅').replace(/\s+/g, ' ')
  return text.length > limit ? `${text.slice(0, limit)}…` : text
}

// ── sides ─────────────────────────────────────────────────────────────
// The candidate is the working tree so uncommitted F2 edits are guarded; the baseline is the
// pinned 0.11 ref materialized from git, never from dist/.
function materialize(ref) {
  const dir = path.join(os.tmpdir(), `ods-win-quasar-variables-${ref}`)
  const stamp = path.join(dir, '.stamp')
  const want = `${ref}\nquasar@${quasarVersion}`
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== want) {
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    const tree = spawnSync('git', ['-C', repo, 'cat-file', '-e', `${ref}:packages/quasar/src`]).status === 0 ? 'packages/quasar/src' : 'src'
    const archive = spawnSync('git', ['-C', path.join(repo, '../..'), 'archive', '--prefix=src/', `${ref}:${tree}`], { maxBuffer: 256 * 1024 * 1024 })
    if (archive.status !== 0) {
      throw new Error(`git archive ${ref} src failed (${archive.stderr?.toString().trim() || archive.error}). In the main checkout run: git fetch origin release/0.11`)
    }
    const extract = spawnSync('tar', ['-x', '-C', dir], { input: archive.stdout })
    if (extract.status !== 0) throw new Error(`extracting the ${ref} baseline failed: ${extract.stderr?.toString().trim()}`)
    // 0.x refs are compared through the qds → ods rename map.
    for (const file of listFiles(dir, false)) {
      const buf = readFileSync(path.join(dir, file))
      if (!buf.subarray(0, 8000).includes(0)) writeFileSync(path.join(dir, file), renameText(buf.toString('utf8')))
    }
    writeFileSync(stamp, want)
  }
  const src = path.join(dir, 'src')
  assert.ok(existsSync(path.join(src, 'quasar.variables.scss')), `baseline ${ref} has no src/quasar.variables.scss in ${src}`)
  return src
}

const sides = {
  baseline: { label: `baseline ${BASELINE_REF} (0.11)`, src: materialize(BASELINE_REF) },
  candidate: process.env.ODS_CANDIDATE_REF
    ? { label: `candidate ${process.env.ODS_CANDIDATE_REF}`, src: materialize(process.env.ODS_CANDIDATE_REF) }
    : { label: 'candidate working tree', src: path.join(repo, 'src') },
}

function sass(fn, side) {
  try {
    return fn()
  } catch (cause) {
    throw new Error(`${side.label}: Sass build failed: ${String(cause.message).replace(/\s+$/, '')}`)
  }
}

const compileFile = (file, side) => sass(() => {
  assert.ok(existsSync(file), `${side.label}: missing Sass entry ${file}`)
  return compile(file, SASS).css
}, side)

// Exactly what @quasar/vite-plugin prepends for a consumer (`@import '<sassVariables>'` then
// `@import 'quasar/src/css/variables.sass'`), so this is the real adoption path and not stock CSS.
const compileNative = (side) => sass(() => compileString([
  `@import '${path.join(side.src, 'quasar.variables.scss')}';`,
  `@import '${path.join(quasarCss, 'variables.sass')}';`,
  `@import '${path.join(quasarSassEntry)}';`,
].join('\n'), { ...SASS, syntax: 'scss', url: pathToFileURL(path.join(repo, 'win-quasar-variables-native.scss')) }).css, side)

// §2.4 inventory of the compile-time inputs that reach native Quasar CSS, resolved on each side.
const PROBE_VARS = [
  'primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info',
  'dark', 'dark-page', 'separator-color', 'separator-dark-color',
  'generic-border-radius', 'button-border-radius', 'button-push-border-radius', 'button-rounded-border-radius',
  'input-border-radius', 'field-border-radius', 'tooltip-border-radius',
  'button-padding', 'button-dense-padding', 'button-font-weight', 'button-font-size', 'button-line-height',
  'button-text-transform', 'button-shadow', 'button-shadow-active', 'button-transition',
  'tooltip-color', 'tooltip-background',
  'body-font-size', 'body-line-height', 'typography-font-family',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'subtitle1', 'subtitle2', 'body1', 'body2', 'caption', 'overline',
  'chip-height', 'chip-font-size', 'avatar-content-font-size', 'bar-height', 'bar-dense-height',
  ...Array.from({ length: 24 }, (_, i) => i + 1).flatMap((level) => [
    `shadow-${level}`, `shadow-up-${level}`, `dark-shadow-${level}`, `dark-shadow-up-${level}`,
  ]),
]

function inputProbe(side) {
  const css = sass(() => compileString([
    `@import '${path.join(side.src, 'quasar.variables.scss')}';`,
    `@import '${path.join(quasarCss, 'variables.sass')}';`,
    `ods-inputs {`,
    // Maps (the type styles, button shadows) are not valid CSS values, so every input is
    // serialized through inspect() and compared as text.
    ...PROBE_VARS.map((name) => `  ${name}: #{inspect($${name})};`),
    `}`,
  ].join('\n'), { ...SASS, syntax: 'scss', url: pathToFileURL(path.join(repo, 'win-quasar-variables-inputs.scss')) }).css, side)
  const values = {}
  postcss.parse(css).walkDecls((decl) => { values[decl.prop] = decl.value })
  const missing = PROBE_VARS.filter((name) => !(name in values))
  assert.deepEqual(missing, [], `${side.label}: the variables probe resolved nothing for ${missing.join(', ')}`)
  return values
}

function buildSide(side) {
  const native = compileNative(side)
  const entries = {
    unlayered: {
      qds: compileFile(path.join(side.src, 'css/index.scss'), side),
      extension: compileFile(path.join(side.src, 'css/extensions/qwindow.scss'), side),
    },
    layered: {
      qds: compileFile(path.join(side.src, 'css/index.layered.scss'), side),
      extension: compileFile(path.join(side.src, 'css/extensions/qwindow.layered.scss'), side),
    },
  }
  // Bootstrap proof: the built native CSS must carry this side's resolved role value, and the
  // stock vendor bundle must not silently masquerade as the Sass adoption.
  const built = /--q-primary:\s*([^;}]+)/.exec(native)?.[1]?.trim()
  const stock = /--q-primary:\s*([^;}]+)/.exec(readFileSync(path.join(repo, 'node_modules/quasar/dist/quasar.prod.css'), 'utf8'))?.[1]?.trim()
  const expected = side.inputs.primary
  assert.equal(built, normalize(expected), `${side.label}: Quasar's Sass did not take the package quasar-variables (--q-primary ${built} != probe ${expected})`)
  for (const [name, entry] of Object.entries(entries)) {
    assert.ok(entry.qds.length > 10_000, `${side.label}: ${name} entry compiled to ${entry.qds.length} bytes`)
    assert.equal(name === 'layered', /@layer ods-important/.test(entry.qds), `${side.label}: ${name} entry layer statements are wrong`)
  }
  return { native, entries, stock, built }
}

for (const side of Object.values(sides)) {
  side.inputs = inputProbe(side)
  side.built = buildSide(side)
}

// ── static declaration inventories (non-browser diagnostics) ──────────
function inventory(css) {
  const map = new Map()
  postcss.parse(css).walkDecls((decl) => {
    const rule = decl.parent
    if (!rule || rule.type !== 'rule') return
    const chain = []
    for (let node = rule.parent; node && node.type === 'atrule'; node = node.parent) chain.unshift(`${node.name}(${node.params})`)
    const scope = chain.length ? `${chain.join(' ')} ` : ''
    for (const selector of rule.selectors) map.set(`${scope}${selector} {${decl.prop}}`, `${decl.value}${decl.important ? ' !important' : ''}`)
  })
  return map
}

function inventoryDiff(before, after) {
  const rows = []
  for (const [key, value] of after) {
    if (!before.has(key)) rows.push({ key, prop: /\{([^}]+)\}$/.exec(key)[1], kind: 'added', baseline: null, candidate: value })
    else if (before.get(key) !== value) rows.push({ key, prop: /\{([^}]+)\}$/.exec(key)[1], kind: 'changed', baseline: before.get(key), candidate: value })
  }
  for (const [key, value] of before) if (!after.has(key)) rows.push({ key, prop: /\{([^}]+)\}$/.exec(key)[1], kind: 'removed', baseline: value, candidate: null })
  return rows
}

const changedInputs = PROBE_VARS.filter((name) => normalize(sides.baseline.inputs[name]) !== normalize(sides.candidate.inputs[name]))
  .map((name) => ({ name, baseline: sides.baseline.inputs[name], candidate: sides.candidate.inputs[name] }))
for (const name of ['input-border-radius', 'field-border-radius']) {
  assert.equal(sides.candidate.inputs[name], sides.baseline.inputs[name], `$${name} must keep win's 0.11 value for native-only consumers`)
}
const nativeDiff = inventoryDiff(inventory(sides.baseline.built.native), inventory(sides.candidate.built.native))
const entryDiff = Object.fromEntries(Object.keys(sides.baseline.built.entries).map((adoption) => [
  adoption, inventoryDiff(inventory(sides.baseline.built.entries[adoption].qds), inventory(sides.candidate.built.entries[adoption].qds)),
]))
const extensionDiff = Object.fromEntries(Object.keys(sides.baseline.built.entries).map((adoption) => [
  adoption, inventoryDiff(inventory(sides.baseline.built.entries[adoption].extension), inventory(sides.candidate.built.entries[adoption].extension)),
]))
const propsByKind = (rows) => [...new Set(rows.map((row) => row.prop))].sort()

function printInventories() {
  console.log(`sides: ${sides.baseline.label} (${sides.baseline.src}) vs ${sides.candidate.label} (${sides.candidate.src}) on quasar@${quasarVersion}`)
  console.log(`native CSS built from package quasar-variables: ${sides.baseline.built.native.length} -> ${sides.candidate.built.native.length} bytes; --q-primary ${sides.baseline.built.built} -> ${sides.candidate.built.built} (stock dist CSS says ${sides.baseline.built.stock})`)
  for (const adoption of Object.keys(sides.baseline.built.entries)) {
    console.log(`${adoption}: native declarations changed ${nativeDiff.length}; ODS entry declarations changed ${entryDiff[adoption].length}; QWindow extension ${extensionDiff[adoption].length}`)
  }
  console.log(`variables probe: ${PROBE_VARS.length} inputs, ${changedInputs.length} changed`)
  for (const row of changedInputs.slice(0, 30)) console.log(`  $${row.name}: ${short(row.baseline)} -> ${short(row.candidate)}`)
  if (changedInputs.length > 30) console.log(`  … ${changedInputs.length - 30} more (full list in ${REPORT})`)
  for (const [label, rows] of [['native', nativeDiff], ...Object.entries(entryDiff).map(([a, r]) => [`qds:${a}`, r])]) {
    if (!rows.length) continue
    console.log(`  ${label} affected properties: ${propsByKind(rows).join(', ') || 'none'}`)
    for (const row of rows.slice(0, 12)) console.log(`    ${row.kind} ${short(row.key, 150)}: ${short(row.baseline)} -> ${short(row.candidate)}`)
    if (rows.length > 12) console.log(`    … ${rows.length - 12} more`)
  }
}

// ── browser coverage ──────────────────────────────────────────────────
const ELEVATIONS = Array.from({ length: 24 }, (_, i) => i + 1).flatMap((level) => [`.shadow-${level}`, `.shadow-up-${level}`])
const ROLES = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']

// [group, selector, pseudo?] every entry must render, so a missing node is a fixture bug and not
// a silent "no drift" result.
const SAMPLES = [
  ...ELEVATIONS.map((selector) => ['elevations', selector]),
  ...ROLES.flatMap((role) => [['utilities', `.bg-${role}`], ['utilities', `.text-${role}`]]),
  ...['text-h1', 'text-h2', 'text-h3', 'text-h4', 'text-h5', 'text-h6', 'subtitle1', 'subtitle2', 'body1', 'body2', 'caption', 'overline']
    .map((selector) => ['type', `.type.${selector}`]),
  ['shell', '#layout .q-layout'], ['shell', '#layout .q-header'], ['shell', '#layout .q-footer'],
  ['shell', '#layout .q-drawer'], ['shell', '#layout .q-page'], ['shell', '#layout .q-toolbar'],
  ['shell', '#layout .q-toolbar__title'], ['shell', '#layout .q-separator'],
  ['buttons', '#btn-default'], ['buttons', '#btn-default', '::before'], ['buttons', '#btn-default .q-btn__content'],
  ['buttons', '#btn-unelevated'], ['buttons', '#btn-flat'], ['buttons', '#btn-outline'], ['buttons', '#btn-rounded'],
  ['buttons', '#btn-dense'], ['buttons', '#btn-sm'], ['buttons', '#btn-md'], ['buttons', '#btn-lg'],
  ['buttons', '#btn-disabled'], ['buttons', '#btn-loading'], ['buttons', '#btn-group .q-btn'], ['buttons', '#btn-toggle .q-btn'],
  ...ROLES.map((role) => ['roles', `#${role}`]), ...ROLES.map((role) => ['roles', `#${role} .q-btn__content`]),
  ['fields', '#field-outlined .q-field__control'], ['fields', '#field-outlined .q-field__control', '::before'],
  ['fields', '#field-outlined .q-field__control', '::after'], ['fields', '#field-outlined .q-field__native'],
  ['fields', '#field-outlined .q-field__label'], ['fields', '#field-outlined .q-field__bottom'],
  ['fields', '#field-filled .q-field__control'], ['fields', '#field-dense .q-field__control'],
  ['fields', '#field-rounded .q-field__control'], ['fields', '#field-error .q-field__control'],
  ['fields', '#field-error .q-field__messages'], ['fields', '#select .q-field__control'],
  ['fields', '#select .q-field__append .q-icon'], ['fields', '#input-number .q-field__control'],
  ['selection', '#toggle .q-toggle__track'], ['selection', '#toggle .q-toggle__thumb'],
  ['selection', '#check .q-checkbox__bg'], ['selection', '#radio .q-radio__bg'],
  ['selection', '#slider .q-slider__track-container'], ['selection', '#slider .q-slider__track'],
  ['selection', '#slider .q-slider__thumb'], ['selection', '#rating .q-rating__icon'],
  ['data', '#table .q-table'], ['data', '#table thead th'], ['data', '#table tbody td'],
  ['data', '#table .q-table__sort-icon'], ['data', '#pagination .q-btn'], ['data', '#date .q-date__header'],
  ['data', '#editor .q-editor__toolbar'], ['data', '#editor .q-editor__content'],
  ['media', '#img .q-img__content'], ['media', '#avatar .q-avatar__content'],
  ['media', '#progress .q-linear-progress__model'], ['media', '#progress .q-linear-progress__track'],
  ['media', '#circular .q-circular-progress__svg'], ['media', '#knob .q-circular-progress__svg'],
  ['overlays', '.q-menu'], ['overlays', '.q-menu .q-item'], ['overlays', '.q-menu .q-item--active'],
  ['overlays', '.q-menu .q-item__section'], ['overlays', '.q-menu .q-separator'], ['overlays', '.q-tooltip'],
  ['overlays', '.q-dialog__inner'], ['overlays', '.q-card'], ['overlays', '.q-card__section'],
  ['cards', '#card.ods-card'], ['cards', '#card .q-card__section'], ['cards', '#card-solid.ods-card'],
  ['cards', '#card-readable.ods-card'], ['cards', '#card-contrast.ods-card'], ['cards', '#card-material.ods-card'],
  ['cards', '#card-opaque.ods-card'], ['cards', '#card-solid-modifier.ods-card'],
  ['cards', '#card-dark .q-card__section'], ['cards', '#card-bordered.ods-card'],
  ['atlas hooks', '#app .ods-tonal'], ['atlas hooks', '#app .ods-active'], ['atlas hooks', '#app .ods-solid'],
  ['atlas hooks', '#app .ods-field-group .q-field__control'], ['atlas hooks', '#app .ods-field-group .q-btn'],
  ['atlas hooks', '#app .ods-form-field .q-field__control'], ['atlas hooks', '#app .ods-field--float .q-field__control'],
  ['atlas hooks', '#app .ods-field--ghost .q-field__control'], ['atlas hooks', '#app .ods-field--warning .q-field__control'],
  ['atlas hooks', '#app .ods-field--positive .q-field__control'], ['atlas hooks', '#app .ods-menu-row'],
  ['atlas hooks', '#app .ods-tile'], ['atlas hooks', '#app .ods-settings-card'], ['atlas hooks', '#app .ods-material'],
  ['atlas hooks', '#app .ods-display'], ['atlas hooks', '#app .ods-chip.ods-tile'],
  ['fall-through', '#tree .q-tree__node'], ['fall-through', '#tree .q-tree__node-header'],
  ['fall-through', '#timeline .q-timeline'], ['fall-through', '#timeline .q-timeline__content'],
  ['fall-through', '#timeline .q-timeline__subtitle'], ['fall-through', '#stepper .q-stepper'],
  ['fall-through', '#stepper .q-stepper__step-content'], ['fall-through', '#stepper .q-stepper__nav'],
  ['fall-through', '#carousel .q-carousel'], ['fall-through', '#carousel .q-carousel__slide'],
  ['fall-through', '#uploader .q-uploader'], ['fall-through', '#uploader .q-uploader__header'],
  ['fall-through', '#chat .q-message'], ['fall-through', '#chat .q-message-text'],
  ['fall-through', '#form .q-form'], ['fall-through', '#notification.q-notification'],
  ['roots', '#custom-root .q-btn'], ['roots', '#custom-root'],
  ['misc', '#chip .q-focus-helper'], ['misc', '#badge'], ['misc', '#breadcrumbs .q-breadcrumbs__el'],
  ['misc', '#separator'],
  // 0.11.0 win changes: scroll arrows, option cards, picker inputs, badges, drag-only range track focus.
  ['win 0.11', '#tabs-scroll .q-tabs__arrow--right'], ['win 0.11', '#option-cards .q-radio[aria-checked="true"]'],
  ['win 0.11', '#option-cards .q-radio[aria-checked="true"] .q-radio__label'], ['win 0.11', '#option-cards .q-radio[aria-checked="false"]'],
  ['win 0.11', '#color .q-color-picker__header input'], ['win 0.11', '#color-tune .q-color-picker__tune-tab input'],
  ['win 0.11', '#badge-multi'], ['win 0.11', '#btn-group-badge .q-badge--floating'],
  ['win 0.11', '#range .q-slider__track-container'],
]

const PROPS = [
  'color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color',
  'border-left-color', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'box-shadow', 'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'opacity', 'visibility',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform',
  'text-decoration-line', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top',
  'min-height', 'min-width', 'height', 'width', 'max-width', 'display', 'position', 'top', 'left', 'gap',
  'align-items', 'justify-content', 'overflow', 'cursor', 'transform', 'backdrop-filter', 'filter', 'z-index',
]

// The §2.4 native bridge surface: Quasar's own custom properties that the package variables layer sets.
const VARS = [
  ...ROLES.map((role) => `--q-${role}`), '--q-dark', '--q-dark-page', '--q-shadow-color', '--q-dark-shadow-color',
  '--q-shadow-umbra', '--q-shadow-penumbra', '--q-shadow-ambient', '--q-shadow-layout', '--q-shadow-inset',
  '--q-dark-shadow-umbra', '--q-dark-shadow-penumbra', '--q-dark-shadow-ambient', '--q-dark-shadow-layout',
  '--q-dark-shadow-inset',
]

const STATIC = `
<div id="native">
  ${ELEVATIONS.map((selector) => `<i class="pv ${selector.slice(1)}"></i>`).join('')}
  ${ROLES.flatMap((role) => [`<i class="pv bg-${role}"></i>`, `<i class="pv text-${role}"></i>`]).join('')}
  <p class="type text-h1">h1</p><p class="type text-h2">h2</p><p class="type text-h3">h3</p>
  <p class="type text-h4">h4</p><p class="type text-h5">h5</p><p class="type text-h6">h6</p>
  <p class="type subtitle1">subtitle1</p><p class="type subtitle2">subtitle2</p>
  <p class="type body1">body1</p><p class="type body2">body2</p><p class="type caption">caption</p><p class="type overline">overline</p>
  <span class="pv ods-display">display</span>
  <div id="custom-root" class="ods-ui ods-variant-win"><div class="q-btn q-btn-item"><span class="q-btn__content">Custom root</span></div></div>
</div>`

const FIXTURE_CSS = `
body { margin: 16px; } #app { display: grid; gap: 16px; }
.pv { display: inline-block; width: 32px; height: 32px; } .type { margin: 0; }
.roles, .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: flex-start; }
#layout { height: 420px; } #custom-root { display: inline-block; }`

async function acquireBrowser() {
  if (process.env.ODS_WIN_VARS_LOCKED !== '1') {
    if (spawnSync('flock', ['-n', '/dev/null'], { encoding: 'utf8' }).status === 2 || !existsSync('/usr/bin/flock')) {
      throw new Error(`flock is required to serialize Chromium on ${LOCK}; refusing to launch an unlocked browser`)
    }
    const child = spawnSync('flock', ['-w', String(LOCK_WAIT_SECONDS), LOCK, process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)],
      { stdio: 'inherit', env: { ...process.env, ODS_WIN_VARS_LOCKED: '1' } })
    if (child.status === null || child.status !== 0) {
      throw new Error(`locked run exited ${child.status ?? `signal ${child.signal}`}; if ${LOCK} is held by another proof, wait for it or raise ODS_PLAYWRIGHT_LOCK_WAIT`)
    }
    process.exit(0)
  }
  const meminfo = readFileSync('/proc/meminfo', 'utf8')
  const available = Number(/MemAvailable:\s+(\d+) kB/.exec(meminfo)?.[1] ?? 0)
  if (available < MIN_MEMORY_KIB) {
    throw new Error(`MemAvailable is ${(available / 1024 / 1024).toFixed(2)} GiB; the program requires at least 2 GiB free before any Chromium run`)
  }
  let chromium
  try {
    ({ chromium } = createRequire(new URL('../../apps/gallery/package.json', root))('@playwright/test'))
  } catch (cause) {
    throw new Error('this proof needs the full workspace install: pnpm install --frozen-lockfile && pnpm -C apps/gallery exec playwright install chromium', { cause })
  }
  return { chromium, available }
}

const assets = {
  '/vue.js': readFileSync(require.resolve('vue/dist/vue.global.prod.js'), 'utf8'),
  '/quasar.js': readFileSync(require.resolve('quasar/dist/quasar.umd.prod.js'), 'utf8'),
}
for (const [name, side] of Object.entries(sides)) {
  assets[`/${name}-native.css`] = side.built.native
  for (const adoption of ['unlayered', 'layered']) {
    assets[`/${name}-${adoption}.css`] = side.built.entries[adoption].qds
    assets[`/${name}-${adoption}-ext.css`] = side.built.entries[adoption].extension
  }
}
if (existsSync(qwindowCss)) assets['/qwindow.css'] = readFileSync(qwindowCss, 'utf8')

const head = (side, adoption, { extension = false, nativeOnly = false }) => {
  if (nativeOnly) return `<link rel="stylesheet" href="/${side}-native.css">`
  const qds = `/${side}-${adoption}.css`
  const ext = extension ? `<link rel="stylesheet" href="/${side}-${adoption}-ext.css">` : ''
  const window = extension && assets['/qwindow.css'] ? '<link rel="stylesheet" href="/qwindow.css">' : ''
  return adoption === 'layered'
    ? `<style>@layer ods-important, quasar, ods; @import url(/${side}-native.css) layer(quasar);</style>${window}<link rel="stylesheet" href="${qds}">${ext}`
    : `<link rel="stylesheet" href="/${side}-native.css">${window}<link rel="stylesheet" href="${qds}">${ext}`
}

async function mount(browser, side, adoption, { mode, pointer, extension = false, nativeOnly = false }) {
  const coarse = pointer === 'coarse'
  const page = await browser.newPage({ viewport: { width: coarse ? 393 : 1180, height: coarse ? 844 : 1100 }, hasTouch: coarse, isMobile: coarse, reducedMotion: 'reduce' })
  const bodyClass = nativeOnly ? `body--${mode}` : `ods-ui ods-variant-win ods-theme-${mode} body--${mode}`
  const files = { ...assets, '/': `<!doctype html><html><head>${head(side, adoption, { extension, nativeOnly })}<style>${FIXTURE_CSS}</style></head><body class="${bodyClass}">${STATIC}<div id="app"></div><script src="/vue.js"></script><script src="/quasar.js"></script></body></html>` }
  await page.route('http://qds.test/**', (route) => {
    const name = new URL(route.request().url()).pathname
    if (!(name in files)) return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ contentType: name.endsWith('.css') ? 'text/css' : name.endsWith('.html') || name === '/' ? 'text/html' : 'text/javascript', body: files[name] })
  })
  await page.goto('http://qds.test/')
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.evaluate(({ mode, ROLES }) => {
    const { createApp, h, reactive } = Vue
    const {
      QBtn, QBtnGroup, QBtnToggle, QBadge, QChip, QAvatar, QInput, QSelect, QTabs, QTab, QMenu, QList, QItem,
      QItemSection, QSeparator, QCard, QCardSection, QCardActions, QToggle, QCheckbox, QRadio, QSlider, QRating,
      QLinearProgress, QCircularProgress, QKnob, QImg, QTree, QTimeline, QTimelineEntry, QStepper, QStep,
      QTable, QPagination, QDate, QEditor, QUploader, QCarousel, QCarouselSlide, QChatMessage, QForm, QLayout,
      QHeader, QFooter, QDrawer, QPage, QPageContainer, QToolbar, QToolbarTitle, QBreadcrumbs, QBreadcrumbsEl, QTooltip,
      QDialog, QStepperNavigation, QOptionGroup, QColor, QRange,
    } = Quasar
    const state = reactive({ tab: 'a', toggle: 'a', check: true, radio: 'a', slider: 40, rating: 3, progress: 0.4, page: 2, date: '2026-10-15', editor: 'Native editor', select: ['One'], tree: ['a'], step: 1, value: 'Project' })
    createApp({ setup: () => () => [
      h('div', { class: 'roles' }, ROLES.map((role) => h(QBtn, { id: role, label: role, color: role, textColor: 'white', ripple: false }))),
      h('div', { class: 'row' }, [
        h(QBtn, { id: 'btn-default', label: 'Default', ripple: false }),
        h(QBtn, { id: 'btn-unelevated', label: 'Unelevated', unelevated: true, ripple: false }),
        h(QBtn, { id: 'btn-flat', label: 'Flat', flat: true, ripple: false }),
        h(QBtn, { id: 'btn-outline', label: 'Outline', outline: true, ripple: false }),
        h(QBtn, { id: 'btn-rounded', label: 'Rounded', rounded: true, ripple: false }),
        h(QBtn, { id: 'btn-dense', label: 'Dense', dense: true, ripple: false }),
        h(QBtn, { id: 'btn-sm', label: 'SM', size: 'sm', ripple: false }),
        h(QBtn, { id: 'btn-md', label: 'MD', size: 'md', ripple: false }),
        h(QBtn, { id: 'btn-lg', label: 'LG', size: 'lg', ripple: false }),
        h(QBtn, { id: 'btn-disabled', label: 'Off', disable: true, ripple: false }),
        h(QBtn, { id: 'btn-loading', label: 'Busy', loading: true, ripple: false }),
        h(QBtn, { class: 'ods-tonal', label: 'Tonal', color: 'primary', ripple: false }),
        h(QBtn, { class: 'ods-active', label: 'Active hook', color: 'secondary', ripple: false }),
        h(QBtn, { class: 'ods-solid', label: 'Solid hook', color: 'accent', unelevated: true, ripple: false }),
      ]),
      h(QBtnGroup, { id: 'btn-group' }, () => [h(QBtn, { label: 'Left' }), h(QBtn, { label: 'Right' })]),
      h(QBtnToggle, { id: 'btn-toggle', modelValue: state.toggle, 'onUpdate:modelValue': (v) => { state.toggle = v }, options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] }),
      h('div', { id: 'field-outlined' }, [h(QInput, { class: 'ods-field-group-member', modelValue: state.value, 'onUpdate:modelValue': (v) => { state.value = v }, label: 'Project', outlined: true, clearable: true, counter: true, hint: 'Native hint' })]),
      h('div', { id: 'field-filled' }, [h(QInput, { modelValue: state.value, label: 'Filled', filled: true, hint: 'Filled hint' })]),
      h('div', { id: 'field-dense' }, [h(QInput, { modelValue: state.value, label: 'Dense', outlined: true, dense: true })]),
      h('div', { id: 'field-rounded' }, [h(QInput, { modelValue: state.value, label: 'Rounded', outlined: true, rounded: true })]),
      h('div', { id: 'field-error' }, [h(QInput, { modelValue: '', label: 'Broken', outlined: true, error: true, 'error-message': 'Native error' })]),
      h(QInput, { class: 'ods-field--float', modelValue: state.value, label: 'Float hook', outlined: true }),
      h(QInput, { class: 'ods-field--ghost', modelValue: state.value, label: 'Ghost hook', outlined: true }),
      h(QInput, { class: 'ods-field--warning', modelValue: state.value, label: 'Warning hook', outlined: true }),
      h(QInput, { class: 'ods-field--positive', modelValue: state.value, label: 'Positive hook', outlined: true }),
      h('div', { class: 'ods-field-group' }, [h(QInput, { modelValue: 'Grouped', outlined: true }), h(QBtn, { label: 'Go', unelevated: true })]),
      h('div', { class: 'ods-form-field' }, [h(QInput, { modelValue: 'Form field', outlined: true })]),
      h('div', { id: 'select' }, [h(QSelect, { modelValue: state.select, 'onUpdate:modelValue': (v) => { state.select = v }, options: ['One', 'Two'], multiple: true, useChips: true, outlined: true, label: 'Tags' })]),
      h('div', { id: 'input-number' }, [h(QInput, { modelValue: 3, type: 'number', outlined: true })]),
      h(QTabs, { id: 'tabs', modelValue: state.tab, 'onUpdate:modelValue': (v) => { state.tab = v } }, () => ['a', 'b', 'c'].map((name) => h(QTab, { name, label: `Tab ${name}` }))),
      h(QTabs, { id: 'tabs-scroll', modelValue: 'a', mobileArrows: true, style: 'width:180px' }, () => ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => h(QTab, { name, label: `Long tab ${name}` }))),
      h(QOptionGroup, { id: 'option-cards', class: 'ods-option-group--card', type: 'radio', modelValue: 'a', options: [{ label: 'Card A', value: 'a' }, { label: 'Card B', value: 'b' }] }),
      h('div', { class: 'row' }, [
        h(QColor, { id: 'color', modelValue: '#3366ff', style: 'width:220px' }),
        h(QColor, { id: 'color-tune', modelValue: '#3366ff', defaultView: 'tune', style: 'width:220px' }),
        h(QBadge, { id: 'badge-multi', multiLine: true, label: 'A badge long enough to wrap onto a second line', style: 'max-width:120px' }),
        h(QBtnGroup, { id: 'btn-group-badge' }, () => [h(QBtn, { label: 'Inbox', ripple: false }, () => h(QBadge, { floating: true, label: '3' }))]),
        h('div', { id: 'range' }, [h(QRange, { modelValue: { min: 20, max: 60 }, dragOnlyRange: true, style: 'width:160px' })]),
      ]),
      h('div', { class: 'row' }, [
        h(QToggle, { id: 'toggle', modelValue: true, label: 'On' }),
        h(QCheckbox, { id: 'check', modelValue: state.check, 'onUpdate:modelValue': (v) => { state.check = v }, label: 'Checked' }),
        h(QRadio, { id: 'radio', modelValue: state.radio, 'onUpdate:modelValue': (v) => { state.radio = v }, val: 'a', label: 'Radio' }),
        h('div', { id: 'slider' }, [h(QSlider, { modelValue: state.slider, 'onUpdate:modelValue': (v) => { state.slider = v }, style: 'width:160px' })]),
        h(QRating, { id: 'rating', modelValue: state.rating, max: 5 }),
      ]),
      h(QCard, { id: 'card', class: 'ods-card' }, () => [h(QCardSection, {}, () => 'Card'), h(QCardActions, { class: 'ods-menu-row' }, () => h(QBtn, { label: 'Action', flat: true }))]),
      h(QCard, { id: 'card-solid', class: 'ods-card ods-solid' }, () => h(QCardSection, {}, () => 'Solid card')),
      h(QCard, { id: 'card-readable', class: 'ods-card ods-card--readable' }, () => h(QCardSection, {}, () => 'Readable card')),
      h(QCard, { id: 'card-contrast', class: 'ods-card ods-card--contrast' }, () => h(QCardSection, {}, () => 'Contrast card')),
      h(QCard, { id: 'card-opaque', class: 'ods-card ods-card--opaque' }, () => h(QCardSection, {}, () => 'Opaque card')),
      h(QCard, { id: 'card-solid-modifier', class: 'ods-card ods-card--solid' }, () => h(QCardSection, {}, () => 'Solid modifier card')),
      h(QCard, { id: 'card-material', class: 'ods-card ods-material' }, () => h(QCardSection, {}, () => 'Material card')),
      h(QCard, { id: 'card-bordered', class: 'ods-card', bordered: true }, () => h(QCardSection, {}, () => 'Bordered card')),
      h(QCard, { id: 'card-dark', dark: true }, () => h(QCardSection, {}, () => 'Local dark card')),
      h('div', { class: 'ods-tile' }, [h(QCard, {}, () => h(QCardSection, {}, () => 'Tile row'))]),
      h('div', { class: 'ods-settings-card' }, [h(QInput, { modelValue: 'Setting', outlined: true, dense: true })]),
      h('div', { class: 'ods-material' }, 'Material hook'),
      h('div', { class: 'ods-display' }, 'Display hook'),
      h('div', { class: 'row' }, [
        h(QChip, { id: 'chip', class: 'ods-chip ods-tile', label: 'Chip', clickable: true }),
        h(QBadge, { id: 'badge', label: 'Badge', color: 'primary' }),
        h(QAvatar, { id: 'avatar', color: 'primary', textColor: 'white' }, () => 'AV'),
        h(QImg, { id: 'img', src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', style: 'width:80px;height:48px' }, { default: () => h('div', { class: 'q-img__content absolute-bottom' }, 'Caption') }),
        h('div', { id: 'progress' }, [h(QLinearProgress, { modelValue: state.progress, style: 'width:120px' })]),
        h(QCircularProgress, { id: 'circular', modelValue: 40, size: '48px' }),
        h('div', { id: 'knob' }, [h(QKnob, { modelValue: 40, size: '48px' })]),
      ]),
      h(QTable, { id: 'table', 'grid-header': false, rows: [{ name: 'One', kcal: 1 }, { name: 'Two', kcal: 2 }], columns: [{ name: 'name', label: 'Name', field: 'name', sortable: true }, { name: 'kcal', label: 'Kcal', field: 'kcal' }] }),
      h(QPagination, { id: 'pagination', modelValue: state.page, 'onUpdate:modelValue': (v) => { state.page = v }, max: 4 }),
      h(QDate, { id: 'date', modelValue: state.date, 'onUpdate:modelValue': (v) => { state.date = v }, defaultYearMonth: '2026/10' }),
      h('div', { id: 'editor' }, [h(QEditor, { modelValue: state.editor, 'onUpdate:modelValue': (v) => { state.editor = v }, toolbar: [['bold', 'italic']] })]),
      h(QTree, { id: 'tree', nodes: [{ label: 'Root', children: [{ label: 'Child' }] }], nodeKey: 'label', defaultExpanded: state.tree }),
      h('div', { id: 'timeline' }, [h(QTimeline, { side: 'right' }, () => [h(QTimelineEntry, { label: '2026-10-15', sublabel: 'Sub' }, () => 'Entry')])]),
      h('div', { id: 'stepper' }, [h(QStepper, { modelValue: state.step, 'onUpdate:modelValue': (v) => { state.step = v } }, () => [
        h(QStep, { name: 1, title: 'One' }, () => 'Step one'),
        h(QStepperNavigation, {}, () => h(QBtn, { label: 'Next', flat: true })),
      ])]),
      h('div', { id: 'uploader' }, [h(QUploader, { label: 'Uploader' })]),
      h('div', { id: 'carousel' }, [h(QCarousel, { modelValue: 'a', transitionDuration: 0, style: 'height:80px' }, () => [
        h(QCarouselSlide, { name: 'a' }, () => 'Slide'),
      ])]),
      h('div', { id: 'chat' }, [h(QChatMessage, { label: 'Label', name: 'Name', text: ['Native message'], avatar: false })]),
      h('div', { id: 'form' }, [h(QForm, {}, () => h(QInput, { modelValue: 'Form', outlined: true, dense: true }))]),
      h('div', { class: 'row' }, [
        h(QSeparator, { id: 'separator' }),
        h(QBreadcrumbs, { id: 'breadcrumbs' }, () => [h(QBreadcrumbsEl, { label: 'Home' }), h(QBreadcrumbsEl, { label: 'Current' })]),
        h(QBtn, { id: 'menu-anchor', label: 'Menu', ripple: false }, () => h(QMenu, { modelValue: true, persistent: true, noParentEvent: true, transitionDuration: 0 }, () => h(QList, {}, () => [
          h(QItem, { clickable: true, active: true, class: 'ods-menu-row' }, () => h(QItemSection, {}, () => 'Active item')),
          h(QItem, { clickable: true }, () => h(QItemSection, {}, () => 'Idle item')),
          h(QSeparator),
        ]))),
        h(QTooltip, { modelValue: true, targetStyle: 'position:static' }, 'Native tooltip'),
      ]),
      // allowFocusOutside: the open dialog's focus trap would otherwise pull the #range keyboard focus back
      // (a behaviour prop only; the dialog renders the same markup and classes).
      h(QDialog, { modelValue: true, persistent: true, transitionDuration: 0, allowFocusOutside: true }, () => h(QCard, {}, () => h(QCardSection, {}, () => 'Dialog'))),
      h(QLayout, { id: 'layout', container: true, style: 'height:420px' }, () => [
        h(QHeader, () => h(QToolbar, {}, () => [h(QToolbarTitle, {}, 'Title'), h(QSeparator, { vertical: true })])),
        h(QDrawer, { modelValue: true, side: 'left', width: 120 }, () => 'Drawer'),
        h(QPageContainer, {}, () => h(QPage, {}, () => 'Page')),
        h(QFooter, () => h(QToolbar, {}, () => 'Footer')),
      ]),
    ] }).use(Quasar, { config: { dark: mode === 'dark' } }).mount('#app')
    Quasar.Notify.create({ message: 'Native notification', timeout: 0, attrs: { id: 'notification' } })
  }, { mode, ROLES })
  assert.deepEqual(errors, [], `${side}/${adoption}: fixture page errors`)
  // Keyboard focus on the drag-only range track, so its focus paint is compared too. The open dialog
  // queues its own focus until its show transition ends; wait for it to land first, or on a slow run it
  // lands after ours and takes the focus away from the track before sampling.
  if (!nativeOnly) {
    await page.waitForFunction(() => document.querySelector('.q-dialog__inner')?.contains(document.activeElement) === true, null, { timeout: 15000 })
    await page.keyboard.press('Shift')
    await page.locator('#range .q-slider__track-container').focus()
    assert.equal(await page.locator('#range .q-slider__track-container').evaluate((el) => el.matches(':focus-visible')), true, `${side}/${adoption}: range track takes keyboard focus`)
  }
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    for (const animation of document.getAnimations()) { try { animation.finish() } catch { animation.cancel() } }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  if (!nativeOnly) {
    assert.equal(await page.locator('#range .q-slider__track-container').evaluate((el) => el.matches(':focus-visible')), true, `${side}/${adoption}: range track keeps keyboard focus until sampling`)
  }
  return page
}

function observeIn(page) {
  return page.evaluate(([samples, props, names]) => {
    const out = { sentinel: getComputedStyle(document.body).getPropertyValue('--_ods-variant').trim(), vars: {}, samples: {} }
    const read = (node, key) => {
      const style = getComputedStyle(node)
      const values = {}
      for (const name of names) values[name] = style.getPropertyValue(name).trim()
      out.vars[key] = values
    }
    read(document.body, 'body')
    if (document.querySelector('#app')) read(document.querySelector('#app'), 'app')
    if (document.querySelector('.q-menu')) read(document.querySelector('.q-menu'), 'portal')
    if (document.querySelector('#custom-root')) read(document.querySelector('#custom-root'), 'custom-root')
    if (document.querySelector('#card-dark')) read(document.querySelector('#card-dark'), 'local-dark')
    for (const [group, selector, pseudo] of samples) {
      const element = document.querySelector(selector)
      const key = `${group} ${selector}${pseudo ? ` ${pseudo}` : ''}`
      if (!element) { out.samples[key] = null; continue }
      const style = getComputedStyle(element, pseudo ?? null)
      const values = {}
      for (const name of props) values[name] = style.getPropertyValue(name)
      out.samples[key] = values
    }
    return out
  }, [SAMPLES, PROPS, VARS])
}

function driftRows(actual, expected) {
  const rows = []
  for (const key of new Set([...Object.keys(expected.samples), ...Object.keys(actual.samples)])) {
    const [group, ...rest] = key.split(' ')
    const left = expected.samples[key]
    const right = actual.samples[key]
    if (!left && !right) continue
    if (!left || !right) { rows.push({ group, sample: rest.join(' '), property: '(element)', baseline: left ? 'rendered' : 'missing', candidate: right ? 'rendered' : 'missing' }); continue }
    for (const property of new Set([...Object.keys(left), ...Object.keys(right)])) {
      if (normalize(left[property]) !== normalize(right[property])) rows.push({ group, sample: rest.join(' '), property, baseline: left[property], candidate: right[property] })
    }
  }
  for (const key of Object.keys(expected.vars)) {
    if (!actual.vars[key]) continue
    for (const [variable, value] of Object.entries(expected.vars[key])) {
      if (normalize(actual.vars[key][variable]) !== normalize(value)) rows.push({ group: `bridge ${key}`, sample: variable, property: 'custom property', baseline: value, candidate: actual.vars[key][variable] })
    }
  }
  return rows
}

function requireBootstrap(observations) {
  for (const [context, observation] of observations) {
    const nativeOnly = context.includes('native-only')
    assert.equal(observation.samples === null, false, `${context}: observation crashed`)
    const keys = Object.keys(observation.samples)
    const missing = keys.filter((key) => !observation.samples[key])
    assert.deepEqual(missing, [], `${context}: ${missing.length}/${keys.length} fixture elements never rendered (${missing.slice(0, 6).join(', ')})`)
    if (nativeOnly) {
      // Bootstrap of the compile-time layer: the vendor's stock bundle is a different value, so a
      // shadow probe that resolves at all proves the Sass adoption really loaded.
      assert.notEqual(getComputedStyleValue(observation, '.shadow-24', 'box-shadow'), 'none', `${context}: native elevation CSS did not load`)
      continue
    }
    assert.equal(observation.sentinel, 'win', `${context}: the win stylesheet did not bootstrap (--_ods-variant "${observation.sentinel}")`)
    assert.notEqual(observation.samples['elevations .shadow-24']['box-shadow'], 'none', `${context}: native Quasar CSS did not load under the ODS entry`)
    assert.notEqual(observation.samples['buttons #btn-default']['font-family'], undefined, `${context}: button probe has no styles`)
  }
}

const getComputedStyleValue = (observation, sample, property) => {
  for (const key of Object.keys(observation.samples)) if (key.endsWith(sample)) return observation.samples[key][property]
  return undefined
}

async function collect(browser) {
  const observations = new Map()
  const context = (side, adoption, mode, pointer, kind) => `${side}/${adoption === 'native' ? 'native-only' : adoption}/${mode}/${pointer}${kind === 'extension' ? '/extension' : ''}`
  for (const side of Object.keys(sides)) {
    for (const pointer of ['fine', 'coarse']) for (const mode of ['light', 'dark']) {
      const native = await mount(browser, side, 'unlayered', { mode, pointer, nativeOnly: true })
      observations.set(context(side, 'native', mode, pointer, 'core'), await observeIn(native))
      await native.close()
      for (const adoption of ['unlayered', 'layered']) {
        const page = await mount(browser, side, adoption, { mode, pointer })
        observations.set(context(side, adoption, mode, pointer, 'core'), await observeIn(page))
        await page.close()
      }
    }
    for (const adoption of ['unlayered', 'layered']) for (const mode of ['light', 'dark']) {
      if (!existsSync(qwindowCss)) continue
      const page = await mount(browser, side, adoption, { mode, pointer: 'fine', extension: true })
      observations.set(context(side, adoption, mode, 'fine', 'extension'), await observeIn(page))
      await page.close()
    }
  }
  return { observations, context }
}

async function runBrowser() {
  const { chromium, available } = await acquireBrowser()
  console.log(`Chromium run: lock ${LOCK} held, MemAvailable ${(available / 1024 / 1024).toFixed(2)} GiB`)
  const browser = await chromium.launch({ headless: true })
  if (process.env.ODS_WIN_VARS_SMOKE) {
    for (const [side, adoption, nativeOnly] of [['candidate', 'unlayered', false], ['baseline', 'unlayered', true]]) {
      const page = await mount(browser, side, adoption, { mode: 'light', pointer: 'fine', nativeOnly })
      const { samples } = await observeIn(page)
      console.log(`smoke ${side}/${nativeOnly ? 'native-only' : adoption}: missing`, Object.keys(samples).filter((key) => !samples[key]))
      await page.close()
    }
    await browser.close()
    return
  }
  const report = {
    quasar: quasarVersion,
    baseline: { ref: BASELINE_REF, dir: sides.baseline.src },
    candidate: { ref: process.env.ODS_CANDIDATE_REF ?? 'working tree', dir: sides.candidate.src },
    changedVariables: changedInputs,
    declarations: {
      native: nativeDiff,
      ...Object.fromEntries(Object.entries(entryDiff).map(([adoption, rows]) => [`qds:${adoption}`, rows])),
      ...Object.fromEntries(Object.entries(extensionDiff).map(([adoption, rows]) => [`extension:${adoption}`, rows])),
    },
    drift: [],
    declared: [],
  }
  try {
    const { observations } = await collect(browser)
    requireBootstrap(observations)
    const groups = new Map()
    for (const key of observations.keys()) {
      const [side, adoption, mode, pointer, kind] = [key.split('/')[0], key.split('/')[1], key.split('/')[2], key.split('/')[3], key.includes('extension') ? 'extension' : 'core']
      if (side !== 'baseline' || adoption === 'native-only') continue
      groups.set(`${adoption}/${mode}/${pointer}/${kind}`, key)
    }
    const splitKey = (key) => key.split('/')
    const nativeKey = (key) => { const parts = splitKey(key).slice(0, 4); parts[1] = 'native-only'; return parts.join('/') }
    let compared = 0
    for (const [scope, baseKey] of groups) {
      const candKey = baseKey.replace(/^baseline/, 'candidate')
      const [base, cand] = [observations.get(baseKey), observations.get(candKey)]
      compared++
      const rows = driftRows(cand, base)
      if (!rows.length) continue
      // A row that also moved with no ODS CSS at all comes from the compile-time variables layer;
      // a row that only moves inside the ODS adoption is a win-scope compensation gap.
      const nativeRows = driftRows(observations.get(nativeKey(candKey)), observations.get(nativeKey(baseKey)))
      const nativeKeys = new Set(nativeRows.map((row) => `${row.group}|${row.sample}|${row.property}`))
      for (const row of rows) {
        row.scope = scope
        row.layer = nativeKeys.has(`${row.group}|${row.sample}|${row.property}`)
          ? 'quasar-variables (native Sass layer moved too)'
          : 'ODS entry (native layer held, win scope did not compensate)'
        if (declared(row)) report.declared.push(row)
        else report.drift.push(row)
      }
    }
    const unprobed = Object.entries(observations.get([...observations.keys()][0]).samples).filter(([, value]) => !value).map(([key]) => key)
    report.unprobed = unprobed
    const seen = new Set(report.declared.map((row) => `${row.scope}|${declaredKey(row)}`))
    report.staleDeclared = [...groups.keys()].flatMap((scope) => [...DECLARED.keys()]
      .filter((key) => key.startsWith(`${scope.split('/')[1]}|`) && !seen.has(`${scope}|${key}`))
      .map((key) => `${scope} ${key}`))
    const seenTouch = new Set(report.declared.map((row) => `${row.scope}|${touchKey(row)}`))
    report.staleDeclared.push(...[...groups.keys()].filter((scope) => scope.endsWith('/coarse/core'))
      .flatMap((scope) => [...DECLARED_TOUCH.keys()].filter((key) => !seenTouch.has(`${scope}|${key}`)).map((key) => `${scope} ${key}`)))
    console.log(`win computed comparison: ${compared} scope pairs, ${report.drift.length} undeclared drift rows, ${report.declared.length} declared, ${report.staleDeclared.length} declared but not observed; ${unprobed.length} samples absent from the fixture DOM on the first page`)
  } finally {
    await browser.close()
    writeFileSync(REPORT, JSON.stringify(report, null, 2))
  }
  if (report.drift.length) {
    const byScope = new Map()
    for (const row of report.drift) byScope.set(row.scope, (byScope.get(row.scope) ?? 0) + 1)
    const byLayer = new Map()
    for (const row of report.drift) byLayer.set(row.layer, (byLayer.get(row.layer) ?? 0) + 1)
    console.log('drift by scope:'); for (const [scope, count] of byScope) console.log(`  ${scope}: ${count}`)
    console.log('drift by layer:'); for (const [layer, count] of byLayer) console.log(`  ${layer}: ${count}`)
    console.log(`changed compile-time inputs (${changedInputs.length}): ${changedInputs.map((row) => `$${row.name}`).join(', ') || 'none'}`)
    console.log('first drift rows:')
    for (const row of report.drift.slice(0, 25)) console.log(`  ${row.scope} ${row.group} ${row.sample} ${row.property}: ${short(row.baseline)} -> ${short(row.candidate)} [${row.layer}]`)
    assert.fail(`${report.drift.length} win drift rows vs ${BASELINE_REF}; full table in ${REPORT}`)
  }
  if (report.staleDeclared.length) {
    for (const row of report.staleDeclared) console.log(`  declared but not observed: ${row}`)
    assert.fail(`${report.staleDeclared.length} declared win changes were not observed; update DECLARED in this file`)
  }
  console.log(`win quasar-variables browser proof: win computed paint matches ${BASELINE_REF} in both adoptions, both schemes and both pointer types, apart from ${report.declared.length} declared rows (report: ${REPORT})`)
}

printInventories()
if (process.argv.includes('--compile-only')) {
  writeFileSync(REPORT, JSON.stringify({ quasar: quasarVersion, changedVariables: changedInputs, declarations: { native: nativeDiff, ...Object.fromEntries(Object.entries(entryDiff).map(([a, r]) => [`qds:${a}`, r])), ...Object.fromEntries(Object.entries(extensionDiff).map(([a, r]) => [`extension:${a}`, r])) }, drift: [] }, null, 2))
  console.log(`compile-only proof passed; inventories written to ${REPORT}`)
} else {
  await runBrowser()
}
