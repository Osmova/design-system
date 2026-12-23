import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QToolbarTitle', tags: ['autodocs'], parameters: docs('The title that fills the free width of a toolbar.', 'vue-components/toolbar') } satisfies Meta

const c = componentStories({
  tag: 'q-toolbar-title',
  args: { shrink: false },
  body: 'Toolbar title',
  wrap: (inner) => `<q-toolbar class="ods-sb-bar"><q-btn flat round dense :icon="icons.heart" />${inner}<q-btn flat round dense :icon="icons.search" /></q-toolbar>`,
  states: [['default', {}], ['shrink', { shrink: true }]],
  cell: '22rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
