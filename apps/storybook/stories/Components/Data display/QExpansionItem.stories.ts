import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, docs } from '../../component'

export default { title: 'Components/Data display/QExpansionItem', tags: ['autodocs'], parameters: docs('A list item that expands to show more content.', 'vue-components/expansion-item') } satisfies Meta

const c = componentStories({
  tag: 'q-expansion-item',
  args: { label: 'Expansion item', caption: 'Caption', defaultOpened: false, dense: false, expandSeparator: false, disable: false, switchToggleSide: false, icon: 'none' },
  icons: ['icon'],
  body: '<q-card><q-card-section>Expanded content sits inside the item.</q-card-section></q-card>',
  wrap: (inner) => `<q-list bordered>${inner}</q-list>`,
  base: { label: 'Expansion item', caption: 'Caption' },
  states: [['closed', {}], ['open', { defaultOpened: true }], ['dense', { dense: true, defaultOpened: true }], ['separators', { expandSeparator: true, defaultOpened: true }], ['disabled', { disable: true }], ['with icon', { icon: ICONS.bell }]],
  cell: '18rem',
})

export const Playground = c.Playground
export const States = c.States
