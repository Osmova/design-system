import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QColor', tags: ['autodocs'], parameters: docs('A colour picker with palette, spectrum and tune views.', 'vue-components/color-picker') } satisfies Meta

const c = componentStories({
  tag: 'q-color',
  models: { modelValue: '#808080' },
  args: { defaultView: 'spectrum', noHeader: false, noFooter: false, flat: false, bordered: false, square: false, disable: false, readonly: false },
  options: { defaultView: ['spectrum', 'tune', 'palette'] },
  base: { modelValue: '#808080' },
  states: [['spectrum', { defaultView: 'spectrum' }], ['tune', { defaultView: 'tune' }], ['palette', { defaultView: 'palette' }], ['bordered', { bordered: true }], ['disabled', { disable: true }], ['readonly', { readonly: true }]],
  cell: '19rem',
})

export const Playground = c.Playground
export const States = c.States
