import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Navigation/QBar' } satisfies Meta

const c = componentStories({
  tag: 'q-bar',
  args: { dense: false, dark: false },
  body: '<q-icon :name="icons.bell" /><div>Title bar</div><q-space /><q-btn dense flat round :icon="icons.close" />',
  states: [['default', {}], ['dense', { dense: true }], ['dark', { dark: true }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
