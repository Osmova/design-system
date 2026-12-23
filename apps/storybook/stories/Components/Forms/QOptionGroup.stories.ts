import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, docs } from '../../component'

export default { title: 'Components/Forms/QOptionGroup', tags: ['autodocs'], parameters: docs('A group of radios, checkboxes or toggles from one options list.', 'vue-components/option-group') } satisfies Meta

const c = componentStories({
  tag: 'q-option-group',
  models: { modelValue: 'a' },
  args: { options: [{ label: 'Account', value: 'a' }, { label: 'Password', value: 'b' }, { label: 'Billing', value: 'c' }], inline: false, dense: false, disable: false, leftLabel: false },
  options: { color: COLORS },
  base: { options: [{ label: 'Account', value: 'a' }, { label: 'Password', value: 'b' }], color: 'primary' },
  states: [
    ['radio', { modelValue: 'a', type: 'radio' }], ['toggle', { modelValue: ['a'], type: 'toggle' }],
    ['checkbox', { modelValue: ['a'], type: 'checkbox' }], ['inline', { modelValue: 'a', inline: true }],
    ['dense', { modelValue: 'a', dense: true }], ['disabled', { modelValue: 'a', disable: true }],
    ['option card', { modelValue: 'a', class: 'ods-option-group--card' }],
  ],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
