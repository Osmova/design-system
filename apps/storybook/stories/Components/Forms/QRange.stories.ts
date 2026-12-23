import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QRange', tags: ['autodocs'], parameters: docs('A slider with two handles for a range.', 'vue-components/range') } satisfies Meta

const c = componentStories({
  tag: 'q-range',
  models: { modelValue: { min: 20, max: 70 } },
  args: { min: 0, max: 100, step: 5, label: false, labelAlways: false, markers: false, snap: false, dragRange: false, disable: false, readonly: false, color: 'primary' },
  base: { modelValue: { min: 20, max: 70 }, min: 0, max: 100, color: 'primary' },
  states: [
    ['default', {}], ['label always', { label: true, labelAlways: true }], ['markers + snap', { markers: true, snap: true, step: 10 }],
    ['disabled', { disable: true }], ['readonly', { readonly: true }],
  ],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
