import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Feedback/QInnerLoading' } satisfies Meta

const c = componentStories({
  tag: 'q-inner-loading',
  args: { showing: true, label: 'Loading', color: 'primary', size: '2rem', dark: false },
  body: '',
  wrap: (inner) => `<div class="relative-position q-pa-xl" style="min-height: 9rem; border: 1px dashed currentColor">Content under the overlay${inner}</div>`,
  states: [['showing', { showing: true, label: 'Loading', color: 'primary' }], ['no label', { showing: true, color: 'primary' }], ['hidden', { showing: false }]],
  cell: '16rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
