import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Media and layout/QCarousel' } satisfies Meta

const c = componentStories({
  tag: 'q-carousel',
  models: { modelValue: 'a' },
  args: { animated: true, arrows: true, navigation: true, swipeable: false, infinite: true, thumbnails: false, vertical: false, padding: false, height: '12rem', controlColor: 'primary' },
  body: '<q-carousel-slide name="a" class="column flex-center">Slide A</q-carousel-slide><q-carousel-slide name="b" class="column flex-center">Slide B</q-carousel-slide><q-carousel-slide name="c" class="column flex-center">Slide C</q-carousel-slide>',
  base: { modelValue: 'a', animated: true, height: '10rem', controlColor: 'primary' },
  states: [['arrows', { arrows: true }], ['navigation', { navigation: true }], ['both', { arrows: true, navigation: true }], ['padding', { arrows: true, padding: true }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
