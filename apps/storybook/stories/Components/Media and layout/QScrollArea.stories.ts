import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Media and layout/QScrollArea' } satisfies Meta

const c = componentStories({
  tag: 'q-scroll-area',
  args: { visible: false, delay: 1000, style: 'height: 10rem; max-width: 22rem' },
  body: '<div v-for="n in 30" :key="n" class="q-py-xs">Row {{ n }}: scrollable content</div>',
  base: { style: 'height: 8rem; max-width: 20rem' },
  states: [['default', {}], ['visible bar', { visible: true }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
