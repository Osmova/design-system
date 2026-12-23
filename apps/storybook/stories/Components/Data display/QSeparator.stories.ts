import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QSeparator', tags: ['autodocs'], parameters: docs('A horizontal or vertical divider line.', 'vue-components/separator') } satisfies Meta

const c = componentStories({
  tag: 'q-separator',
  args: { vertical: true, spaced: false, inset: false, size: '1px', color: '' },
  wrap: (inner) => `<div class="row items-center no-wrap" style="min-height: 3rem; gap: 0.5rem"><span>Left</span>${inner}<span>Right</span></div>`,
  states: [['vertical', { vertical: true }], ['inset', { vertical: true, inset: true }], ['spaced', { vertical: true, spaced: true }], ['thick', { vertical: true, size: '4px' }]],
  cell: '14rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
