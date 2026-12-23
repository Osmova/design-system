import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QPageContainer', tags: ['autodocs'], parameters: docs('The layout region that holds the page between header, footer and drawers.', 'layout/page') } satisfies Meta

const c = componentStories({
  tag: 'q-page-container',
  body: '<q-page padding>Page content sits inside the page container.</q-page>',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 12rem"><q-header bordered><q-toolbar><q-toolbar-title>Header</q-toolbar-title></q-toolbar></q-header>${inner}</q-layout>`,
  states: [['default', {}]],
  cell: '24rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
