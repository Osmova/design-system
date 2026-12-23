import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QTabPanels', tags: ['autodocs'], parameters: docs('The panels that QTabs switches between.', 'vue-components/tab-panels') } satisfies Meta

const c = componentStories({
  tag: 'q-tab-panels',
  models: { modelValue: 'a' },
  args: { animated: false, swipeable: false, vertical: false, keepAlive: false },
  options: { modelValue: ['a', 'b', 'c'] },
  body: '<q-tab-panel name="a">Panel A</q-tab-panel><q-tab-panel name="b">Panel B</q-tab-panel><q-tab-panel name="c">Panel C</q-tab-panel>',
  base: { modelValue: 'a' },
  states: [['panel a', { modelValue: 'a' }], ['panel b', { modelValue: 'b' }], ['animated', { modelValue: 'c', animated: true }]],
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
