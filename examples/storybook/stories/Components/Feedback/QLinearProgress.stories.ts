import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS } from '../../component'

export default { title: 'Components/Feedback/QLinearProgress' } satisfies Meta

const c = componentStories({
  tag: 'q-linear-progress',
  args: { value: 0.45, buffer: 0.7, indeterminate: false, query: false, stripe: false, rounded: false, reverse: false, instantFeedback: false, color: 'primary', trackColor: '', size: '0.5rem' },
  options: { color: COLORS },
  base: { value: 0.45, color: 'primary', size: '0.5rem' },
  states: [['determinate', {}], ['buffer', { buffer: 0.7 }], ['indeterminate', { indeterminate: true }], ['query', { indeterminate: true, query: true }], ['stripe', { stripe: true }], ['rounded', { rounded: true }], ['negative', { color: 'negative' }], ['thick', { size: '1rem' }]],
  cell: '16rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
