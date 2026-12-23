import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QSplitter', tags: ['autodocs'], parameters: docs('Two panes with a draggable divider.', 'vue-components/splitter') } satisfies Meta

const c = componentStories({
  tag: 'q-splitter',
  models: { modelValue: 50 },
  args: { horizontal: false, reverse: false, unit: '%', limits: [10, 90], disable: false, style: 'height: 10rem' },
  body: '<template #before><div class="q-pa-md">Before</div></template><template #after><div class="q-pa-md">After</div></template><template #separator><q-avatar color="primary" text-color="white" size="1.5rem" :icon="icons.plus" /></template>',
  base: { modelValue: 50, style: 'height: 8rem' },
  states: [['vertical split', {}], ['horizontal', { horizontal: true }], ['disabled', { disable: true }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
