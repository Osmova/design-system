// Default skin expectations (lane NX-default). A component is pending until every one of its cases
// has an entry here; pending cases are reported, never counted as evidence. Values are token
// expressions; `prop~` means the shadow list contains that colour (rings and halos).
import type { Expectations } from './types'

const FOCUS = { 'outline-style': 'solid', 'outline-width': 'var(--ods-focus-ring-spread)', 'outline-color': 'var(--ods-focus-ring-paint)' }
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
}
