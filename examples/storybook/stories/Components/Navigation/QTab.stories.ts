import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, docs } from '../../component'

export default { title: 'Components/Navigation/QTab', tags: ['autodocs'], parameters: docs('One tab inside QTabs.', 'vue-components/tabs') } satisfies Meta

const c = componentStories({
  tag: 'q-tab',
  args: { name: 'a', label: 'Tab', icon: 'none', alert: false, disable: false, noCaps: true },
  icons: ['icon'],
  wrap: (inner) => `<q-tabs model-value="a" active-color="primary" indicator-color="primary" no-caps>${inner}<q-tab name="other" label="Other" /></q-tabs>`,
  base: { label: 'Tab', noCaps: true },
  states: [['active', { name: 'a' }], ['inactive', { name: 'b' }], ['with icon', { name: 'b', icon: ICONS.star }], ['alert', { name: 'b', alert: true }], ['disabled', { name: 'b', disable: true }]],
  cell: '14rem',
})

export const Playground = c.Playground
export const States = c.States
