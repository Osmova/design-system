import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QBar', tags: ['autodocs'], parameters: docs('A small system-style bar, for window chrome or a top strip.', 'vue-components/bar') } satisfies Meta

const c = componentStories({
  tag: 'q-bar',
  args: { dense: false, dark: false },
  body: '<q-icon :name="icons.bell" /><div>Title bar</div><q-space /><q-btn dense flat round :icon="icons.close" />',
  states: [['default', {}], ['dense', { dense: true }], ['dark', { dark: true }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
