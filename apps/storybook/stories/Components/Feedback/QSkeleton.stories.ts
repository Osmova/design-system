import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Feedback/QSkeleton', tags: ['autodocs'], parameters: docs('A placeholder shape shown while content loads.', 'vue-components/skeleton') } satisfies Meta

const c = componentStories({
  tag: 'q-skeleton',
  args: { type: 'rect', animation: 'wave', square: false, bordered: false, width: '12rem', height: '3rem' },
  options: { type: ['rect', 'text', 'circle', 'QAvatar', 'QBtn', 'QBadge', 'QChip', 'QToolbar', 'QCheckbox', 'QRadio', 'QToggle', 'QSlider', 'QRange', 'QInput'], animation: ['wave', 'pulse', 'pulse-x', 'pulse-y', 'fade', 'blink', 'none'] },
  states: [['rect', { type: 'rect', height: '3rem' }], ['text', { type: 'text' }], ['circle', { type: 'circle' }], ['avatar', { type: 'QAvatar' }], ['button', { type: 'QBtn' }], ['input', { type: 'QInput' }], ['pulse', { type: 'rect', animation: 'pulse', height: '3rem' }], ['no animation', { type: 'rect', animation: 'none', height: '3rem' }], ['bordered', { type: 'rect', bordered: true, height: '3rem' }]],
  cell: '12rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
