import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QHeader', tags: ['autodocs'], parameters: docs('The top bar of the layout.', 'layout/header-and-footer') } satisfies Meta

const c = componentStories({
  tag: 'q-header',
  args: { elevated: false, bordered: false, reveal: false },
  body: '<q-toolbar><q-btn flat round dense :icon="icons.heart" /><q-toolbar-title>Header</q-toolbar-title></q-toolbar>',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 8rem">${inner}<q-page-container><q-page class="q-pa-md">Page</q-page></q-page-container></q-layout>`,
  base: {},
  states: [['plain', {}], ['elevated', { elevated: true }], ['bordered', { bordered: true }], ['primary', { elevated: true, class: 'bg-primary text-white' }]],
  cell: '22rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
