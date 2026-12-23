import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Overlays/QMenu', tags: ['autodocs'], parameters: docs('A popup menu anchored to its trigger.', 'vue-components/menu') } satisfies Meta

const c = componentStories({
  tag: 'q-menu',
  args: { anchor: 'bottom left', self: 'top left', fit: false, cover: false, persistent: false, autoClose: false, touchPosition: false, noParentEvent: false },
  options: { anchor: ['top left', 'top middle', 'top right', 'center left', 'center middle', 'center right', 'bottom left', 'bottom middle', 'bottom right'], self: ['top left', 'top middle', 'top right', 'center left', 'center middle', 'center right', 'bottom left', 'bottom middle', 'bottom right'] },
  body: '<q-list style="min-width: 10rem"><q-item v-close-popup clickable><q-item-section>Duplicate</q-item-section></q-item><q-item v-close-popup clickable><q-item-section>Move</q-item-section></q-item><q-separator /><q-item v-close-popup clickable><q-item-section>Archive</q-item-section></q-item></q-list>',
  wrap: (inner) => `<q-btn color="primary" no-caps label="Open menu">${inner}</q-btn>`,
  states: [['default', {}], ['fit', { fit: true }], ['cover', { cover: true }], ['persistent', { persistent: true }], ['auto close', { autoClose: true }]],
  cell: '10rem',
})

export const Playground = c.Playground
export const States = c.States
