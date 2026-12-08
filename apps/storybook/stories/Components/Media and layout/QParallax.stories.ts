import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Media and layout/QParallax' } satisfies Meta

const c = componentStories({
  tag: 'q-parallax',
  args: { src: `${import.meta.env.BASE_URL}ods-media-loading.svg`, height: 200, speed: 1 },
  base: { src: `${import.meta.env.BASE_URL}ods-media-loading.svg`, height: 160, speed: 1 },
  states: [['default', {}], ['slow', { speed: 0.5 }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
