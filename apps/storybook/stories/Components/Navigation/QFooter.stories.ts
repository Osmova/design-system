import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QFooter', tags: ['autodocs'], parameters: docs('The bottom bar of the layout.', 'layout/header-and-footer') } satisfies Meta

const c = componentStories({
  tag: 'q-footer',
  args: { elevated: false, bordered: false, reveal: false },
  body: '<q-toolbar><q-toolbar-title>Footer</q-toolbar-title></q-toolbar>',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 8rem"><q-page-container><q-page class="q-pa-md">Page</q-page></q-page-container>${inner}</q-layout>`,
  states: [['plain', {}], ['elevated', { elevated: true }], ['bordered', { bordered: true }]],
  cell: '22rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
