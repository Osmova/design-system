import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QKnob', tags: ['autodocs'], parameters: docs('A circular slider for a value in a range.', 'vue-components/knob') } satisfies Meta

const c = componentStories({
  tag: 'q-knob',
  models: { modelValue: 40 },
  args: { min: 0, max: 100, step: 1, size: '4rem', thickness: 0.2, showValue: true, disable: false, readonly: false, color: 'primary', trackColor: 'grey-3' },
  body: (A) => '{{ ' + A + '.modelValue }}',
  base: { modelValue: 40, size: '4rem', color: 'primary', showValue: true },
  states: [['default', {}], ['thick', { thickness: 0.4 }], ['disabled', { disable: true }], ['readonly', { readonly: true }], ['negative', { color: 'negative' }]],
  cell: '8rem',
})

export const Playground = c.Playground
export const States = c.States
