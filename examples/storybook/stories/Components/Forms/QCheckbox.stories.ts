import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, SIZES } from '../../component'

export default { title: 'Components/Forms/QCheckbox' } satisfies Meta

const c = componentStories({
  tag: 'q-checkbox',
  models: { modelValue: true },
  args: { label: 'Accept terms', leftLabel: false, dense: false, disable: false, keepColor: false, toggleIndeterminate: false },
  options: { color: COLORS, size: SIZES },
  base: { label: 'Checkbox', color: 'primary' },
  states: [
    ['checked', { modelValue: true }], ['unchecked', { modelValue: false }], ['indeterminate', { modelValue: null }],
    ['disabled checked', { modelValue: true, disable: true }], ['disabled', { modelValue: false, disable: true }],
    ['dense', { modelValue: true, dense: true }], ['left label', { modelValue: true, leftLabel: true }],
    ['negative', { modelValue: true, color: 'negative' }],
  ],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
