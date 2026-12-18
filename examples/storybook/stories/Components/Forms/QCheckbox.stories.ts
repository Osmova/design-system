import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, SIZES, docs } from '../../component'

export default { title: 'Components/Forms/QCheckbox', tags: ['autodocs'], parameters: docs('A checkbox for an independent yes/no or indeterminate choice.', 'vue-components/checkbox') } satisfies Meta

const c = componentStories({
  tag: 'q-checkbox',
  models: { modelValue: true },
  args: { label: 'Accept terms', leftLabel: false, dense: false, disable: false, toggleIndeterminate: false },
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
