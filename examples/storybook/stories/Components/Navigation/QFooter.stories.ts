import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Navigation/QFooter' } satisfies Meta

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
