// T189 replaced whole-bundle equality with immutable historical characterization
// plus an enumerated list of reviewed changes. The frozen baseline hashes are
// never regenerated; applyDeclaredFixes rewrites the flattened baseline rule list
// so the rest of it must still match verbatim, and an unlisted change still fails.

// The five primary-derived aliases re-resolve at every palette-bearing scope.
const PRESSED_ANCHOR = '--ods-color-primary-pressed: color-mix(in srgb, var(--ods-color-primary) var(--ods-fill-pressed-mix), var(--ods-fill-state-base))'
const PRIMARY_ALIASES = '--ods-banner-accent: var(--ods-color-primary);--ods-banner-accent-rgb: var(--ods-color-primary-rgb);--ods-notify-accent: var(--ods-color-primary);--ods-notify-accent-rgb: var(--ods-color-primary-rgb);--ods-pagination-active-border: rgba(var(--ods-color-primary-rgb), var(--ods-tonal-border-opacity))'

// Rule-level declared fixes, applied to the flattened rule list as compiled.
const SHADCN_DISABLED = '.ods-variant-shadcn:is(.ods-ui,.ods-ui *) .q-item.disabled{color:var(--ods-fg-disabled)}'
const PAGINATION_BASE_BEFORE_BODY = '.ods-ui .q-pagination .q-btn{flex:0 1 var(--ods-button-min-height);height:var(--ods-button-min-height);color:var(--ods-pagination-text, var(--ods-fg-default)) !important;background-color:var(--ods-pagination-bg, transparent) !important;border-color:rgba(0,0,0,0);font-weight:var(--ods-font-weight-regular)}'
const PAGINATION_ACTIVE_PLAIN_OLD = '.ods-ui .q-pagination .q-btn[aria-current=page]{color:var(--ods-pagination-active-text) !important;background-color:var(--ods-pagination-active-bg) !important;border-color:var(--ods-pagination-active-border);font-weight:var(--ods-font-weight-semibold)}'
const DISABLED_BEFORE = '.ods-ui .q-expansion-item>.q-expansion-item__container>.q-item.disabled{color:var(--ods-fg-disabled);cursor:not-allowed}'
const ALPHA_BEFORE = '.ods-ui .q-color-picker__alpha .q-slider__track{background-color:rgba(0,0,0,0) !important;background-size:0 0 !important}'
const SHADCN_HEADER_INPUT = '.ods-variant-shadcn:is(.ods-ui,.ods-ui *) .q-color-picker__header input{font:inherit;color:var(--ods-fg-default);background:var(--ods-control-fill-default);border:var(--ods-border-width-control) solid var(--ods-control-stroke-strong);border-radius:var(--ods-radius-sm)}'
const SHADCN_HEADER_INPUT_FOCUS = '.ods-variant-shadcn:is(.ods-ui,.ods-ui *) .q-color-picker__header input:focus-visible{outline:var(--ods-focus-ring-width) solid var(--ods-stroke-focus)}'

// F06: pills draw one stroke, since per-side elevation colours meet on a full radius in hard seams.
const CHIP_EDGE = ['border:var(--ods-border-width-control) solid;border-color:var(--ods-control-stroke-top) var(--ods-control-stroke-default) var(--ods-control-stroke-bottom);', 'border:var(--ods-border-width-control) solid color-mix(in srgb, var(--ods-control-stroke-top), var(--ods-control-stroke-bottom));']
const ACCENT_EDGE = '{border-color:var(--ods-control-stroke-on-accent-top) var(--ods-control-stroke-on-accent-top) var(--ods-control-stroke-on-accent-bottom)}'
const PILL_BUTTON_EDGE = '.ods-ui [class*=q-btn--round]{--ods-control-stroke-top: var(--ods-control-stroke-default);--ods-control-stroke-bottom: var(--ods-control-stroke-top);--ods-control-stroke-on-accent-bottom: var(--ods-control-stroke-on-accent-top)}'

export function applyDeclaredFixes(rules) {
  const out = []
  for (const rule of rules) {
    const layered = rule.startsWith('@layer')
    const head = layered ? rule.slice(0, rule.lastIndexOf('|') + 1) : ''
    const important = layered ? '@layer ods-important|' : ''
    // Glass supplies these private hooks; the shared fallback stays byte-identical.
    const roleText = rule.match(/(?:^|\|)\.ods-ui (?:\.q-btn)?\.text-(primary|secondary|accent|positive|negative|warning|info)\{color:(var\(--ods-fg-\1\)) !important\}$/)
    if (roleText) {
      out.push(rule.replace(`color:${roleText[2]}`, `color:var(--_ods-context-role-text, ${roleText[2]})`))
      continue
    }
    if (/(?:^|\|)\.ods-ui \.q-btn:focus-visible\{outline:var\(--ods-focus-ring-width\) solid var\(--ods-stroke-focus\) !important(?:;outline-offset:var\(--ods-focus-ring-offset\))?\}$/.test(rule)) {
      out.push(rule.replace('solid var(--ods-stroke-focus)', 'solid var(--_ods-focus-on-surface, var(--ods-stroke-focus))'))
      continue
    }
    if (/(?:^|\|)\.ods-ui \.q-chip\{/.test(rule) && rule.includes(CHIP_EDGE[0])) {
      out.push(rule.replace(CHIP_EDGE[0], CHIP_EDGE[1]))
      continue
    }
    if (rule.endsWith(ACCENT_EDGE) && rule.includes('.q-btn:is(.bg-primary')) {
      out.push(rule)
      out.push(`${head}${PILL_BUTTON_EDGE}`)
      continue
    }
    // The mobile select dialog trades Quasar's 90vw for even space-lg gutters.
    if (rule.endsWith('.ods-ui .q-dialog__inner--minimized{padding:var(--ods-space-md)}')) {
      out.push(rule)
      out.push(layered ? `@media(max-width: 599.98px)|@layer ods-important|.ods-ui .q-select__dialog{width:calc(100vw - 2*var(--ods-space-lg)) !important}` : '@media(max-width: 599.98px)|.ods-ui .q-select__dialog{width:calc(100vw - 2*var(--ods-space-lg)) !important}')
      continue
    }
    // The primary-derived aliases re-resolve at every palette-bearing scope.
    if (rule.includes(PRESSED_ANCHOR) && rule.includes('--ods-fill-state-base: var(--ods-fg-strong)') && !rule.includes('--ods-banner-accent:') && rule.includes('--ods-row-radius: var(--ods-radius-md);')) {
      out.push(rule.replace('--ods-row-radius: var(--ods-radius-md);', `${PRIMARY_ALIASES};--ods-row-radius: var(--ods-radius-md);`))
      continue
    }
    if (rule.includes('color-scheme:dark;--ods-color-primary: #1976ca') && rule.includes('--ods-toggle-thumb-inset: 0.1875rem')) {
      out.push(rule.replace('--ods-toggle-thumb-inset: 0.1875rem;', `--ods-toggle-thumb-inset: 0.1875rem;${PRIMARY_ALIASES};`))
      continue
    }
    if (rule.endsWith(DISABLED_BEFORE)) {
      out.push(`${head}.ods-ui .q-item.disabled{color:var(--ods-text-strong);cursor:not-allowed}`)
      out.push(`${head}@supports(color: light-dark(#000, #fff))|.ods-ui .q-item.disabled{color:light-dark(color-mix(in srgb, var(--ods-text-strong) 15%, #000), color-mix(in srgb, var(--ods-text-strong) 15%, #fff))}`)
      continue
    }
    if (layered && rule.endsWith('.ods-ui .q-pagination .q-btn{flex:0 1 var(--ods-button-min-height);height:var(--ods-button-min-height);border-color:rgba(0,0,0,0);font-weight:var(--ods-font-weight-regular)}')) {
      out.push(`${head}.ods-ui .q-pagination .q-btn{flex:0 0 var(--ods-button-min-height);height:var(--ods-button-min-height);font-weight:var(--ods-font-weight-regular)}`)
      continue
    }
    if (layered && rule.endsWith('.ods-ui .q-pagination .q-btn{color:var(--ods-pagination-text, var(--ods-fg-default)) !important;background-color:var(--ods-pagination-bg, transparent) !important}')) {
      out.push(`${important}.ods-ui .q-pagination .q-btn--flat{color:var(--ods-pagination-text, var(--ods-fg-default)) !important;background-color:var(--ods-pagination-bg, transparent) !important}`)
      continue
    }
    if (!layered && rule.endsWith(PAGINATION_BASE_BEFORE_BODY)) {
      out.push(`${head}.ods-ui .q-pagination .q-btn{flex:0 0 var(--ods-button-min-height);height:var(--ods-button-min-height);font-weight:var(--ods-font-weight-regular)}`)
      out.push(`${head}.ods-ui .q-pagination .q-btn--flat{color:var(--ods-pagination-text, var(--ods-fg-default)) !important;background-color:var(--ods-pagination-bg, transparent) !important}`)
      continue
    }
    if (layered && rule.endsWith('.ods-ui .q-pagination .q-btn[aria-current=page]{color:var(--ods-pagination-active-text) !important;background-color:var(--ods-pagination-active-bg) !important}')) {
      out.push(`${important}.ods-ui .q-pagination .q-btn[aria-current=page]:not(.q-btn--outline,.q-btn--push,.q-btn--unelevated){color:var(--ods-pagination-active-text) !important;background-color:var(--ods-pagination-active-bg) !important}`)
      out.push(`@layer ods.quasar|.ods-ui .q-pagination .q-field{flex:none}`)
      continue
    }
    if (!layered && rule.endsWith(PAGINATION_ACTIVE_PLAIN_OLD)) {
      out.push(`${head}.ods-ui .q-pagination .q-btn[aria-current=page]{border-color:var(--ods-pagination-active-border);font-weight:var(--ods-font-weight-semibold)}`)
      out.push(`${head}.ods-ui .q-pagination .q-btn[aria-current=page]:not(.q-btn--outline,.q-btn--push,.q-btn--unelevated){color:var(--ods-pagination-active-text) !important;background-color:var(--ods-pagination-active-bg) !important}`)
      out.push(`${head}.ods-ui .q-pagination .q-field{flex:none}`)
      continue
    }
    if (rule.endsWith(ALPHA_BEFORE)) {
      out.push(`${important}.ods-ui .q-color-picker__alpha .q-slider__track{background-size:0 0 !important}`)
      continue
    }
    if (rule.endsWith(SHADCN_DISABLED)) continue
    if (rule.endsWith(SHADCN_HEADER_INPUT) || rule.endsWith(SHADCN_HEADER_INPUT_FOCUS)) continue
    if (rule.endsWith('.ods-ui .q-time__now-button{box-shadow:none}')) {
      out.push(rule)
      out.push(`${head}.ods-ui .q-color-picker__header input{font:inherit;color:var(--ods-fg-default);background:var(--ods-bg-flyout);border:var(--ods-border-width-control) solid var(--ods-control-stroke-strong);border-radius:var(--ods-radius-sm)}`)
      out.push(`${head}.ods-ui .q-color-picker__header input:focus-visible{outline:var(--ods-focus-ring-width) solid var(--ods-stroke-focus)}`)
      continue
    }
    // F07: header/footer toolbars inherit author ink; QTable's default grey-8 controls and white
    // toast actions take contrast-safe tokens; the QRange drag track shares the thumb focus ring.
    if (rule.endsWith('.ods-ui :is(.q-header,.q-footer) .q-toolbar{background:rgba(0,0,0,0)}')) {
      out.push(`${head}.ods-ui :is(.q-header,.q-footer) .q-toolbar{color:inherit;background:rgba(0,0,0,0)}`)
      continue
    }
    if (rule.endsWith('.ods-ui .q-slider .q-slider__thumb.q-slider--focus{outline:var(--ods-focus-ring-width) solid var(--ods-stroke-focus);outline-offset:var(--ods-focus-ring-offset)}')) {
      out.push(`${head}.ods-ui .q-slider :is(.q-slider__thumb.q-slider--focus,.q-slider__track-container:focus-visible){outline:var(--ods-focus-ring-width) solid var(--ods-stroke-focus);outline-offset:var(--ods-focus-ring-offset)}`)
      continue
    }
    if (rule.endsWith('.ods-ui .q-table{color:inherit;background:rgba(0,0,0,0)}')) {
      out.push(rule)
      out.push(`${head}.ods-ui .q-table__container .text-grey-8>:is(.q-checkbox__bg,.q-btn__content){--ods-selection-on: var(--ods-table-bg);color:var(--ods-fg-muted)}`)
      continue
    }
    if (rule.endsWith('.ods-ui .q-notification__caption{color:var(--ods-fg-muted);opacity:1}')) {
      out.push(rule)
      out.push(`${head}.ods-ui .q-notification .text-white>.q-btn__content{color:var(--ods-fg-default)}`)
      continue
    }
    out.push(rule)
  }
  return out.flatMap(applyLaneAReviewFixes)
}

const variant = (name) => `.ods-variant-${name}:is(.ods-ui,.ods-ui *)`
const ONE_TABS = ':is(.ods-ui.ods-variant-one,.ods-ui .ods-variant-one)'
const TERM_BAR_SCOPE = ':is(.ods-ui.ods-variant-term,.ods-ui .ods-variant-term)'
const SHADCN_REVIEW = variant('shadcn')
const SELECTED_OPTION = '.ods-option-group--card :is(.q-checkbox,.q-radio,.q-toggle):has(>.q-checkbox__inner--truthy,>.q-radio__inner--truthy,>.q-toggle__inner--truthy)'
const PICKER_HEADER = '.q-color-picker__header input'
const PICKER_TUNE = '.q-color-picker__tune-tab input'
const PICKER_INPUTS = ':is(.q-color-picker__header,.q-color-picker__tune-tab) input'
const CONTRAST = '@media(prefers-contrast: more),(forced-colors: active)|'
const STROKE = '{border-color:var(--ods-control-stroke-strong)}'
const OPTION_STROKE = '{border-color:var(--ods-stroke-focus)}'
const FLOATING_BADGE = '.q-btn-group>.q-btn-item .q-badge--floating'
const RADIUS_FULL = 'border-radius:var(--ods-radius-full)'
const TAB_TRACK = '{gap:var(--ods-space-xs);padding:var(--ods-space-xs);background:var(--ods-segmented-track-bg);' + RADIUS_FULL + '}'
const TAB_ARROW = '.ods-ui .q-tabs .q-tabs__arrow'
const SCROLLING_TABS = '.ods-ui .q-tabs--scrollable.q-tabs__arrows--outside:where(:not(body.mobile .q-tabs--mobile-without-arrows))'
const CAPTIONS = '.ods-ui .q-img__content>:is(.absolute-bottom,.absolute-top),.ods-ui .q-img__caption'
const OLD_PICKER_FILL = 'color:var(--ods-fg-default);background:var(--ods-control-fill-default);border:var(--ods-border-width-control) solid '
const NEW_PICKER_FILL = `${OLD_PICKER_FILL}rgba(0,0,0,0);border-radius:var(--ods-radius-control)`
const SEPARATOR_ITEM = '.ods-ui .q-list--separator>.q-item{border-radius:0}'
const TERM_BAR_EDGE = `${TERM_BAR_SCOPE} .q-bar:not(.q-bar--dark){border:var(--ods-border-width-control) solid var(--ods-border-subtle)}`
const EDITOR_TOOLBAR = '.q-editor__toolbar{gap:var(--ods-space-xs);padding:var(--ods-space-xs);border-color:var(--ods-stroke-divider)}'
const TERM_LOADING = `${TERM_BAR_SCOPE} .q-inner-loading{background:var(--ods-surface-0);-webkit-backdrop-filter:none;backdrop-filter:none}`
const REDUCED_MOTION = '@media(prefers-reduced-motion: reduce)|'
const STATIC_SPINNER = '.q-spinner-mat>.path{stroke-dasharray:var(--ods-spinner-static-arc);stroke-dashoffset:var(--ods-spinner-static-offset)}'
const GROUP_BADGE = `.ods-ui ${FLOATING_BADGE}{inset-inline:calc(100% - var(--ods-space-sm)) auto}`
const ONE_TREE_HEADER = `${ONE_TABS} .q-tree__node-header{min-height:2.75rem}`

// 0.11 review Lane A: compare the exact amended rules in their original cascade order.
const LANE_A_RULES = new Map([
  // Quasar emits q-textarea--autogrow; keep the resize declaration and cascade slot.
  [`${SHADCN_REVIEW} .q-textarea.q-field--autogrow .q-field__native{resize:none}`, [
    `${SHADCN_REVIEW} .q-textarea.q-textarea--autogrow .q-field__native{resize:none}`,
  ]],
  [`${CAPTIONS}{color:var(--ods-text-on-solid);background:linear-gradient(180deg, transparent, var(--ods-media-scrim))}`, [
    `${CAPTIONS}{color:var(--ods-media-scrim-fg);background:linear-gradient(180deg, var(--ods-media-scrim), var(--ods-media-scrim-strong))}`,
  ]],
  ['.ods-ui .q-parallax{overflow:hidden;color:var(--ods-text-on-solid);background:var(--ods-bg-surface-1);border-radius:var(--ods-card-radius)}', [
    '.ods-ui .q-parallax{overflow:hidden;color:var(--ods-media-scrim-fg);background:var(--ods-media-scrim-strong);border-radius:var(--ods-card-radius)}',
    '.ods-ui .q-parallax__content{background:linear-gradient(180deg, var(--ods-media-scrim), var(--ods-media-scrim-strong))}',
  ]],
  [`${SHADCN_REVIEW} .q-parallax{color:var(--ods-fg-default)}`, []],
  [`${ONE_TABS} .q-tabs .q-tabs__content${TAB_TRACK}`, [
    `${ONE_TABS} .q-tabs:where(:not(.q-color-picker *)) .q-tabs__content${TAB_TRACK}`,
    `${ONE_TABS} .q-tabs--vertical .q-tabs__content{border-radius:var(--ods-radius-lg)}`,
  ]],
  [`${ONE_TABS} .q-tab{min-height:var(--ods-control-size-md);${RADIUS_FULL}}`, [
    `${ONE_TABS} .q-tab{min-height:var(--ods-control-size-md);${RADIUS_FULL}}`,
    `${ONE_TABS} .q-tabs--vertical .q-tab{border-radius:var(--ods-radius-control)}`,
  ]],
  [`.ods-ui ${PICKER_HEADER}{font:inherit;color:var(--ods-fg-default);background:var(--ods-bg-flyout);border:var(--ods-border-width-control) solid var(--ods-control-stroke-strong);border-radius:var(--ods-radius-sm)}`, [
    `.ods-ui ${PICKER_HEADER}{font:inherit;${NEW_PICKER_FILL}}`,
  ]],
  [`.ods-ui ${PICKER_TUNE}{min-height:var(--ods-control-size-sm);${OLD_PICKER_FILL}var(--ods-stroke-default);border-radius:var(--ods-radius-sm)}`, [
    `.ods-ui ${PICKER_TUNE}{min-height:var(--ods-control-size-sm);${NEW_PICKER_FILL}}`,
    ...['ink', 'term'].flatMap(name => [`${variant(name)} ${PICKER_HEADER}${STROKE}`, `${variant(name)} ${PICKER_TUNE}{border-color:var(--ods-stroke-default)}`]),
    `${SHADCN_REVIEW} ${PICKER_HEADER}${STROKE}`,
    `${CONTRAST}.ods-ui ${PICKER_INPUTS}${STROKE}`,
  ]],
  [`${TAB_ARROW}{color:var(--ods-fg-muted);text-shadow:none}`, [
    `${TAB_ARROW}{min-width:var(--ods-control-size-sm);color:var(--ods-fg-muted);font-size:var(--ods-control-icon-size-md);text-shadow:none}`,
    '.ods-ui .q-tabs--vertical .q-tabs__arrow{height:var(--ods-control-size-sm)}',
    `${SCROLLING_TABS}.q-tabs--horizontal{padding-inline:var(--ods-control-size-sm)}`,
    `${SCROLLING_TABS}.q-tabs--vertical{padding-block:var(--ods-control-size-sm)}`,
  ]],
  [`${SHADCN_REVIEW} .q-tabs .q-tabs__arrow{background:var(--ods-segmented-track-bg);border-radius:var(--ods-radius-sm);font-size:var(--ods-control-icon-size-lg)}`, [
    `${SHADCN_REVIEW} .q-tabs .q-tabs__arrow{background:var(--ods-segmented-track-bg);border-radius:var(--ods-radius-sm)}`,
  ]],
  ['.ods-ui .q-badge--multi-line{word-break:normal}', [
    '.ods-ui .q-badge--multi-line{padding-block:var(--ods-space-xs);word-break:normal;border-radius:min(var(--ods-badge-radius),var(--ods-radius-md))}',
  ]],
  [TERM_BAR_EDGE, [TERM_BAR_EDGE, `${TERM_BAR_SCOPE} .q-bar--dark:where(:not([class*=bg-],[style*=background]))>.q-btn--flat{color:inherit}`]],
  [GROUP_BADGE, [GROUP_BADGE, ...['win', 'default'].map(name => `${variant(name)} ${FLOATING_BADGE}{top:calc(-1*var(--ods-space-sm))}`)]],
  [ONE_TREE_HEADER, [`${ONE_TABS} .q-tree__node--selected::after{display:none}`, `@media(forced-colors: active)|${ONE_TABS} .q-tree__node--selected{outline:1px solid Highlight;outline-offset:-1px}`, ONE_TREE_HEADER]],
  [SEPARATOR_ITEM, [SEPARATOR_ITEM, ...['one', 'term'].map(name => `${variant(name)} .q-list--separator>.q-virtual-scroll__content>.q-item-type+.q-item-type{border-radius:0}`)]],
  [`.ods-ui ${SELECTED_OPTION}{background:var(--ods-surface-brand-soft);border-color:var(--ods-stroke-focus)}`, [
    `.ods-ui ${SELECTED_OPTION}{background:var(--ods-surface-brand-soft)}`,
    `.ods-ui ${SELECTED_OPTION}:not(.disabled) :is(.q-checkbox__label,.q-radio__label,.q-toggle__label){color:var(--ods-fg-brand);font-weight:var(--ods-font-weight-semibold)}`,
    ...['ink', 'term'].map(name => `${variant(name)} ${SELECTED_OPTION}${OPTION_STROKE}`),
    `${CONTRAST}.ods-ui ${SELECTED_OPTION}${OPTION_STROKE}`,
  ]],
  ['.ods-ui :is(.q-date__months,.q-date__years-content){gap:var(--ods-space-xs)}', [
    '.ods-ui :is(.q-date__months,.q-date__years-content){row-gap:var(--ods-space-xs)}',
    '.ods-ui .q-date__years-item{min-width:0}',
    '.ods-ui .q-date__years-item>.q-btn{padding-inline:var(--ods-space-xs)}',
  ]],
  ['.ods-ui .q-dialog .q-stepper{background:rgba(0,0,0,0)}', [
    '.ods-ui .q-dialog .q-stepper{background:rgba(0,0,0,0)}',
    '.ods-ui .q-stepper__header--contracted .q-stepper__label{display:block;position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
  ]],
  [`.ods-ui ${EDITOR_TOOLBAR}`, [`.ods-ui ${EDITOR_TOOLBAR}`, '.ods-ui .q-editor__toolbar:first-child{flex-wrap:wrap}']],
  ['.ods-ui .ods-pin{display:flex;flex-wrap:wrap;gap:var(--ods-space-sm)}', ['.ods-ui .ods-pin{display:flex;flex-wrap:nowrap;gap:var(--ods-space-sm)}']],
  ['.ods-ui .ods-pin>.q-field{flex:none;width:var(--ods-field-height)}', ['.ods-ui .ods-pin>.q-field{flex:0 1 var(--ods-field-height);min-width:0;--ods-field-padding-inline: 0}']],
  ['.ods-ui .ods-pin .q-field__control{padding-inline:0}', ['.ods-ui .ods-pin>.q-field .q-field__control{padding-inline:0}']],
  [TERM_LOADING, [TERM_LOADING, `${REDUCED_MOTION}.ods-ui ${STATIC_SPINNER}`]],
  [`${REDUCED_MOTION}:is(.ods-ui.ods-variant-shadcn,.ods-ui .ods-variant-shadcn) ${STATIC_SPINNER}`, []],
  [`${SHADCN_REVIEW} ${SELECTED_OPTION}${OPTION_STROKE}`, [`${SHADCN_REVIEW} ${SELECTED_OPTION}{background:var(--ods-state-selected)}`, `${CONTRAST}${SHADCN_REVIEW} ${SELECTED_OPTION}${OPTION_STROKE}`]],
])

function applyLaneAReviewFixes(rule) {
  const layer = rule.startsWith('@layer ods.quasar|') ? '@layer ods.quasar|' : ''
  const changes = LANE_A_RULES.get(rule.slice(layer.length))
  return changes ? changes.map(change => `${layer}${change}`) : [rule]
}
