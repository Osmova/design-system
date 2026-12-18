import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QDrawer', tags: ['autodocs'], parameters: docs('A side panel of the layout, for navigation.', 'layout/drawer') } satisfies Meta

const c = componentStories({
  tag: 'q-drawer',
  models: { modelValue: true },
  args: { side: 'left', bordered: false, overlay: false, mini: false, width: 160, miniWidth: 56, behavior: 'desktop', showIfAbove: true },
  options: { side: ['left', 'right'], behavior: ['default', 'desktop', 'mobile'] },
  body: '<q-list><q-item clickable><q-item-section avatar><q-icon :name="icons.heart" /></q-item-section><q-item-section>Inbox</q-item-section></q-item><q-item clickable active><q-item-section avatar><q-icon :name="icons.star" /></q-item-section><q-item-section>Starred</q-item-section></q-item></q-list>',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 12rem">${inner}<q-page-container><q-page class="q-pa-md">Page</q-page></q-page-container></q-layout>`,
  base: { modelValue: true, behavior: 'desktop', width: 160 },
  states: [['plain', {}], ['bordered', { bordered: true }], ['mini', { mini: true, bordered: true }], ['right', { side: 'right', bordered: true }]],
  cell: '24rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
