import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS } from '../../component'

export default { title: 'Components/Navigation/QRouteTab' } satisfies Meta

const c = componentStories({
  tag: 'q-route-tab',
  args: { name: 'route', label: 'Route tab', href: '#route', icon: 'none', disable: false, noCaps: true },
  icons: ['icon'],
  wrap: (inner) => `<q-tabs model-value="route" active-color="primary" indicator-color="primary" no-caps>${inner}<q-tab name="other" label="Other" /></q-tabs>`,
  base: { name: 'route', label: 'Route tab', href: '#route', noCaps: true },
  states: [['active', {}], ['with icon', { icon: ICONS.plus }], ['disabled', { disable: true }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
