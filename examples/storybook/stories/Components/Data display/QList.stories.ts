import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QList', tags: ['autodocs'], parameters: docs('A vertical list of items, optionally bordered or separated.', 'vue-components/list-and-list-items') } satisfies Meta

const c = componentStories({
  tag: 'q-list',
  args: { bordered: false, separator: false, dense: false, padding: false, dark: false },
  body: '<q-item v-for="n in 3" :key="n" clickable><q-item-section avatar><q-avatar color="primary" text-color="white">{{ n }}</q-avatar></q-item-section><q-item-section><q-item-label>Item {{ n }}</q-item-label><q-item-label caption>Caption</q-item-label></q-item-section></q-item>',
  states: [['default', {}], ['bordered', { bordered: true }], ['separator', { separator: true }], ['dense', { dense: true }], ['padding', { padding: true }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
