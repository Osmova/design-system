import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QSlideItem', tags: ['autodocs'], parameters: docs('A list item that reveals actions when swiped.', 'vue-components/slide-item') } satisfies Meta

const c = componentStories({
  tag: 'q-slide-item',
  args: { leftColor: 'positive', rightColor: 'negative' },
  attrs: '@left="onSlide" @right="onSlide"',
  extra: () => ({ onSlide: ({ reset }: { reset: () => void }) => { setTimeout(reset, 800) } }),
  body: '<template #left><q-icon :name="icons.check" /></template><template #right><q-icon :name="icons.close" /></template><q-item><q-item-section>Swipe me left or right</q-item-section></q-item>',
  wrap: (inner) => `<q-list bordered>${inner}</q-list>`,
  states: [['default', {}]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
