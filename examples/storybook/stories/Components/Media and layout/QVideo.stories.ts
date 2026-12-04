import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Media and layout/QVideo' } satisfies Meta

const c = componentStories({
  tag: 'q-video',
  args: { src: 'about:blank', ratio: 1.7778, title: 'Video placeholder' },
  base: { src: 'about:blank', ratio: 1.7778, title: 'Video placeholder' },
  states: [['16:9', {}], ['4:3', { ratio: 1.3333 }]],
  cell: '18rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
