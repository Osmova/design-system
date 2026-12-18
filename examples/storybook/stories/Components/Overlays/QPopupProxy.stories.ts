import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Overlays/QPopupProxy', tags: ['autodocs'], parameters: docs('A popup that becomes a menu or a dialog depending on screen size.', 'vue-components/popup-proxy') } satisfies Meta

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
