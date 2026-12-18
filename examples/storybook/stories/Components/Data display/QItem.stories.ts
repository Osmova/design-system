import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QItem', tags: ['autodocs'], parameters: docs('A list row built from sections: avatar, labels and side content.', 'vue-components/list-and-list-items') } satisfies Meta

const c = componentStories({
  tag: 'q-item',
  args: { clickable: true, active: false, dense: false, disable: false, manualFocus: false },
  body: '<q-item-section avatar><q-avatar color="primary" text-color="white">A</q-avatar></q-item-section><q-item-section><q-item-label>Item label</q-item-label><q-item-label caption>Caption</q-item-label></q-item-section><q-item-section side>Side</q-item-section>',
  wrap: (inner) => `<q-list>${inner}</q-list>`,
  states: [['default', { clickable: true }], ['active', { clickable: true, active: true }], ['dense', { clickable: true, dense: true }], ['disabled', { clickable: true, disable: true }], ['static', {}]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
