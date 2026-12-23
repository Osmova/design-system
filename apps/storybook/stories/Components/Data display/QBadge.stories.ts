import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, docs } from '../../component'

export default { title: 'Components/Data display/QBadge', tags: ['autodocs'], parameters: docs('A small count or status label; neutral tint by default, solid with color.', 'vue-components/badge') } satisfies Meta

const c = componentStories({
  tag: 'q-badge',
  args: { label: 'Badge', outline: false, rounded: false, transparent: false, multiLine: false },
  options: { color: COLORS },
  base: { color: 'primary' },
  states: [
    ['default', { label: 'Default' }], ['outline', { label: 'Outline', outline: true }], ['rounded', { label: '12', rounded: true }],
    ['transparent', { label: 'Transparent', transparent: true }], ['tonal', { label: 'Tonal', class: 'ods-tonal' }],
    ['negative', { label: 'Negative', color: 'negative' }], ['positive', { label: 'Positive', color: 'positive' }], ['warning', { label: 'Warning', color: 'warning' }],
  ],
  cell: '10rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
