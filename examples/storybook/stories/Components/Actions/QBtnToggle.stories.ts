import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Actions/QBtnToggle', tags: ['autodocs'], parameters: docs('A segmented single choice built from buttons.', 'vue-components/button-toggle') } satisfies Meta

const c = componentStories({
  tag: 'q-btn-toggle',
  models: { modelValue: 'weekly' },
  args: { toggleColor: 'primary', noCaps: true, unelevated: false, flat: false, outline: false, rounded: false, spread: false, dense: false, disable: false, options: [{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }] },
  base: { modelValue: 'weekly', toggleColor: 'primary', noCaps: true, options: [{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }] },
  states: [
    ['standard', {}], ['unelevated', { unelevated: true }], ['outline', { outline: true }], ['flat', { flat: true }],
    ['rounded', { rounded: true }], ['dense', { dense: true }], ['disabled', { disable: true }],
  ],
})

export const Playground = c.Playground
export const States = c.States
