import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QBanner', tags: ['autodocs'], parameters: docs('An inline message with optional actions, for page-level notices.', 'vue-components/banner') } satisfies Meta

const c = componentStories({
  tag: 'q-banner',
  args: { text: 'Banner message that explains what changed.', rounded: false, dense: false, inlineActions: false },
  body: (A) => '{{ ' + A + '.text }}<template #avatar><q-icon :name="icons.bell" color="primary" /></template><template #action><q-btn flat no-caps color="primary" label="Dismiss" /></template>',
  omit: ['text'],
  base: { text: 'Banner message that explains what changed.' },
  states: [['default', {}], ['rounded', { rounded: true }], ['dense', { dense: true }], ['inline actions', { inlineActions: true }], ['tonal', { class: 'qds-tonal' }]],
  cell: '24rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
