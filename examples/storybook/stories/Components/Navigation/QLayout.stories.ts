import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QLayout', tags: ['autodocs'], parameters: docs('The app shell: header, drawers, page container and footer.', 'layout/layout') } satisfies Meta

const c = componentStories({
  tag: 'q-layout',
  args: { view: 'hHh lpR fFf', container: true, style: 'height: 16rem' },
  body: '<q-header elevated class="bg-primary text-white"><q-toolbar><q-toolbar-title>Header</q-toolbar-title></q-toolbar></q-header><q-drawer :model-value="true" side="left" bordered :width="140" behavior="desktop"><q-list><q-item clickable><q-item-section>Drawer item</q-item-section></q-item></q-list></q-drawer><q-page-container><q-page class="q-pa-md">Page content</q-page></q-page-container><q-footer bordered class="bg-grey-2 text-dark"><q-toolbar><q-toolbar-title>Footer</q-toolbar-title></q-toolbar></q-footer>',
  base: { container: true, style: 'height: 16rem', view: 'hHh lpR fFf' },
  states: [['default', {}]],
  cell: '34rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
