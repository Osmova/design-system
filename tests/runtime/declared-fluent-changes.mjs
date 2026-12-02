// T189 replaced whole-bundle equality with immutable historical characterization
// plus an enumerated list of reviewed changes. The frozen baseline hashes are
// never regenerated; each entry below is applied to the baseline text so the
// rest of it must still match verbatim, and an unlisted change still fails.

// F01: the on-fill label no longer dilutes into the fill it sits on. Only Fluent
// reads this emission; every other profile re-declares 100% right after it.
const ON_FILL = ['--qds-text-on-fill-pressed-mix: 90%', '--qds-text-on-fill-pressed-mix: 100%']

// F02: the field clear/password action carries Quasar's no-outline utility, so
// its focus ring needs the same importance channel QBtn already uses. The
// unlayered bundle keeps the declaration inline; the layered bundle routes it
// into the earliest `qds-important` layer, which leaves the original rule
// holding only its offset and adds one rule matched by ADDED_IMPORTANT_RULE.
const FOCUS_RING = /(\.q-field__focusable-action:focus-visible\{)outline:var\(--qds-focus-ring-width\) solid var\(--qds-stroke-focus\);(outline-offset:)/g

// S01: the shadcn switch follows the v4 Switch (input track, primary when on, scheme-aware thumb).
const S = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-toggle'
const SWITCH_BEFORE = [
  `${S} .q-toggle__track{border-color:var(--qds-control-stroke-strong);background:var(--qds-control-fill-hover)}`,
  `${S} .q-toggle__thumb::after{background:var(--qds-bg-canvas);box-shadow:var(--qds-shadow-sm)}`,
  `${S} .q-toggle__inner--indet{color:var(--qds-color-primary)}`,
  `${S} .q-toggle__inner--indet .q-toggle__track{background:currentColor;border-color:currentColor}`,
  `${S} .q-toggle__inner--indet .q-toggle__thumb::after{background:var(--qds-selection-on, var(--qds-text-on-primary))}`,
  `${S} :is(.q-toggle__inner--truthy,.q-toggle__inner--indet) .q-toggle__track{border-color:var(--qds-control-stroke-strong)}`,
].join('')
const SWITCH_AFTER = [
  `${S} .q-toggle__track{border-color:rgba(0,0,0,0);background:var(--qds-shadcn-input)}`,
  `${S}:not(.disabled):hover .q-toggle__inner--falsy .q-toggle__track{border-color:rgba(0,0,0,0)}`,
  `${S} .q-toggle__thumb::after{background:var(--qds-bg-canvas);box-shadow:none}`,
  `${S} .q-toggle__inner--falsy .q-toggle__thumb::after{box-shadow:0 0 0 1px var(--qds-text-muted)}`,
  `${S} .q-toggle__inner--indet{color:var(--qds-color-primary)}`,
  `${S} :is(.q-toggle__inner--truthy,.q-toggle__inner--indet) .q-toggle__track{background:currentColor;border-color:rgba(0,0,0,0)}`,
  `${S} :is(.q-toggle__inner--truthy,.q-toggle__inner--indet) .q-toggle__thumb::after{background:var(--qds-selection-on, var(--qds-text-on-primary))}`,
].join('')
const SWITCH_FOCUS = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) :is(.q-checkbox,.q-radio,.q-toggle):focus-visible :is(.q-checkbox__inner,.q-radio__inner,.q-toggle__inner){box-shadow:var(--qds-field-focus-halo);outline-width:var(--qds-border-width-control)}'
const SWITCH_SCHEME = `@supports(color: light-dark(#000, #fff)){${S} .q-toggle__track{background:light-dark(var(--qds-shadcn-input), color-mix(in srgb, var(--qds-shadcn-input) 80%, transparent))}${S} .q-toggle__inner--falsy .q-toggle__thumb::after{background:light-dark(var(--qds-shadcn-background), var(--qds-shadcn-foreground));box-shadow:0 0 0 1px light-dark(var(--qds-text-muted), transparent)}}`

// The five primary-derived aliases re-resolve at every palette-bearing scope.
const PRESSED_ANCHOR = '--qds-color-primary-pressed: color-mix(in srgb, var(--qds-color-primary) var(--qds-fill-pressed-mix), var(--qds-fill-state-base))'
const PRIMARY_ALIASES = '--qds-banner-accent: var(--qds-color-primary);--qds-banner-accent-rgb: var(--qds-color-primary-rgb);--qds-notify-accent: var(--qds-color-primary);--qds-notify-accent-rgb: var(--qds-color-primary-rgb);--qds-pagination-active-border: rgba(var(--qds-color-primary-rgb), var(--qds-tonal-border-opacity))'

export function applyDeclaredShadcnChanges(css) {
  if (!css.includes(SWITCH_BEFORE) || !css.includes(SWITCH_FOCUS)) throw new Error('S01: shadcn switch baseline rules not found')
  return css.replace(SWITCH_BEFORE, SWITCH_AFTER).replace(SWITCH_FOCUS, `${SWITCH_FOCUS}${SWITCH_SCHEME}`)
}
// F03: the dark-card chrome re-binds and the term bar step, characterized here.
const CARD_CHROME = [
  '--qds-surface-brand-soft: color-mix(in srgb, var(--qds-color-primary) 36%, var(--qds-text-strong));',
  '--qds-toolbar-bg: var(--qds-bg-card);--qds-mica-alt: var(--qds-bg-card);--qds-segmented-track-bg: var(--qds-bg-surface-2);--qds-segmented-thumb-bg: var(--qds-control-fill-default);--qds-surface-focus-block: var(--qds-bg-surface-2);',
]
const TERM_BAR = /((?:\.qds-variant-term\)\) )?\.q-bar:not\(\.q-bar--dark\)\{background:)var\(--qds-surface-0\)(\})/g

// F04: bare headings drop to element specificity, still ahead of Quasar by source order.
const HEADING_FAMILY = ['body.qds-ui :where(h1,h2,h3,h4,h5,h6),', ':where(body.qds-ui) :is(h1,h2,h3,h4,h5,h6),']
const HEADING_WEIGHT = /body\.qds-ui :where\((h[1-6])(:not\([^)]*\))\)/g
const HEADING_STEP = /body\.qds-ui :where\((h[1-6])\)\{/g
const headingChanges = (css) => css.replace(HEADING_FAMILY[0], HEADING_FAMILY[1]).replace(HEADING_WEIGHT, ':where(body.qds-ui) $1:where($2)').replace(HEADING_STEP, ':where(body.qds-ui) $1{')

// F05: the win fidelity additions are win-scoped and never edit a frozen rule.
export const ADDED_WIN_RULE = /^(?!.*qds-variant-(?!win\b)).*qds-variant-win\b/

export const ADDED_IMPORTANT_RULE = /^@layer qds-important\|[^|]*\.q-field__focusable-action:focus-visible\{outline:[^}]*!important\}$/

export function applyDeclaredFluentChanges(css, { layered = false } = {}) {
  const mediaScrim = '--qds-media-scrim-strong: rgba(0, 0, 0, 0.86);'
  const scrimFg = css.includes('--qds-media-scrim-fg') ? css : css.replace(mediaScrim, `${mediaScrim}--qds-media-scrim-fg: #ffffff;`)
  const text = headingChanges(scrimFg.replaceAll(ON_FILL[0], ON_FILL[1]).replace(CARD_CHROME[0], CARD_CHROME.join('')))
  return layered
    ? text.replace(FOCUS_RING, '$1$2').replace(TERM_BAR, '$1var(--qds-bg-card)$2')
    : text.replace(FOCUS_RING, '$1outline:var(--qds-focus-ring-width) solid var(--qds-stroke-focus) !important;$2').replace(TERM_BAR, '$1var(--qds-bg-card)$2')
}

// Inverse of the declared changes, for gates hashing the historical text.
const PRIMARY_ALIAS_BLOCK = '--qds-banner-accent: var(--qds-color-primary);\n    --qds-banner-accent-rgb: var(--qds-color-primary-rgb);\n    --qds-notify-accent: var(--qds-color-primary);\n    --qds-notify-accent-rgb: var(--qds-color-primary-rgb);\n    --qds-pagination-active-border: rgba(var(--qds-color-primary-rgb), var(--qds-tonal-border-opacity));\n    '
// The historical text carries exactly one alias re-emission per palette-bearing scope.
const PRIMARY_ALIAS_RE_EMISSIONS = 5
export function revertDeclaredFluentChanges(css) {
  const stripped = css.split(PRIMARY_ALIAS_BLOCK)
  if (stripped.length - 1 !== PRIMARY_ALIAS_RE_EMISSIONS) throw new Error(`A06: expected ${PRIMARY_ALIAS_RE_EMISSIONS} primary-derived alias re-emissions, found ${stripped.length - 1}`)
  return stripped.join('')
    .split('}').map(block => block.replace(ON_FILL[1], ON_FILL[0])).join('}')
    .replace(CARD_CHROME.join(''), CARD_CHROME[0])
    .replace(/^\s*--qds-media-scrim-fg:[^;]*;\n/m, '')
    .replace(TERM_BAR, '$1var(--qds-surface-0)$2')
    .replace(HEADING_FAMILY[1], HEADING_FAMILY[0])
    .replace(/:where\(body\.qds-ui\) (h[1-6]):where\((:not\([^)]*\))\)/g, 'body.qds-ui :where($1$2)')
    .replace(/:where\(body\.qds-ui\) (h[1-6])\{/g, 'body.qds-ui :where($1){')
}

// Rule-level declared fixes, applied to the flattened rule list as compiled.
const SHADCN_DISABLED = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-item.disabled{color:var(--qds-fg-disabled)}'
const PAGINATION_BASE_BEFORE_BODY = '.qds-ui .q-pagination .q-btn{flex:0 1 var(--qds-button-min-height);height:var(--qds-button-min-height);color:var(--qds-pagination-text, var(--qds-fg-default)) !important;background-color:var(--qds-pagination-bg, transparent) !important;border-color:rgba(0,0,0,0);font-weight:var(--qds-font-weight-regular)}'
const PAGINATION_ACTIVE_PLAIN_OLD = '.qds-ui .q-pagination .q-btn[aria-current=page]{color:var(--qds-pagination-active-text) !important;background-color:var(--qds-pagination-active-bg) !important;border-color:var(--qds-pagination-active-border);font-weight:var(--qds-font-weight-semibold)}'
const DISABLED_BEFORE = '.qds-ui .q-expansion-item>.q-expansion-item__container>.q-item.disabled{color:var(--qds-fg-disabled);cursor:not-allowed}'
const ALPHA_BEFORE = '.qds-ui .q-color-picker__alpha .q-slider__track{background-color:rgba(0,0,0,0) !important;background-size:0 0 !important}'
const SHADCN_HEADER_INPUT = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-color-picker__header input{font:inherit;color:var(--qds-fg-default);background:var(--qds-control-fill-default);border:var(--qds-border-width-control) solid var(--qds-control-stroke-strong);border-radius:var(--qds-radius-sm)}'
const SHADCN_HEADER_INPUT_FOCUS = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-color-picker__header input:focus-visible{outline:var(--qds-focus-ring-width) solid var(--qds-stroke-focus)}'

// F06: pills draw one stroke, since per-side elevation colours meet on a full radius in hard seams.
const CHIP_EDGE = ['border:var(--qds-border-width-control) solid;border-color:var(--qds-control-stroke-top) var(--qds-control-stroke-default) var(--qds-control-stroke-bottom);', 'border:var(--qds-border-width-control) solid color-mix(in srgb, var(--qds-control-stroke-top), var(--qds-control-stroke-bottom));']
const ACCENT_EDGE = '{border-color:var(--qds-control-stroke-on-accent-top) var(--qds-control-stroke-on-accent-top) var(--qds-control-stroke-on-accent-bottom)}'
const PILL_BUTTON_EDGE = '.qds-ui [class*=q-btn--round]{--qds-control-stroke-top: var(--qds-control-stroke-default);--qds-control-stroke-bottom: var(--qds-control-stroke-top);--qds-control-stroke-on-accent-bottom: var(--qds-control-stroke-on-accent-top)}'

// Dense native labels keep the static QDS transform; Shadcn separates input and ring paint.
const STATIC_DENSE_LABEL = '.qds-ui .q-field--dense:not(.qds-field--float,.qds-field--stacked-animated) .q-field__label{transform:none}'
const SHADCN_SCOPE = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) '
const SHADCN_FIELD = `${SHADCN_SCOPE}.q-field`
const FIELD_CONTROL = ' .q-field__control'
const FIELD_FOLDS = new Map()
function foldField(prefix, classes, suffix = '') {
  FIELD_FOLDS.set(classes.map(name => `${prefix}.${name}${suffix}`).join(','), `${prefix}:is(.${classes.join(',.')})${suffix}`)
}
foldField('.qds-ui ', ['q-field--standard', 'q-field--borderless'])
foldField('.qds-ui ', ['q-field--auto-height', 'q-textarea'], FIELD_CONTROL)
foldField('.qds-ui ', ['q-field--outlined', 'q-field--filled', 'q-field--standout'], FIELD_CONTROL)
foldField('.qds-ui ', ['q-field--filled', 'q-field--standard'], `${FIELD_CONTROL}::before`)
foldField('.qds-ui ', ['q-field--filled', 'q-field--standout'], FIELD_CONTROL)
foldField('.qds-ui ', ['q-field--filled', 'q-field--standout'], `${FIELD_CONTROL}:hover`)
for (const [classes, suffix] of [
  [['native', 'prefix', 'suffix'], ''], [['prefix', 'suffix'], ''], [['native', 'input'], '::placeholder'],
  [['before', 'prepend'], ''], [['after', 'append'], ''],
]) foldField('.qds-ui .q-field ', classes.map(name => `q-field__${name}`), suffix)
for (const suffix of ['', '.q-field--dense', ' .q-field__control-container', ' .q-field__label']) {
  foldField('.qds-ui ', ['qds-field--float', 'qds-field--stacked-animated'], suffix)
}
foldField(SHADCN_SCOPE, ['q-field--filled', 'q-field--standout'], `.q-field--readonly${FIELD_CONTROL}:hover`)
const ONE_FIELD = ':is(.q-field--outlined,.q-field--filled)'
for (const suffix of ['', FIELD_CONTROL]) {
  FIELD_FOLDS.set(`.qds-ui.qds-variant-one ${ONE_FIELD}${suffix},.qds-ui .qds-variant-one ${ONE_FIELD}${suffix}`, `:is(.qds-ui.qds-variant-one,.qds-ui .qds-variant-one) ${ONE_FIELD}${suffix}`)
}
const OUTLINED_BACKGROUND = `${SHADCN_FIELD}--outlined${FIELD_CONTROL}`
const READONLY_BACKGROUND = `${SHADCN_FIELD}--readonly${FIELD_CONTROL}:hover{background:var(--qds-control-fill-default)}`

export function normalizeDeclaredFieldTokens(rule) {
  return rule.includes('qds-variant-shadcn') ? rule.replace(/--_qds-edge: light-dark\(#[\da-f]{6},#[\da-f]{6}\);/, '') : rule
}

export function applyDeclaredFieldFixes(rule) {
  const head = rule.slice(0, rule.lastIndexOf('|') + 1)
  const selector = rule.slice(head.length, rule.indexOf('{'))
  const fold = FIELD_FOLDS.get(selector)
  if (fold) return [`${head}${fold}${rule.slice(rule.indexOf('{'))}`]
  if (rule === `${head}${OUTLINED_BACKGROUND}{background:var(--qds-control-fill-default)}`) return [`${head}${OUTLINED_BACKGROUND},${READONLY_BACKGROUND}`]
  if (rule === `${head}${READONLY_BACKGROUND}`) return []
  if (selector === '.qds-ui .q-field--labeled .q-field__label') return [rule, `${head}${STATIC_DENSE_LABEL}`]
  if (rule.includes('.qds-ui .qds-field--start .q-field__label{')) return [rule.replace('.qds-field--start .q-field__label', '.qds-field--start.q-field--labeled .q-field__label')]
  if (rule.endsWith(`${SHADCN_FIELD}{--qds-field-stroke: var(--qds-control-stroke-strong)}`)) {
    return [rule, `${head}@supports(color: light-dark(black, white))|@media not (prefers-contrast: more)|${SHADCN_FIELD}--outlined:where(:not(.q-field--readonly,.q-field--disabled)){--qds-field-stroke: var(--_qds-edge)}`]
  }
  if (rule.includes(`${SHADCN_FIELD}--highlighted:not(`) && rule.endsWith(' .q-field__control::before{border-color:var(--qds-stroke-focus)}')) {
    return [rule.replace('border-color:var(--qds-stroke-focus)', 'border-color:var(--qds-field-focus-stroke)')]
  }
  // Shadcn outline buttons share the outlined field rest edge.
  const outline = '.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-btn--outline'
  if (rule === `${head}${outline}{border-color:var(--qds-control-stroke-strong);box-shadow:inset 0 0 0 100vmax var(--qds-button-outline-fill, var(--qds-control-fill-default))}`) {
    return [rule, `${head}@supports(color: light-dark(black, white))|@media not (prefers-contrast: more)|${outline}:where(:not(.disabled)){border-color:var(--_qds-edge, var(--qds-control-stroke-strong))}`]
  }
  // Clipped tab panels keep inline room for card edges.
  if (rule.endsWith('.qds-variant-shadcn:is(.qds-ui,.qds-ui *) .q-tab-panel{padding:var(--qds-space-md) 0}')) return [rule.replace('padding:var(--qds-space-md) 0}', 'padding:var(--qds-space-md) var(--qds-space-xs)}')]
  if (rule.endsWith('>.q-panel>.q-tab-panel{padding:var(--qds-space-lg) 0 0}')) return [rule.replace('padding:var(--qds-space-lg) 0 0}', 'padding:var(--qds-space-lg) var(--qds-space-xs) var(--qds-space-xs)}')]
  return [rule]
}

export function applyDeclaredFixes(rules) {
  const out = []
  for (const rule of rules) {
    const layered = rule.startsWith('@layer')
    const head = layered ? rule.slice(0, rule.lastIndexOf('|') + 1) : ''
    const important = layered ? '@layer qds-important|' : ''
    // Glass supplies these private hooks; the shared fallback stays byte-identical.
    const roleText = rule.match(/(?:^|\|)\.qds-ui (?:\.q-btn)?\.text-(primary|secondary|accent|positive|negative|warning|info)\{color:(var\(--qds-fg-\1\)) !important\}$/)
    if (roleText) {
      out.push(rule.replace(`color:${roleText[2]}`, `color:var(--_qds-context-role-text, ${roleText[2]})`))
      continue
    }
    if (/(?:^|\|)\.qds-ui \.q-btn:focus-visible\{outline:var\(--qds-focus-ring-width\) solid var\(--qds-stroke-focus\) !important(?:;outline-offset:var\(--qds-focus-ring-offset\))?\}$/.test(rule)) {
      out.push(rule.replace('solid var(--qds-stroke-focus)', 'solid var(--_qds-focus-on-surface, var(--qds-stroke-focus))'))
      continue
    }
    if (/(?:^|\|)\.qds-ui \.q-chip\{/.test(rule) && rule.includes(CHIP_EDGE[0])) {
      out.push(rule.replace(CHIP_EDGE[0], CHIP_EDGE[1]))
      continue
    }
    if (rule.endsWith(ACCENT_EDGE) && rule.includes('.q-btn:is(.bg-primary')) {
      out.push(rule)
      out.push(`${head}${PILL_BUTTON_EDGE}`)
      continue
    }
    // The mobile select dialog trades Quasar's 90vw for even space-lg gutters.
    if (rule.endsWith('.qds-ui .q-dialog__inner--minimized{padding:var(--qds-space-md)}')) {
      out.push(rule)
      out.push(layered ? `@media(max-width: 599.98px)|@layer qds-important|.qds-ui .q-select__dialog{width:calc(100vw - 2*var(--qds-space-lg)) !important}` : '@media(max-width: 599.98px)|.qds-ui .q-select__dialog{width:calc(100vw - 2*var(--qds-space-lg)) !important}')
      continue
    }
    // The primary-derived aliases re-resolve at every palette-bearing scope.
    if (rule.includes(PRESSED_ANCHOR) && rule.includes('--qds-fill-state-base: var(--qds-fg-strong)') && !rule.includes('--qds-banner-accent:') && rule.includes('--qds-row-radius: var(--qds-radius-md);')) {
      out.push(rule.replace('--qds-row-radius: var(--qds-radius-md);', `${PRIMARY_ALIASES};--qds-row-radius: var(--qds-radius-md);`))
      continue
    }
    if (rule.includes('color-scheme:dark;--qds-color-primary: #1976ca') && rule.includes('--qds-toggle-thumb-inset: 0.1875rem')) {
      out.push(rule.replace('--qds-toggle-thumb-inset: 0.1875rem;', `--qds-toggle-thumb-inset: 0.1875rem;${PRIMARY_ALIASES};`))
      continue
    }
    if (rule.endsWith(DISABLED_BEFORE)) {
      out.push(`${head}.qds-ui .q-item.disabled{color:var(--qds-text-strong);cursor:not-allowed}`)
      out.push(`${head}@supports(color: light-dark(#000, #fff))|.qds-ui .q-item.disabled{color:light-dark(color-mix(in srgb, var(--qds-text-strong) 15%, #000), color-mix(in srgb, var(--qds-text-strong) 15%, #fff))}`)
      continue
    }
    if (layered && rule.endsWith('.qds-ui .q-pagination .q-btn{flex:0 1 var(--qds-button-min-height);height:var(--qds-button-min-height);border-color:rgba(0,0,0,0);font-weight:var(--qds-font-weight-regular)}')) {
      out.push(`${head}.qds-ui .q-pagination .q-btn{flex:0 0 var(--qds-button-min-height);height:var(--qds-button-min-height);font-weight:var(--qds-font-weight-regular)}`)
      continue
    }
    if (layered && rule.endsWith('.qds-ui .q-pagination .q-btn{color:var(--qds-pagination-text, var(--qds-fg-default)) !important;background-color:var(--qds-pagination-bg, transparent) !important}')) {
      out.push(`${important}.qds-ui .q-pagination .q-btn--flat{color:var(--qds-pagination-text, var(--qds-fg-default)) !important;background-color:var(--qds-pagination-bg, transparent) !important}`)
      continue
    }
    if (!layered && rule.endsWith(PAGINATION_BASE_BEFORE_BODY)) {
      out.push(`${head}.qds-ui .q-pagination .q-btn{flex:0 0 var(--qds-button-min-height);height:var(--qds-button-min-height);font-weight:var(--qds-font-weight-regular)}`)
      out.push(`${head}.qds-ui .q-pagination .q-btn--flat{color:var(--qds-pagination-text, var(--qds-fg-default)) !important;background-color:var(--qds-pagination-bg, transparent) !important}`)
      continue
    }
    if (layered && rule.endsWith('.qds-ui .q-pagination .q-btn[aria-current=page]{color:var(--qds-pagination-active-text) !important;background-color:var(--qds-pagination-active-bg) !important}')) {
      out.push(`${important}.qds-ui .q-pagination .q-btn[aria-current=page]:not(.q-btn--outline,.q-btn--push,.q-btn--unelevated){color:var(--qds-pagination-active-text) !important;background-color:var(--qds-pagination-active-bg) !important}`)
      out.push(`@layer qds.quasar|.qds-ui .q-pagination .q-field{flex:none}`)
      continue
    }
    if (!layered && rule.endsWith(PAGINATION_ACTIVE_PLAIN_OLD)) {
      out.push(`${head}.qds-ui .q-pagination .q-btn[aria-current=page]{border-color:var(--qds-pagination-active-border);font-weight:var(--qds-font-weight-semibold)}`)
      out.push(`${head}.qds-ui .q-pagination .q-btn[aria-current=page]:not(.q-btn--outline,.q-btn--push,.q-btn--unelevated){color:var(--qds-pagination-active-text) !important;background-color:var(--qds-pagination-active-bg) !important}`)
      out.push(`${head}.qds-ui .q-pagination .q-field{flex:none}`)
      continue
    }
    if (rule.endsWith(ALPHA_BEFORE)) {
      out.push(`${important}.qds-ui .q-color-picker__alpha .q-slider__track{background-size:0 0 !important}`)
      continue
    }
    if (rule.endsWith(SHADCN_DISABLED)) continue
    if (rule.endsWith(SHADCN_HEADER_INPUT) || rule.endsWith(SHADCN_HEADER_INPUT_FOCUS)) continue
    if (rule.endsWith('.qds-ui .q-time__now-button{box-shadow:none}')) {
      out.push(rule)
      out.push(`${head}.qds-ui .q-color-picker__header input{font:inherit;color:var(--qds-fg-default);background:var(--qds-bg-flyout);border:var(--qds-border-width-control) solid var(--qds-control-stroke-strong);border-radius:var(--qds-radius-sm)}`)
      out.push(`${head}.qds-ui .q-color-picker__header input:focus-visible{outline:var(--qds-focus-ring-width) solid var(--qds-stroke-focus)}`)
      continue
    }
    // F07: header/footer toolbars inherit author ink; QTable's default grey-8 controls and white
    // toast actions take contrast-safe tokens; the QRange drag track shares the thumb focus ring.
    if (rule.endsWith('.qds-ui :is(.q-header,.q-footer) .q-toolbar{background:rgba(0,0,0,0)}')) {
      out.push(`${head}.qds-ui :is(.q-header,.q-footer) .q-toolbar{color:inherit;background:rgba(0,0,0,0)}`)
      continue
    }
    if (rule.endsWith('.qds-ui .q-slider .q-slider__thumb.q-slider--focus{outline:var(--qds-focus-ring-width) solid var(--qds-stroke-focus);outline-offset:var(--qds-focus-ring-offset)}')) {
      out.push(`${head}.qds-ui .q-slider :is(.q-slider__thumb.q-slider--focus,.q-slider__track-container:focus-visible){outline:var(--qds-focus-ring-width) solid var(--qds-stroke-focus);outline-offset:var(--qds-focus-ring-offset)}`)
      continue
    }
    if (rule.endsWith('.qds-ui .q-table{color:inherit;background:rgba(0,0,0,0)}')) {
      out.push(rule)
      out.push(`${head}.qds-ui .q-table__container .text-grey-8>:is(.q-checkbox__bg,.q-btn__content){--qds-selection-on: var(--qds-table-bg);color:var(--qds-fg-muted)}`)
      continue
    }
    if (rule.endsWith('.qds-ui .q-notification__caption{color:var(--qds-fg-muted);opacity:1}')) {
      out.push(rule)
      out.push(`${head}.qds-ui .q-notification .text-white>.q-btn__content{color:var(--qds-fg-default)}`)
      continue
    }
    out.push(rule)
  }
  return out.flatMap(applyLaneAReviewFixes)
}

const variant = (name) => `.qds-variant-${name}:is(.qds-ui,.qds-ui *)`
const ONE_TABS = ':is(.qds-ui.qds-variant-one,.qds-ui .qds-variant-one)'
const TERM_BAR_SCOPE = ':is(.qds-ui.qds-variant-term,.qds-ui .qds-variant-term)'
const SHADCN_REVIEW = variant('shadcn')
const SELECTED_OPTION = '.qds-option-group--card :is(.q-checkbox,.q-radio,.q-toggle):has(>.q-checkbox__inner--truthy,>.q-radio__inner--truthy,>.q-toggle__inner--truthy)'
const PICKER_HEADER = '.q-color-picker__header input'
const PICKER_TUNE = '.q-color-picker__tune-tab input'
const PICKER_INPUTS = ':is(.q-color-picker__header,.q-color-picker__tune-tab) input'
const CONTRAST = '@media(prefers-contrast: more),(forced-colors: active)|'
const STROKE = '{border-color:var(--qds-control-stroke-strong)}'
const OPTION_STROKE = '{border-color:var(--qds-stroke-focus)}'
const FLOATING_BADGE = '.q-btn-group>.q-btn-item .q-badge--floating'
const RADIUS_FULL = 'border-radius:var(--qds-radius-full)'
const TAB_TRACK = '{gap:var(--qds-space-xs);padding:var(--qds-space-xs);background:var(--qds-segmented-track-bg);' + RADIUS_FULL + '}'
const TAB_ARROW = '.qds-ui .q-tabs .q-tabs__arrow'
const SCROLLING_TABS = '.qds-ui .q-tabs--scrollable.q-tabs__arrows--outside:where(:not(body.mobile .q-tabs--mobile-without-arrows))'
const CAPTIONS = '.qds-ui .q-img__content>:is(.absolute-bottom,.absolute-top),.qds-ui .q-img__caption'
const OLD_PICKER_FILL = 'color:var(--qds-fg-default);background:var(--qds-control-fill-default);border:var(--qds-border-width-control) solid '
const NEW_PICKER_FILL = `${OLD_PICKER_FILL}rgba(0,0,0,0);border-radius:var(--qds-radius-control)`
const SEPARATOR_ITEM = '.qds-ui .q-list--separator>.q-item{border-radius:0}'
const TERM_BAR_EDGE = `${TERM_BAR_SCOPE} .q-bar:not(.q-bar--dark){border:var(--qds-border-width-control) solid var(--qds-border-subtle)}`
const EDITOR_TOOLBAR = '.q-editor__toolbar{gap:var(--qds-space-xs);padding:var(--qds-space-xs);border-color:var(--qds-stroke-divider)}'
const TERM_LOADING = `${TERM_BAR_SCOPE} .q-inner-loading{background:var(--qds-surface-0);-webkit-backdrop-filter:none;backdrop-filter:none}`
const REDUCED_MOTION = '@media(prefers-reduced-motion: reduce)|'
const STATIC_SPINNER = '.q-spinner-mat>.path{stroke-dasharray:var(--qds-spinner-static-arc);stroke-dashoffset:var(--qds-spinner-static-offset)}'
const GROUP_BADGE = `.qds-ui ${FLOATING_BADGE}{inset-inline:calc(100% - var(--qds-space-sm)) auto}`
const ONE_TREE_HEADER = `${ONE_TABS} .q-tree__node-header{min-height:2.75rem}`

// 0.11 review Lane A: compare the exact amended rules in their original cascade order.
const LANE_A_RULES = new Map([
  // Quasar emits q-textarea--autogrow; keep the resize declaration and cascade slot.
  [`${SHADCN_REVIEW} .q-textarea.q-field--autogrow .q-field__native{resize:none}`, [
    `${SHADCN_REVIEW} .q-textarea.q-textarea--autogrow .q-field__native{resize:none}`,
  ]],
  [`${CAPTIONS}{color:var(--qds-text-on-solid);background:linear-gradient(180deg, transparent, var(--qds-media-scrim))}`, [
    `${CAPTIONS}{color:var(--qds-media-scrim-fg);background:linear-gradient(180deg, var(--qds-media-scrim), var(--qds-media-scrim-strong))}`,
  ]],
  ['.qds-ui .q-parallax{overflow:hidden;color:var(--qds-text-on-solid);background:var(--qds-bg-surface-1);border-radius:var(--qds-card-radius)}', [
    '.qds-ui .q-parallax{overflow:hidden;color:var(--qds-media-scrim-fg);background:var(--qds-media-scrim-strong);border-radius:var(--qds-card-radius)}',
    '.qds-ui .q-parallax__content{background:linear-gradient(180deg, var(--qds-media-scrim), var(--qds-media-scrim-strong))}',
  ]],
  [`${SHADCN_REVIEW} .q-parallax{color:var(--qds-fg-default)}`, []],
  [`${ONE_TABS} .q-tabs .q-tabs__content${TAB_TRACK}`, [
    `${ONE_TABS} .q-tabs:where(:not(.q-color-picker *)) .q-tabs__content${TAB_TRACK}`,
    `${ONE_TABS} .q-tabs--vertical .q-tabs__content{border-radius:var(--qds-radius-lg)}`,
  ]],
  [`${ONE_TABS} .q-tab{min-height:var(--qds-control-size-md);${RADIUS_FULL}}`, [
    `${ONE_TABS} .q-tab{min-height:var(--qds-control-size-md);${RADIUS_FULL}}`,
    `${ONE_TABS} .q-tabs--vertical .q-tab{border-radius:var(--qds-radius-control)}`,
  ]],
  [`.qds-ui ${PICKER_HEADER}{font:inherit;color:var(--qds-fg-default);background:var(--qds-bg-flyout);border:var(--qds-border-width-control) solid var(--qds-control-stroke-strong);border-radius:var(--qds-radius-sm)}`, [
    `.qds-ui ${PICKER_HEADER}{font:inherit;${NEW_PICKER_FILL}}`,
  ]],
  [`.qds-ui ${PICKER_TUNE}{min-height:var(--qds-control-size-sm);${OLD_PICKER_FILL}var(--qds-stroke-default);border-radius:var(--qds-radius-sm)}`, [
    `.qds-ui ${PICKER_TUNE}{min-height:var(--qds-control-size-sm);${NEW_PICKER_FILL}}`,
    ...['ink', 'term'].flatMap(name => [`${variant(name)} ${PICKER_HEADER}${STROKE}`, `${variant(name)} ${PICKER_TUNE}{border-color:var(--qds-stroke-default)}`]),
    `${SHADCN_REVIEW} ${PICKER_HEADER}${STROKE}`,
    `${CONTRAST}.qds-ui ${PICKER_INPUTS}${STROKE}`,
  ]],
  [`${TAB_ARROW}{color:var(--qds-fg-muted);text-shadow:none}`, [
    `${TAB_ARROW}{min-width:var(--qds-control-size-sm);color:var(--qds-fg-muted);font-size:var(--qds-control-icon-size-md);text-shadow:none}`,
    '.qds-ui .q-tabs--vertical .q-tabs__arrow{height:var(--qds-control-size-sm)}',
    `${SCROLLING_TABS}.q-tabs--horizontal{padding-inline:var(--qds-control-size-sm)}`,
    `${SCROLLING_TABS}.q-tabs--vertical{padding-block:var(--qds-control-size-sm)}`,
  ]],
  [`${SHADCN_REVIEW} .q-tabs .q-tabs__arrow{background:var(--qds-segmented-track-bg);border-radius:var(--qds-radius-sm);font-size:var(--qds-control-icon-size-lg)}`, [
    `${SHADCN_REVIEW} .q-tabs .q-tabs__arrow{background:var(--qds-segmented-track-bg);border-radius:var(--qds-radius-sm)}`,
  ]],
  ['.qds-ui .q-badge--multi-line{word-break:normal}', [
    '.qds-ui .q-badge--multi-line{padding-block:var(--qds-space-xs);word-break:normal;border-radius:min(var(--qds-badge-radius),var(--qds-radius-md))}',
  ]],
  [TERM_BAR_EDGE, [TERM_BAR_EDGE, `${TERM_BAR_SCOPE} .q-bar--dark:where(:not([class*=bg-],[style*=background]))>.q-btn--flat{color:inherit}`]],
  [GROUP_BADGE, [GROUP_BADGE, ...['win', 'default'].map(name => `${variant(name)} ${FLOATING_BADGE}{top:calc(-1*var(--qds-space-sm))}`)]],
  [ONE_TREE_HEADER, [`${ONE_TABS} .q-tree__node--selected::after{display:none}`, `@media(forced-colors: active)|${ONE_TABS} .q-tree__node--selected{outline:1px solid Highlight;outline-offset:-1px}`, ONE_TREE_HEADER]],
  [SEPARATOR_ITEM, [SEPARATOR_ITEM, ...['one', 'term'].map(name => `${variant(name)} .q-list--separator>.q-virtual-scroll__content>.q-item-type+.q-item-type{border-radius:0}`)]],
  [`.qds-ui ${SELECTED_OPTION}{background:var(--qds-surface-brand-soft);border-color:var(--qds-stroke-focus)}`, [
    `.qds-ui ${SELECTED_OPTION}{background:var(--qds-surface-brand-soft)}`,
    `.qds-ui ${SELECTED_OPTION}:not(.disabled) :is(.q-checkbox__label,.q-radio__label,.q-toggle__label){color:var(--qds-fg-brand);font-weight:var(--qds-font-weight-semibold)}`,
    ...['ink', 'term'].map(name => `${variant(name)} ${SELECTED_OPTION}${OPTION_STROKE}`),
    `${CONTRAST}.qds-ui ${SELECTED_OPTION}${OPTION_STROKE}`,
  ]],
  ['.qds-ui :is(.q-date__months,.q-date__years-content){gap:var(--qds-space-xs)}', [
    '.qds-ui :is(.q-date__months,.q-date__years-content){row-gap:var(--qds-space-xs)}',
    '.qds-ui .q-date__years-item{min-width:0}',
    '.qds-ui .q-date__years-item>.q-btn{padding-inline:var(--qds-space-xs)}',
  ]],
  ['.qds-ui .q-dialog .q-stepper{background:rgba(0,0,0,0)}', [
    '.qds-ui .q-dialog .q-stepper{background:rgba(0,0,0,0)}',
    '.qds-ui .q-stepper__header--contracted .q-stepper__label{display:block;position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
  ]],
  [`.qds-ui ${EDITOR_TOOLBAR}`, [`.qds-ui ${EDITOR_TOOLBAR}`, '.qds-ui .q-editor__toolbar:first-child{flex-wrap:wrap}']],
  ['.qds-ui .qds-pin{display:flex;flex-wrap:wrap;gap:var(--qds-space-sm)}', ['.qds-ui .qds-pin{display:flex;flex-wrap:nowrap;gap:var(--qds-space-sm)}']],
  ['.qds-ui .qds-pin>.q-field{flex:none;width:var(--qds-field-height)}', ['.qds-ui .qds-pin>.q-field{flex:0 1 var(--qds-field-height);min-width:0;--qds-field-padding-inline: 0}']],
  ['.qds-ui .qds-pin .q-field__control{padding-inline:0}', ['.qds-ui .qds-pin>.q-field .q-field__control{padding-inline:0}']],
  [TERM_LOADING, [TERM_LOADING, `${REDUCED_MOTION}.qds-ui ${STATIC_SPINNER}`]],
  [`${REDUCED_MOTION}:is(.qds-ui.qds-variant-shadcn,.qds-ui .qds-variant-shadcn) ${STATIC_SPINNER}`, []],
  [`${SHADCN_REVIEW} ${SELECTED_OPTION}${OPTION_STROKE}`, [`${SHADCN_REVIEW} ${SELECTED_OPTION}{background:var(--qds-state-selected)}`, `${CONTRAST}${SHADCN_REVIEW} ${SELECTED_OPTION}${OPTION_STROKE}`]],
])

function applyLaneAReviewFixes(rule) {
  const layer = rule.startsWith('@layer qds.quasar|') ? '@layer qds.quasar|' : ''
  const changes = LANE_A_RULES.get(rule.slice(layer.length))
  return changes ? changes.map(change => `${layer}${change}`) : [rule]
}
