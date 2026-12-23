import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, COLORS, SIZES, docs } from '../../component'

export default { title: 'Components/Data display/QChip', tags: ['autodocs'], parameters: docs('A compact token for a filter, tag or choice; soft role tint with color.', 'vue-components/chip') } satisfies Meta

const c = componentStories({
  tag: 'q-chip',
  models: { selected: false },
  args: { label: 'Chip', outline: false, square: false, dense: false, removable: false, clickable: false, disable: false, icon: 'none', iconRemove: 'none' },
  options: { color: COLORS, size: SIZES },
  icons: ['icon', 'iconRemove'],
  base: { color: 'primary', textColor: 'white' },
  states: [
    ['default', { label: 'Default' }], ['outline', { label: 'Outline', outline: true }], ['square', { label: 'Square', square: true }],
    ['dense', { label: 'Dense', dense: true }], ['removable', { label: 'Removable', removable: true }], ['clickable', { label: 'Clickable', clickable: true }],
    ['selected', { label: 'Selected', clickable: true, selected: true }], ['icon', { label: 'Icon', icon: ICONS.check }], ['disabled', { label: 'Disabled', disable: true }],
  ],
  cell: '10rem',
})

export const Playground = c.Playground
export const States = c.States
