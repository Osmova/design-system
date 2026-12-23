import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, docs } from '../../component'

export default { title: 'Components/Actions/QFab', tags: ['autodocs'], parameters: docs('A floating action button that expands into related actions.', 'vue-components/floating-action-button') } satisfies Meta

const c = componentStories({
  tag: 'q-fab',
  models: { modelValue: false },
  args: { icon: 'plus', color: 'primary', direction: 'up', label: '', verticalActionsAlign: 'center', glossy: false, flat: false, outline: false, disable: false },
  icons: ['icon', 'activeIcon'],
  body: '<q-fab-action color="secondary" label="Add" :icon="icons.plus" /><q-fab-action color="secondary" label="Bell" :icon="icons.bell" />',
  wrap: (inner) => `<div style="min-height: 14rem; padding-top: 6rem">${inner}</div>`,
  states: [
    ['closed', { icon: ICONS.plus, color: 'primary', modelValue: false }],
    ['open', { icon: ICONS.plus, color: 'primary', modelValue: true, direction: 'down' }],
    ['disabled', { icon: ICONS.plus, color: 'primary', disable: true }],
    ['flat', { icon: ICONS.plus, color: 'primary', flat: true }],
  ],
  cell: '10rem',
})

export const Playground = c.Playground
export const States = c.States
