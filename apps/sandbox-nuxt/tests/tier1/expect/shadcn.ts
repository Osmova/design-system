// shadcn skin expectations (lane NX-shadcn). A component is pending until every one of its cases
// has an entry here; pending cases are reported, never counted as evidence. Values are token
// expressions resolved in the measured document (light and dark alike); `prop~` means the shadow
// list contains that colour (rings and halos).
import type { Expectations } from './types'

const FOCUS = { 'outline-style': 'solid', 'outline-width': 'var(--ods-focus-ring-spread)', 'outline-color': 'var(--ods-focus-ring-paint)' }
const FRAME = {
  'padding-left': 'var(--ods-field-padding-inline)',
  'border-top-left-radius': 'var(--ods-radius-field)',
  'background-color': 'var(--ods-field-bg)',
  'color': 'var(--ods-fg-default)',
  'box-shadow~': 'var(--ods-field-border)',
}
const FIELD = { ...FRAME, height: 'var(--ods-field-size-md)' }
const FIELD_FOCUS = { ...FOCUS, 'box-shadow~': 'var(--ods-stroke-focus)' }
const FIELD_DISABLED = { 'background-color': 'var(--ods-field-bg-disabled)', 'opacity': 'var(--ods-disabled-opacity)' }
// shadcn has no read-only edge: the field keeps its rest frame.
const FIELD_READONLY = { 'border-top-width': '0px', 'box-shadow~': 'var(--ods-field-border)' }
// Invalid: the shadcn error halo, the error colour at 20% (the theme level has no halo).
const FIELD_INVALID = { 'box-shadow~': 'color-mix(in srgb, var(--ods-stroke-error) 20%, transparent)' }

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
  // Neutral is the outline button: page fill, input edge.
  'button/neutral': {
    'background-color': 'var(--ods-control-fill-default)',
    'color': 'var(--ods-fg-default)',
    'border-top-width': 'var(--ods-border-width-control)',
    'border-top-color': 'var(--ods-control-stroke-strong)',
  },
  // A coloured outline keeps the neutral frame and its light shadow; the text takes the role ink.
  'button/outline': {
    'background-color': 'var(--ods-control-fill-default)',
    'color': 'var(--ods-fg-primary)',
    'box-shadow~': 'var(--ods-control-stroke-strong)',
  },
  'button/soft': { 'background-color': 'var(--ods-surface-brand-soft)', 'color': 'var(--ods-fg-primary)' },
  'button/ghost': { 'background-color': 'transparent', 'color': 'var(--ods-fg-primary)' },
  'button/ghost-hover': { 'background-color': 'var(--ods-control-fill-hover)' },
  'button/label': { 'font-weight': 'var(--ods-font-weight-medium)' },

  'spinner/icon': { 'height': 'var(--ods-button-icon-size)', 'color': 'var(--ods-text-on-primary)' },

  'field/label': { 'font-size': 'var(--ods-field-label-size)', 'font-weight': 'var(--ods-field-label-weight)', 'color': 'var(--ods-fg-default)' },
  'field/description': { 'color': 'var(--ods-field-description-color)' },
  'field/help': { 'font-size': 'var(--ods-field-hint-size)', 'color': 'var(--ods-field-description-color)', 'margin-top': 'var(--ods-field-help-gap)' },
  'field/error': { 'font-size': 'var(--ods-field-error-size)', 'color': 'var(--ods-fg-negative)', 'margin-top': 'var(--ods-field-help-gap)' },
  'field/error-label': { 'font-size': 'var(--ods-field-label-size)', 'color': 'var(--ods-fg-default)' },

  'input/rest': FIELD,
  'input/hover': { 'background-color': 'var(--ods-field-bg)' },
  'input/focus': FIELD_FOCUS,
  'input/invalid': FIELD_INVALID,
  'input/disabled': FIELD_DISABLED,
  'input/readonly': FIELD_READONLY,
  'input/textarea': FRAME,
  'input/textarea-focus': FIELD_FOCUS,
  'input/textarea-disabled': FIELD_DISABLED,
  'input/textarea-readonly': FIELD_READONLY,

  'select/trigger': FIELD,
  'select/trigger-hover': { 'background-color': 'var(--ods-field-bg-hover)' },
  'select/trigger-focus': FIELD_FOCUS,
  'select/trigger-invalid': FIELD_INVALID,
  'select/trigger-disabled': FIELD_DISABLED,
  'select/trigger-open': { 'box-shadow~': 'var(--ods-field-border)' },

  'checkbox/unchecked': { 'border-top-left-radius': 'var(--ods-radius-check)', 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/checked': { 'border-top-left-radius': 'var(--ods-radius-check)', 'box-shadow~': 'var(--ods-color-primary)' },
  'checkbox/hover': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/focus': FOCUS,
  'checkbox/disabled': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'checkbox/label': { 'font-weight': 'var(--ods-font-weight-medium)', 'color': 'var(--ods-fg-default)' },

  'radio/unchecked': { 'box-shadow~': 'var(--ods-control-stroke-strong)' },
  'radio/checked': { 'box-shadow~': 'var(--ods-color-primary)' },
  'radio/focus': FOCUS,
  'radio/disabled': { 'box-shadow~': 'var(--ods-color-primary)' },
  // The checked radio keeps the page fill inside its edge.
  'radio/indicator': { 'background-color': 'transparent' },

  'switch/off': { 'background-color': 'var(--ods-shadcn-input)' },
  'switch/on': { 'background-color': 'var(--ods-color-primary)' },
  'switch/thumb-on': { 'background-color': 'var(--ods-text-on-primary)' },
  'switch/focus': FOCUS,
  'switch/disabled': { 'background-color': 'var(--ods-shadcn-input)' },

  'card/root': {
    'border-top-left-radius': 'var(--ods-card-radius)',
    'background-color': 'var(--ods-card-bg)',
    'box-shadow~': 'var(--ods-card-border)',
  },
  // Parts are separated by spacing: the dividers are transparent.
  'card/header': { 'border-bottom-color': 'transparent' },
  'card/body': { 'border-bottom-color': 'transparent' },
  'card/footer': { 'border-top-width': '0px' },

  'badge/primary': { 'border-top-left-radius': 'var(--ods-badge-radius)', 'background-color': 'var(--ods-color-primary)', 'color': 'var(--ods-text-on-primary)' },
  'badge/neutral-outline': { 'background-color': 'transparent', 'color': 'var(--ods-fg-default)', 'box-shadow~': 'var(--ods-border)' },
  'badge/soft': { 'background-color': 'var(--ods-surface-brand-soft)', 'color': 'var(--ods-fg-primary)' },

  'avatar/root': { 'background-color': 'var(--ods-surface-muted)' },
  'avatar/fallback': { 'color': 'var(--ods-fg-default)' },
  'avatar/lg': { 'background-color': 'var(--ods-surface-muted)' },

  'separator/border': { 'border-top-color': 'var(--ods-separator-color)' },
  'separator/label': { 'color': 'var(--ods-fg-muted)' },

  'alert/root': { 'border-top-left-radius': 'var(--ods-radius-lg)', 'background-color': 'var(--ods-color-primary)', 'color': 'var(--ods-text-on-primary)' },
  'alert/title': { 'color': 'var(--ods-text-on-primary)' },
  'alert/description': { 'color': 'var(--ods-text-on-primary)' },
  // The subtle alert is the shadcn alert: card surface and edge, text in the role ink.
  'alert/error': { 'background-color': 'var(--ods-card-bg)', 'color': 'var(--ods-fg-negative)', 'box-shadow~': 'var(--ods-card-border)' },

  'progress/base': { 'background-color': 'color-mix(in srgb, var(--ods-color-primary) 20%, transparent)' },
  'progress/indicator': { 'background-color': 'var(--ods-color-primary)' },

  'tooltip/content': { 'background-color': 'var(--ods-tooltip-bg)', 'color': 'var(--ods-tooltip-fg)', 'border-top-left-radius': 'var(--ods-radius-control)' },

  'menu/content': { 'background-color': 'var(--ods-menu-bg)', 'border-top-left-radius': 'var(--ods-menu-radius)', 'box-shadow~': 'var(--ods-menu-border)' },
  'menu/item': { 'color': 'var(--ods-fg-default)', 'padding-left': 'var(--ods-menu-item-padding-inline)', 'padding-top': 'var(--ods-menu-item-padding-block)' },
  'menu/item-hover': { 'color': 'var(--ods-fg-default)', 'padding-left': 'var(--ods-menu-item-padding-inline)' },
  'menu/item-disabled': { 'opacity': 'var(--ods-disabled-opacity)' },
  'menu/group': { 'padding-top': 'var(--ods-space-xs)' },

  'dialog/content': {
    'background-color': 'var(--ods-bg-canvas)',
    'border-top-left-radius': 'var(--ods-radius-lg)',
    'box-shadow~': 'var(--ods-border)',
  },
  'dialog/overlay': { 'background-color': 'var(--ods-bg-overlay)' },
  'dialog/title': { 'color': 'var(--ods-fg-strong)' },
  'dialog/body': { 'border-bottom-color': 'transparent' },
  'dialog/footer': { 'border-top-width': '0px' },

  'tabs/list': { 'background-color': 'var(--ods-segmented-track-bg)', 'padding-left': '0.1875rem', 'border-top-left-radius': 'calc(var(--ods-tab-radius) + 0.1875rem)' },
  'tabs/trigger-active': { 'color': 'var(--ods-tab-active-text)', 'border-top-left-radius': 'var(--ods-tab-radius)' },
  'tabs/trigger': { 'color': 'var(--ods-fg-default)', 'height': 'calc(var(--ods-tab-min-height) - 0.375rem)', 'padding-left': 'var(--ods-space-sm)', 'padding-top': 'var(--ods-space-xs)' },
  'tabs/trigger-hover': { 'color': 'var(--ods-fg-default)' },
  'tabs/trigger-focus': FOCUS,
  'tabs/indicator': { 'background-color': 'var(--ods-segmented-thumb-bg)', 'border-top-left-radius': 'var(--ods-tab-radius)' },
}
