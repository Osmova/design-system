import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Navigation/QStepper' } satisfies Meta

const c = componentStories({
  tag: 'q-stepper',
  models: { modelValue: 2 },
  args: { vertical: false, flat: false, bordered: false, alternativeLabels: false, headerNav: false, animated: false, contracted: false, keepAlive: false, color: 'primary', activeColor: 'primary', doneColor: 'positive' },
  body: '<q-step :name="1" title="Select" :done="true" :icon="icons.star">Step one.</q-step><q-step :name="2" title="Configure" :icon="icons.plus">Step two.</q-step><q-step :name="3" title="Review" :icon="icons.check">Step three.</q-step>',
  base: { modelValue: 2, flat: true, bordered: true },
  states: [['horizontal', {}], ['vertical', { vertical: true }], ['alternative labels', { alternativeLabels: true }], ['contracted', { contracted: true }]],
  cell: '28rem',
})

export const Playground = c.Playground
export const States = c.States
