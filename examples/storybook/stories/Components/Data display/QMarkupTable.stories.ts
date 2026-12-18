import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QMarkupTable', tags: ['autodocs'], parameters: docs('A styled plain HTML table for static data.', 'vue-components/markup-table') } satisfies Meta

const c = componentStories({
  tag: 'q-markup-table',
  args: { flat: false, bordered: false, dense: false, square: false, wrapCells: false },
  options: { separator: ['horizontal', 'vertical', 'cell', 'none'] },
  body: '<thead><tr><th class="text-left">Name</th><th class="text-right">Usage</th></tr></thead><tbody><tr><td class="text-left">Alpha</td><td class="text-right">72%</td></tr><tr><td class="text-left">Beta</td><td class="text-right">18%</td></tr></tbody>',
  states: [['default', {}], ['flat + bordered', { flat: true, bordered: true }], ['dense', { dense: true }], ['cell separators', { separator: 'cell' }]],
  cell: '22rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
