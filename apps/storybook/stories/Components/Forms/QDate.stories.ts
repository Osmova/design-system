import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Forms/QDate' } satisfies Meta

const c = componentStories({
  tag: 'q-date',
  models: { modelValue: '2029/08/17' },
  args: { minimal: false, flat: false, bordered: false, square: false, landscape: false, todayBtn: false, disable: false, readonly: false, color: 'primary', title: '', subtitle: '' },
  base: { modelValue: '2029/08/17', color: 'primary', minimal: true },
  states: [['default', {}], ['bordered', { bordered: true }], ['flat', { flat: true }], ['square', { square: true }], ['today button', { todayBtn: true }], ['disabled', { disable: true }], ['readonly', { readonly: true }]],
  cell: '19rem',
})

export const Playground = c.Playground
export const States = c.States
