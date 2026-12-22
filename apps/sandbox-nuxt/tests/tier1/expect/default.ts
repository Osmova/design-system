// Default skin expectations. Every case needs an entry with at least one assertion. Values
// are token expressions; `prop~` means the shadow list contains that colour (rings and halos).
import type { Expectations } from './types'

const FOCUS = { 'outline-style': 'solid', 'outline-width': 'var(--ods-focus-ring-width)', 'outline-color': 'var(--ods-stroke-focus)', 'outline-offset': 'max(var(--ods-focus-ring-offset), 1px)' }
const FIELD = {
  'height': 'var(--ods-field-size-md)',
  'padding-left': 'var(--ods-field-padding-inline)',
  'border-top-left-radius': 'var(--ods-radius-field)',
  'background-color': 'var(--ods-field-bg)',
  'color': 'var(--ods-fg-default)',
  'box-shadow~': 'var(--ods-field-border)',
}
const TEXTAREA = { ...FIELD, height: undefined } as Record<string, string | undefined>
delete TEXTAREA.height

export const expectations: Expectations = {
  'button/primary': {
    'height': 'var(--ods-button-size-md)',
    'padding-left': 'var(--ods-button-padding-inline)',
    'border-top-left-radius': 'var(--ods-button-radius)',
    'column-gap': 'var(--ods-button-icon-gap)',
    'background-color': 'var(--ods-color-primary)',
    'color': 'var(--ods-text-on-primary)',
  },
  'button/primary-hover': { 'background-color': 'var(--ods-color-primary-hover)' },
  'button/primary-focus': FOCUS,
  'button/primary-disabled': { 'opacity': 'var(--ods-disabled-opacity)', 'background-color': 'var(--ods-color-primary)' },
  'button/sm': { 'height': 'var(--ods-button-size-sm)', 'padding-left': 'var(--ods-button-dense-padding-inline)', 'column-gap': 'var(--ods-button-dense-icon-gap)' },
  'button/lg': { 'height': 'var(--ods-button-size-lg)', 'padding-left': 'var(--ods-button-padding-inline)' },
  'button/neutral': {
    'background-color': 'var(--ods-control-fill-default)',
    'color': 'var(--ods-fg-default)',
    'border-top-width': 'var(--ods-border-width-control)',
    'border-top-color': 'var(--ods-control-stroke-default)',
  },
  'button/outline': { 'background-color': 'var(--ods-control-fill-default)', 'color': 'var(--ods-fg-primary)', 'box-shadow~': 'color-mix(in srgb, var(--ods-fg-primary) 50%, transparent)' },
  'button/soft': { 'background-color': 'var(--ods-surface-brand-soft)', 'color': 'var(--ods-fg-primary)' },
  'button/ghost': { 'background-color': 'transparent', 'color': 'var(--ods-fg-primary)' },
  'button/ghost-hover': { 'background-color': 'var(--ods-state-hover)' },
  'button/label': { 'font-weight': 'var(--ods-font-weight-medium)' },

  'field/label': { 'font-size': 'var(--ods-field-label-size)', 'font-weight': 'var(--ods-field-label-weight)', 'color': 'var(--ods-fg-default)' },
  'field/description': { 'color': 'var(--ods-field-description-color)' },
  'field/help': { 'font-size': 'var(--ods-field-hint-size)', 'color': 'var(--ods-field-description-color)', 'margin-top': 'var(--ods-field-help-gap)' },
  'field/error': { 'font-size': 'var(--ods-field-error-size)', 'color': 'var(--ods-fg-negative)', 'margin-top': 'var(--ods-field-help-gap)' },
  'field/error-label': { 'font-size': 'var(--ods-field-label-size)', 'color': 'var(--ods-fg-default)' },

  'input/rest': FIELD,
  'input/hover': { 'background-color': 'var(--ods-field-bg)' },
  'input/focus': { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' },
  'input/invalid': { 'box-shadow~': 'var(--ods-stroke-error)' },
  'input/disabled': { 'background-color': 'var(--ods-field-bg-disabled)' },
  'input/readonly': { 'border-top-style': 'dashed', 'border-top-width': 'var(--ods-border-width-control)', 'border-top-color': 'var(--ods-stroke-default)' },
  'input/textarea': TEXTAREA as Record<string, string>,
  'input/textarea-focus': { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' },
  'input/textarea-disabled': { 'background-color': 'var(--ods-field-bg-disabled)' },
  'input/textarea-readonly': { 'border-top-style': 'dashed', 'border-top-color': 'var(--ods-stroke-default)' },

  'select/trigger': FIELD,
  'select/trigger-hover': { 'background-color': 'var(--ods-field-bg-hover)' },
  'select/trigger-focus': { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' },
  'select/trigger-invalid': { 'box-shadow~': 'var(--ods-stroke-error)' },
  'select/trigger-disabled': { 'background-color': 'var(--ods-field-bg-disabled)' },
  'select/trigger-open': { 'box-shadow~': 'var(--ods-field-border)' },

  'checkbox/unchecked': { 'border-top-left-radius': 'var(--ods-radius-check)', 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/checked': { 'box-shadow~': 'var(--ods-color-primary)' },
  'checkbox/hover': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/focus': { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' },
  'checkbox/disabled': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/label': { 'font-weight': 'var(--ods-font-weight-regular)', 'color': 'var(--ods-fg-default)' },

  'radio/unchecked': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'radio/checked': { 'box-shadow~': 'var(--ods-color-primary)' },
  'radio/focus': { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' },
  'radio/disabled': { 'box-shadow~': 'var(--ods-color-primary)' },
  'radio/indicator': { 'background-color': 'var(--ods-color-primary)' },

  'switch/off': { 'background-color': 'var(--ods-field-border)', 'width': 'var(--ods-toggle-track-width)' },
  'switch/on': { 'background-color': 'var(--ods-color-primary)' },
  'switch/thumb-on': { 'background-color': 'var(--ods-text-on-primary)', 'height': 'calc(var(--ods-toggle-track-height) - 2 * var(--ods-toggle-thumb-inset))' },
  'switch/focus': FOCUS,
  'switch/disabled': { 'background-color': 'var(--ods-field-border)' },

  'card/root': { 'border-top-left-radius': 'var(--ods-card-radius)', 'background-color': 'var(--ods-card-bg)', 'box-shadow~': 'var(--ods-card-border)' },
  'card/header': { 'padding-top': 'var(--ods-space-md)', 'padding-left': 'var(--ods-space-md)', 'border-bottom-color': 'var(--ods-card-header-border)' },
  'card/body': { 'padding-top': 'var(--ods-space-lg)', 'padding-left': 'var(--ods-space-lg)', 'border-bottom-color': 'var(--ods-card-header-border)' },
  'card/footer': { 'padding-top': 'var(--ods-space-md)', 'padding-left': 'var(--ods-space-md)' },

  'badge/primary': {
    'background-color': 'var(--ods-color-primary)',
    'color': 'var(--ods-text-on-primary)',
    'border-top-left-radius': 'var(--ods-badge-radius)',
    'min-height': 'var(--ods-badge-min-height)',
  },
  'badge/neutral-outline': { 'background-color': 'var(--ods-surface-muted)', 'color': 'var(--ods-fg-default)', 'box-shadow~': 'var(--ods-control-stroke-default)' },
  'badge/soft': { 'background-color': 'var(--ods-surface-brand-soft)', 'color': 'var(--ods-fg-primary)' },

  'avatar/root': { 'background-color': 'var(--ods-surface-muted)' },
  'avatar/fallback': { 'color': 'var(--ods-fg-default)' },
  'avatar/lg': { 'background-color': 'var(--ods-surface-muted)' },

  'separator/border': { 'border-top-color': 'var(--ods-separator-color)' },
  'separator/label': { 'color': 'var(--ods-fg-muted)' },

  'alert/root': { 'background-color': 'var(--ods-color-primary)', 'color': 'var(--ods-text-on-primary)', 'border-top-left-radius': 'var(--ods-radius-box)' },
  'alert/title': { 'color': 'var(--ods-text-on-primary)' },
  'alert/description': { 'color': 'var(--ods-text-on-primary)' },
  'alert/error': {
    'background-color': 'var(--ods-surface-negative-soft)',
    'color': 'var(--ods-fg-negative)',
    'box-shadow~': 'color-mix(in srgb, var(--ods-fg-negative) 25%, transparent)',
  },

  'progress/base': { 'background-color': 'color-mix(in srgb, var(--ods-fg-primary) 20%, transparent)' },
  'progress/indicator': { 'background-color': 'var(--ods-fg-primary)' },

  // Nuxt UI has no Spinner: the shared glyph is Button's loading icon, sized and coloured by its host.
  'spinner/icon': { 'width': 'var(--ods-button-icon-size)', 'color': 'var(--ods-text-on-primary)' },

  'tooltip/content': { 'background-color': 'var(--ods-tooltip-bg)', 'color': 'var(--ods-tooltip-fg)', 'border-top-left-radius': 'var(--ods-radius-field)' },

  'menu/content': { 'background-color': 'var(--ods-menu-bg)', 'border-top-left-radius': 'var(--ods-menu-radius)', 'box-shadow~': 'var(--ods-material-stroke)' },
  'menu/item': {
    'color': 'var(--ods-fg-default)',
    'min-height': 'var(--ods-menu-item-min-height)',
    'padding-top': 'var(--ods-menu-item-padding-block)',
    'padding-left': 'var(--ods-menu-item-padding-inline)',
  },
  'menu/item-hover': { 'color': 'var(--ods-fg-strong)' },
  'menu/item-disabled': { 'opacity': 'var(--ods-disabled-opacity)' },
  'menu/group': { 'padding-top': 'var(--ods-space-xs)' },

  'dialog/content': { 'background-color': 'var(--ods-bg-flyout)', 'border-top-left-radius': 'var(--ods-radius-box)', 'box-shadow~': 'var(--ods-material-stroke)' },
  'dialog/overlay': { 'background-color': 'var(--ods-bg-overlay)' },
  'dialog/title': { 'color': 'var(--ods-fg-strong)' },
  'dialog/body': { 'border-bottom-color': 'var(--ods-stroke-divider)' },
  'dialog/footer': { 'column-gap': 'var(--ods-space-sm)' },

  'tabs/list': {
    'background-color': 'var(--ods-segmented-track-bg)',
    'padding-top': '0.1875rem',
    'border-top-left-radius': 'calc(var(--ods-tab-radius) + 0.1875rem)',
  },
  'tabs/trigger-active': { 'color': 'var(--ods-segmented-thumb-fg, var(--ods-fg-strong))' },
  'tabs/trigger': {
    'color': 'var(--ods-fg-default)',
    'min-height': 'calc(var(--ods-tab-min-height) - 0.375rem)',
    'border-top-left-radius': 'var(--ods-tab-radius)',
  },
  'tabs/trigger-hover': { 'color': 'var(--ods-fg-strong)', 'background-color': 'var(--ods-tab-hover-bg)' },
  'tabs/trigger-focus': FOCUS,
  'tabs/indicator': { 'background-color': 'var(--ods-segmented-thumb-bg)', 'border-top-left-radius': 'var(--ods-tab-radius)' },
}
