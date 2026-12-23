import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, SIZES, docs } from '../../component'

export default { title: 'Components/Forms/QRadio', tags: ['autodocs'], parameters: docs('A radio button for one choice among several.', 'vue-components/radio') } satisfies Meta

const c = componentStories({
  tag: 'q-radio',
  models: { modelValue: 'a' },
  args: { val: 'a', label: 'Account', leftLabel: false, dense: false, disable: false },
  options: { color: COLORS, size: SIZES },
  base: { val: 'a', label: 'Radio', color: 'primary' },
  states: [
    ['selected', { modelValue: 'a' }], ['unselected', { modelValue: 'b' }], ['disabled selected', { modelValue: 'a', disable: true }],
    ['disabled', { modelValue: 'b', disable: true }], ['dense', { modelValue: 'a', dense: true }], ['left label', { modelValue: 'a', leftLabel: true }],
  ],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
