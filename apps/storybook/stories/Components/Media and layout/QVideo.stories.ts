import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QVideo', tags: ['autodocs'], parameters: docs('An embedded video with a fixed ratio.', 'vue-components/video') } satisfies Meta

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
