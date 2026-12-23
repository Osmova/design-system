import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QPage', tags: ['autodocs'], parameters: docs('A routed page inside a layout; it fills the height the layout leaves free.', 'layout/page') } satisfies Meta

const c = componentStories({
  tag: 'q-page',
  args: { padding: true },
  body: '<div class="text-h6">Page</div><p class="q-mb-none">The page background is the layout surface.</p>',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 12rem"><q-page-container>${inner}</q-page-container></q-layout>`,
  states: [['padding', { padding: true }], ['flush', { padding: false }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
