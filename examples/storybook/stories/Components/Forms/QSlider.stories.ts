import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QSlider', tags: ['autodocs'], parameters: docs('A slider for one value in a range.', 'vue-components/slider') } satisfies Meta

const c = componentStories({
  tag: 'q-slider',
  models: { modelValue: 40 },
  args: { min: 0, max: 100, step: 5, label: false, labelAlways: false, markers: false, snap: false, vertical: false, reverse: false, disable: false, readonly: false, color: 'primary' },
  base: { modelValue: 40, min: 0, max: 100, color: 'primary' },
  states: [
    ['default', {}], ['label always', { label: true, labelAlways: true }], ['markers + snap', { markers: true, snap: true, step: 10 }],
    ['disabled', { disable: true }], ['readonly', { readonly: true }], ['negative', { color: 'negative' }],
  ],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
