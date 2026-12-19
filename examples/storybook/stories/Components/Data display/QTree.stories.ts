import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QTree', tags: ['autodocs'], parameters: docs('A hierarchical list with expandable nodes and selection.', 'vue-components/tree') } satisfies Meta

const c = componentStories({
  tag: 'q-tree',
  models: { ticked: ['leaf-a'], expanded: ['root'] },
  args: { nodeKey: 'id', dense: false, noConnectors: false, tickStrategy: 'leaf', nodes: [{ label: 'Root', id: 'root', children: [{ label: 'Branch', id: 'branch', children: [{ label: 'Leaf A', id: 'leaf-a' }, { label: 'Leaf B', id: 'leaf-b' }, { label: 'Disabled leaf', id: 'leaf-c', disabled: true }] }] }] },
  options: { tickStrategy: ['none', 'leaf', 'leaf-filtered', 'strict'] },
  base: { nodeKey: 'id', tickStrategy: 'leaf', ticked: ['leaf-a'], expanded: ['root'], nodes: [{ label: 'Root', id: 'root', children: [{ label: 'Leaf A', id: 'leaf-a' }, { label: 'Leaf B', id: 'leaf-b' }, { label: 'Disabled', id: 'leaf-c', disabled: true }] }] },
  states: [['ticks', {}], ['no ticks', { tickStrategy: 'none' }], ['dense', { dense: true }], ['no connectors', { noConnectors: true }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
