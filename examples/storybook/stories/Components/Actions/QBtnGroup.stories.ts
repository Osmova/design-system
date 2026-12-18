import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Actions/QBtnGroup', tags: ['autodocs'], parameters: docs('Buttons joined into one segmented row.', 'vue-components/button-group') } satisfies Meta

const c = componentStories({
  tag: 'q-btn-group',
  args: { flat: false, outline: false, unelevated: false, push: false, rounded: false, spread: false, stretch: false, glossy: false },
  body: '<q-btn color="primary" no-caps label="One" /><q-btn color="primary" no-caps label="Two" /><q-btn color="primary" no-caps label="Three" />',
  states: [
    ['standard', {}], ['unelevated', { unelevated: true }], ['outline', { outline: true }], ['flat', { flat: true }],
    ['push', { push: true }], ['rounded', { rounded: true }], ['spread', { spread: true }],
  ],
})

export const Playground = c.Playground
export const States = c.States
