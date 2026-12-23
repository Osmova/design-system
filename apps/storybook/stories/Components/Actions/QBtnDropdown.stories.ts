import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Actions/QBtnDropdown', tags: ['autodocs'], parameters: docs('A button that opens a menu, as one control or split into action and arrow.', 'vue-components/button-dropdown') } satisfies Meta

const c = componentStories({
  tag: 'q-btn-dropdown',
  args: { label: 'Dropdown', color: 'primary', noCaps: true, split: false, flat: false, outline: false, unelevated: false, rounded: false, dense: false, disable: false, loading: false, disableMainBtn: false },
  body: '<q-list><q-item v-close-popup clickable><q-item-section>Duplicate</q-item-section></q-item><q-item v-close-popup clickable><q-item-section>Archive</q-item-section></q-item></q-list>',
  states: [
    ['standard', { label: 'Dropdown', color: 'primary', noCaps: true }], ['split', { label: 'Split', color: 'primary', noCaps: true, split: true }],
    ['outline', { label: 'Outline', outline: true, color: 'primary', noCaps: true }], ['flat', { label: 'Flat', flat: true, color: 'primary', noCaps: true }],
    ['dense', { label: 'Dense', dense: true, color: 'primary', noCaps: true }], ['disabled', { label: 'Disabled', disable: true, color: 'primary', noCaps: true }],
    ['loading', { label: 'Loading', loading: true, color: 'primary', noCaps: true }],
  ],
})

export const Playground = c.Playground
export const States = c.States
