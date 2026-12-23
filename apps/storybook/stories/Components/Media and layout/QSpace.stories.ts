import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QSpace', tags: ['autodocs'], parameters: docs('Fills the free space in a flex row.', 'vue-components/space') } satisfies Meta

const c = componentStories({
  tag: 'q-space',
  wrap: (inner) => `<q-toolbar class="bg-primary text-white"><q-btn flat no-caps label="Left" />${inner}<q-btn flat no-caps label="Right" /></q-toolbar>`,
  states: [['default', {}]],
  cell: '22rem',
})

export const Playground = c.Playground
export const States = c.States
