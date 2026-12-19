import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, COLORS, SIZES, docs } from '../../component'

export default { title: 'Components/Forms/QToggle', tags: ['autodocs'], parameters: docs('A switch for an on/off setting.', 'vue-components/toggle') } satisfies Meta

const c = componentStories({
  tag: 'q-toggle',
  models: { modelValue: true },
  args: { label: 'Notifications', leftLabel: false, dense: false, disable: false, icon: 'none', checkedIcon: 'none' },
  options: { color: COLORS, size: SIZES },
  icons: ['icon', 'checkedIcon'],
  base: { label: 'Toggle', color: 'primary' },
  states: [
    ['on', { modelValue: true }], ['off', { modelValue: false }], ['indeterminate', { modelValue: null }],
    ['disabled on', { modelValue: true, disable: true }], ['disabled', { modelValue: false, disable: true }],
    ['dense', { modelValue: true, dense: true }], ['icons', { modelValue: true, icon: ICONS.close, checkedIcon: ICONS.check }],
  ],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
