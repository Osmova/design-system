import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Overlays/QPopupProxy' } satisfies Meta

const c = componentStories({
  tag: 'q-popup-proxy',
  args: { cover: true, breakpoint: 600 },
  body: '<q-date model-value="2029/08/17" minimal />',
  wrap: (inner) => `<q-btn color="primary" no-caps label="Pick a date">${inner}</q-btn>`,
  states: [['cover', {}], ['anchored', { cover: false }]],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
