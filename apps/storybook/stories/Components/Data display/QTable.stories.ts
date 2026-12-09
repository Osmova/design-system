import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Data display/QTable' } satisfies Meta

const c = componentStories({
  tag: 'q-table',
  args: { title: 'Table', rowKey: 'name', flat: false, bordered: false, dense: false, square: false, loading: false, hidePagination: true, selection: 'none', rows: [{ name: 'Alpha', status: 'Active', usage: 72 }, { name: 'Beta', status: 'Paused', usage: 18 }, { name: 'Gamma', status: 'Active', usage: 44 }], columns: [{ name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true }, { name: 'status', label: 'Status', field: 'status', align: 'left' }, { name: 'usage', label: 'Usage', field: 'usage', align: 'right', sortable: true }] },
  options: { separator: ['horizontal', 'vertical', 'cell', 'none'] },
  models: { selected: [] },
  base: { title: 'Table', rowKey: 'name', hidePagination: true, rows: [{ name: 'Alpha', status: 'Active', usage: 72 }, { name: 'Beta', status: 'Paused', usage: 18 }], columns: [{ name: 'name', label: 'Name', field: 'name', align: 'left' }, { name: 'status', label: 'Status', field: 'status', align: 'left' }, { name: 'usage', label: 'Usage', field: 'usage', align: 'right' }] },
  states: [['default', {}], ['flat + bordered', { flat: true, bordered: true }], ['dense', { dense: true }], ['loading', { loading: true }], ['selection', { selection: 'multiple', selected: [] }], ['vertical separators', { separator: 'vertical' }]],
  cell: '28rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
