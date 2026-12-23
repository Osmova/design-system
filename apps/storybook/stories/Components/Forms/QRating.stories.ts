import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS, docs } from '../../component'

export default { title: 'Components/Forms/QRating', tags: ['autodocs'], parameters: docs('A row of icons for a rating value.', 'vue-components/rating') } satisfies Meta

const c = componentStories({
  tag: 'q-rating',
  models: { modelValue: 3 },
  args: { max: 5, size: '1.5rem', color: 'primary', icon: 'star', readonly: false, disable: false, noDimming: false },
  icons: ['icon', 'iconSelected', 'iconHalf'],
  base: { icon: ICONS.star, max: 5, size: '1.5rem', color: 'primary' },
  states: [['3 of 5', { modelValue: 3 }], ['0', { modelValue: 0 }], ['readonly', { modelValue: 4, readonly: true }], ['disabled', { modelValue: 2, disable: true }], ['no dimming', { modelValue: 2, noDimming: true }]],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
