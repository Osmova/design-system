import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QTime', tags: ['autodocs'], parameters: docs('A clock time picker.', 'vue-components/time') } satisfies Meta

const c = componentStories({
  tag: 'q-time',
  models: { modelValue: '10:30' },
  args: { format24h: false, withSeconds: false, landscape: false, nowBtn: false, flat: false, bordered: false, square: false, disable: false, readonly: false, color: 'primary' },
  base: { modelValue: '10:30', color: 'primary' },
  states: [['default', {}], ['bordered', { bordered: true }], ['flat', { flat: true }], ['24h + seconds', { format24h: true, withSeconds: true }], ['disabled', { disable: true }], ['readonly', { readonly: true }]],
  cell: '19rem',
})

export const Playground = c.Playground
export const States = c.States
