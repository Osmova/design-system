import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QCard', tags: ['autodocs'], parameters: docs('The content surface: sections, actions and separators.', 'vue-components/card') } satisfies Meta

const c = componentStories({
  tag: 'q-card',
  args: { flat: false, bordered: false, square: false, dark: false },
  body: '<q-card-section><div class="text-h6">Title</div><div class="text-subtitle2">Subtitle</div></q-card-section><q-card-section>Card content explains the surface.</q-card-section><q-separator /><q-card-actions><q-btn flat no-caps label="Cancel" /><q-btn flat color="primary" no-caps label="Save" /></q-card-actions>',
  states: [['default', {}], ['flat', { flat: true }], ['bordered', { bordered: true }], ['flat + bordered', { flat: true, bordered: true }], ['square', { square: true }], ['readable', { class: 'qds-card--readable' }]],
  cell: '18rem',
})

export const Playground = c.Playground
export const States = c.States
