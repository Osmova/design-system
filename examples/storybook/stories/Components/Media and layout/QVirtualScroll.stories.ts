import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QVirtualScroll', tags: ['autodocs'], parameters: docs('Renders only the visible rows of a long list.', 'vue-components/virtual-scroll') } satisfies Meta

const c = componentStories({
  tag: 'q-virtual-scroll',
  args: { virtualScrollItemSize: 40, type: 'list', style: 'max-height: 12rem' },
  options: { type: ['list', 'table'] },
  attrs: ':items="items"',
  omit: ['type'],
  extra: () => ({ items: Array.from({ length: 1000 }, (_, index) => ({ label: 'Item ' + index })) }),
  body: '<template #default="{ item, index }"><q-item :key="index" dense><q-item-section>#{{ index }} {{ item.label }}</q-item-section></q-item></template>',
  base: { virtualScrollItemSize: 40, style: 'max-height: 10rem' },
  states: [['default', {}]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
