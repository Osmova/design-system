import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Navigation/QPageSticky' } satisfies Meta

const c = componentStories({
  tag: 'q-page-sticky',
  args: { position: 'bottom-right', offset: [18, 18] },
  options: { position: ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'top', 'right', 'bottom', 'left'] },
  body: '<q-btn fab color="primary" :icon="icons.plus" />',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 12rem"><q-page-container><q-page class="q-pa-md">Page${inner}</q-page></q-page-container></q-layout>`,
  base: { offset: [18, 18] },
  states: [['bottom-right', { position: 'bottom-right' }], ['top-left', { position: 'top-left' }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
