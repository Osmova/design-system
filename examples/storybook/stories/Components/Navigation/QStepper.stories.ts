import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QStepper', tags: ['autodocs'], parameters: docs('A multi-step flow with steps and navigation.', 'vue-components/stepper') } satisfies Meta

const c = componentStories({
  tag: 'q-stepper',
  models: { modelValue: 2 },
  args: { vertical: false, flat: false, bordered: false, alternativeLabels: false, headerNav: false, animated: false, contracted: false, keepAlive: false, color: 'primary', activeColor: 'primary', doneColor: 'positive' },
  body: '<q-step :name="1" title="Select" :done="true" :icon="icons.star">Step one.</q-step><q-step :name="2" title="Configure" :icon="icons.plus">Step two.</q-step><q-step :name="3" title="Review" :icon="icons.check">Step three.</q-step><template #navigation><q-stepper-navigation><q-btn color="primary" no-caps label="Continue" /><q-btn flat no-caps label="Back" class="q-ml-sm" /></q-stepper-navigation></template>',
  base: { modelValue: 2, flat: true, bordered: true },
  states: [['horizontal', {}], ['vertical', { vertical: true }], ['alternative labels', { alternativeLabels: true }], ['contracted', { contracted: true }]],
  cell: '28rem',
})

export const Playground = c.Playground
export const States = c.States
