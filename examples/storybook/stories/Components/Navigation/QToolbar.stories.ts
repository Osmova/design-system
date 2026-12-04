import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Navigation/QToolbar' } satisfies Meta

const c = componentStories({
  tag: 'q-toolbar',
  args: { inset: false, dense: false },
  body: '<q-btn flat round dense :icon="icons.heart" /><q-toolbar-title>Toolbar</q-toolbar-title><q-btn flat round dense :icon="icons.search" /><q-btn flat round dense :icon="icons.bell" />',
  wrap: (inner) => inner.replace('<q-toolbar', '<q-toolbar class="qds-sb-bar"'),
  states: [['default', {}], ['inset', { inset: true }], ['dense', { dense: true }], ['primary', { class: 'bg-primary text-white' }]],
  cell: '22rem',
})

export const Playground = c.Playground
export const States = c.States
