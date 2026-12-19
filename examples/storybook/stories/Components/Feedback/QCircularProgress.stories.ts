import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Feedback/QCircularProgress', tags: ['autodocs'], parameters: docs('A circular determinate or indeterminate progress indicator.', 'vue-components/circular-progress') } satisfies Meta

const c = componentStories({
  tag: 'q-circular-progress',
  args: { value: 45, min: 0, max: 100, size: '4rem', thickness: 0.2, indeterminate: false, rounded: false, showValue: true, color: 'primary', trackColor: 'grey-3', centerColor: '', angle: 0 },
  body: (A) => '{{ ' + A + '.value }}',
  base: { value: 45, size: '4rem', color: 'primary', showValue: true },
  states: [['determinate', {}], ['indeterminate', { indeterminate: true }], ['rounded', { rounded: true }], ['thick', { thickness: 0.4 }], ['negative', { color: 'negative' }]],
  cell: '8rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
