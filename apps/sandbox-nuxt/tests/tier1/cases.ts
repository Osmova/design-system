// Tier 1 harness cases on /tier1 (owned by the harness; skins add expectations, not cases).
// `target` is the measured element and `on` the element that carries the state (focus, aria-invalid)
// when it is another one, both Playwright selectors; `open` opens an overlay first. Each state is
// checked on the page before measuring.

export const TIER1 = [
  'button', 'field', 'input', 'select', 'checkbox', 'radio', 'switch', 'card', 'badge', 'avatar',
  'separator', 'alert', 'progress', 'spinner', 'tooltip', 'menu', 'dialog', 'tabs',
] as const
export type Tier1 = (typeof TIER1)[number]

export type State = 'rest' | 'hover' | 'focus-visible' | 'open' | 'invalid' | 'disabled' | 'readonly' | 'checked' | 'active'

export interface Tier1Case {
  id: string
  component: Tier1
  state: State
  target: string
  on?: string
  open?: { by: 'click' | 'hover', trigger: string }
}

// The selector each state must match on the measured element (or `on`), so a case
// cannot pass without reaching its state.
export const STATE_CHECK: Record<State, string | null> = {
  'rest': null,
  'hover': ':hover',
  'focus-visible': ':focus-visible',
  'open': null, // checked on the opener: aria-expanded or data-state open
  'invalid': '[aria-invalid=true], :has([aria-invalid=true])',
  'disabled': ':disabled, [data-disabled], [aria-disabled=true], :has(:disabled), :has([data-disabled])',
  'readonly': '[readonly], :has([readonly])',
  'checked': '[data-state=checked], [aria-checked=true], :has([data-state=checked])',
  'active': '[data-state=active], [aria-selected=true]',
}

const menu = { by: 'click', trigger: '#t1-menu-trigger' } as const
const dialog = { by: 'click', trigger: '#t1-dialog-trigger' } as const
const listbox = { by: 'click', trigger: '#t1-select' } as const
const tooltip = { by: 'hover', trigger: '#t1-tooltip-trigger' } as const

const c = (component: Tier1, name: string, state: State, target: string, extra: Partial<Tier1Case> = {}): Tier1Case =>
  ({ id: `${component}/${name}`, component, state, target, ...extra })

export const CASES: Tier1Case[] = [
  c('button', 'primary', 'rest', '#t1-button'),
  c('button', 'primary-hover', 'hover', '#t1-button'),
  c('button', 'primary-focus', 'focus-visible', '#t1-button'),
  c('button', 'primary-disabled', 'disabled', '#t1-button-disabled'),
  c('button', 'sm', 'rest', '#t1-button-sm'),
  c('button', 'lg', 'rest', '#t1-button-lg'),
  c('button', 'neutral', 'rest', '#t1-button-neutral'),
  c('button', 'outline', 'rest', '#t1-button-outline'),
  c('button', 'soft', 'rest', '#t1-button-soft'),
  c('button', 'ghost', 'rest', '#t1-button-ghost'),
  c('button', 'ghost-hover', 'hover', '#t1-button-ghost'),
  c('button', 'label', 'rest', '#t1-button [data-slot=label]'),

  c('spinner', 'icon', 'rest', '#t1-spinner [data-slot=leadingIcon]'),

  c('field', 'label', 'rest', '#t1-field [data-slot=label]'),
  c('field', 'description', 'rest', '#t1-field [data-slot=description]'),
  c('field', 'help', 'rest', '#t1-field [data-slot=help]'),
  c('field', 'error', 'invalid', '#t1-field-invalid [data-slot=error]', { on: '#t1-field-invalid-control' }),
  c('field', 'error-label', 'invalid', '#t1-field-invalid [data-slot=label]', { on: '#t1-field-invalid-control' }),

  c('input', 'rest', 'rest', '#t1-input'),
  c('input', 'hover', 'hover', '#t1-input'),
  c('input', 'focus', 'focus-visible', '#t1-input'),
  c('input', 'invalid', 'invalid', '#t1-field-invalid-control'),
  c('input', 'disabled', 'disabled', '#t1-input-disabled'),
  c('input', 'readonly', 'readonly', '#t1-input-readonly'),
  c('input', 'textarea', 'rest', '#t1-textarea'),
  c('input', 'textarea-focus', 'focus-visible', '#t1-textarea'),
  c('input', 'textarea-disabled', 'disabled', '#t1-textarea-disabled'),
  c('input', 'textarea-readonly', 'readonly', '#t1-textarea-readonly'),

  c('select', 'trigger', 'rest', '#t1-select'),
  c('select', 'trigger-hover', 'hover', '#t1-select'),
  c('select', 'trigger-focus', 'focus-visible', '#t1-select'),
  c('select', 'trigger-invalid', 'invalid', '#t1-select-invalid'),
  c('select', 'trigger-disabled', 'disabled', '#t1-select-disabled'),
  // Tier 1 skins the trigger only; the Reka listbox's own states are Tier 2 (architecture 4.8).
  c('select', 'trigger-open', 'open', '#t1-select', { open: listbox }),

  c('checkbox', 'unchecked', 'rest', '#t1-checkbox'),
  c('checkbox', 'checked', 'checked', '#t1-checkbox-on'),
  c('checkbox', 'hover', 'hover', '#t1-checkbox'),
  c('checkbox', 'focus', 'focus-visible', '#t1-checkbox'),
  c('checkbox', 'disabled', 'disabled', '#t1-checkbox-disabled'),
  c('checkbox', 'label', 'rest', '[data-t1=checkbox] [data-slot=label] >> nth=0'),

  c('radio', 'unchecked', 'rest', '#t1-radio [data-slot=base] >> nth=1'),
  c('radio', 'checked', 'checked', '#t1-radio [data-slot=base] >> nth=0'),
  c('radio', 'focus', 'focus-visible', '#t1-radio [data-slot=base] >> nth=0'),
  c('radio', 'disabled', 'disabled', '#t1-radio-disabled [data-slot=base]'),
  c('radio', 'indicator', 'checked', '#t1-radio [data-slot=indicator] >> nth=0'),

  c('switch', 'off', 'rest', '#t1-switch'),
  c('switch', 'on', 'checked', '#t1-switch-on'),
  c('switch', 'thumb-on', 'checked', '[data-t1=switch] [data-slot=thumb] >> nth=1'),
  c('switch', 'focus', 'focus-visible', '#t1-switch'),
  c('switch', 'disabled', 'disabled', '#t1-switch-disabled'),

  c('card', 'root', 'rest', '#t1-card'),
  c('card', 'header', 'rest', '#t1-card [data-slot=header]'),
  c('card', 'body', 'rest', '#t1-card [data-slot=body]'),
  c('card', 'footer', 'rest', '#t1-card [data-slot=footer]'),

  c('badge', 'primary', 'rest', '#t1-badge'),
  c('badge', 'neutral-outline', 'rest', '#t1-badge-neutral'),
  c('badge', 'soft', 'rest', '#t1-badge-soft'),

  // Avatar passes its attributes (and so the id) to the fallback, not the root.
  c('avatar', 'root', 'rest', '[data-t1=avatar] [data-slot=root] >> nth=0'),
  c('avatar', 'fallback', 'rest', '#t1-avatar'),
  c('avatar', 'lg', 'rest', '[data-t1=avatar] [data-slot=root] >> nth=1'),

  c('separator', 'border', 'rest', '#t1-separator [data-slot=border] >> nth=0'),
  c('separator', 'label', 'rest', '#t1-separator-label [data-slot=label]'),

  c('alert', 'root', 'rest', '#t1-alert'),
  c('alert', 'title', 'rest', '#t1-alert [data-slot=title]'),
  c('alert', 'description', 'rest', '#t1-alert [data-slot=description]'),
  c('alert', 'error', 'rest', '#t1-alert-error'),

  c('progress', 'base', 'rest', '#t1-progress [data-slot=base]'),
  c('progress', 'indicator', 'rest', '#t1-progress [data-slot=indicator]'),

  c('tooltip', 'content', 'open', '[data-slot=content]:has-text("Tooltip text")', { open: tooltip }),

  c('menu', 'content', 'open', '[role=menu]', { open: menu }),
  c('menu', 'item', 'open', '[role=menu] [role=menuitem] >> nth=1', { open: menu }),
  c('menu', 'item-hover', 'hover', '[role=menu] [role=menuitem] >> nth=0', { open: menu }),
  c('menu', 'item-disabled', 'open', '[role=menu] [role=menuitem][data-disabled]', { open: menu }),
  c('menu', 'group', 'open', '[role=menu] [data-slot=group] >> nth=1', { open: menu }),

  c('dialog', 'content', 'open', '[role=dialog]', { open: dialog }),
  c('dialog', 'overlay', 'open', '[data-slot=overlay]', { open: dialog }),
  c('dialog', 'title', 'open', '[role=dialog] [data-slot=title]', { open: dialog }),
  c('dialog', 'body', 'open', '[role=dialog] [data-slot=body]', { open: dialog }),
  c('dialog', 'footer', 'open', '[role=dialog] [data-slot=footer]', { open: dialog }),

  c('tabs', 'list', 'rest', '#t1-tabs [data-slot=list]'),
  c('tabs', 'trigger-active', 'active', '#t1-tabs [data-slot=trigger] >> nth=0'),
  c('tabs', 'trigger', 'rest', '#t1-tabs [data-slot=trigger] >> nth=1'),
  c('tabs', 'trigger-hover', 'hover', '#t1-tabs [data-slot=trigger] >> nth=1'),
  c('tabs', 'trigger-focus', 'focus-visible', '#t1-tabs [data-slot=trigger] >> nth=0'),
  c('tabs', 'indicator', 'rest', '#t1-tabs [data-slot=indicator]'),
]
