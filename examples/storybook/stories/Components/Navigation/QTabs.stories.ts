import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QTabs', tags: ['autodocs'], parameters: docs('A row of tabs; .qds-tabs--ink and .qds-tabs--line change the active style.', 'vue-components/tabs') } satisfies Meta

const c = componentStories({
  tag: 'q-tabs',
  models: { modelValue: 'a' },
  args: { dense: false, noCaps: true, inlineLabel: false, outsideArrows: false, mobileArrows: false, shrink: false, stretch: false, vertical: false, activeColor: 'primary', indicatorColor: 'primary' },
  options: { align: ['left', 'center', 'right', 'justify'] },
  body: '<q-tab name="a" label="Overview" /><q-tab name="b" label="Activity" /><q-tab name="c" label="Disabled" disable />',
  base: { modelValue: 'a', noCaps: true, activeColor: 'primary', indicatorColor: 'primary' },
  states: [['default', {}], ['dense', { dense: true }], ['inline label', { inlineLabel: true }], ['justify', { align: 'justify' }], ['vertical', { vertical: true, style: 'min-height: 8rem' }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
