import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QCarousel', tags: ['autodocs'], parameters: docs('A slideshow with arrows, navigation and controls.', 'vue-components/carousel') } satisfies Meta

const c = componentStories({
  tag: 'q-carousel',
  models: { modelValue: 'a' },
  args: { animated: true, arrows: true, navigation: true, swipeable: false, infinite: true, thumbnails: false, vertical: false, padding: false, height: '12rem', controlColor: 'primary' },
  body: '<q-carousel-slide name="a" class="column flex-center">Slide A</q-carousel-slide><q-carousel-slide name="b" class="column flex-center">Slide B</q-carousel-slide><q-carousel-slide name="c" class="column flex-center">Slide C</q-carousel-slide><template #control><q-carousel-control position="top-right" :offset="[12, 12]"><q-btn round dense color="primary" :icon="icons.star" aria-label="Favourite" /></q-carousel-control></template>',
  base: { modelValue: 'a', animated: true, height: '10rem', controlColor: 'primary' },
  states: [['arrows', { arrows: true }], ['navigation', { navigation: true }], ['both', { arrows: true, navigation: true }], ['padding', { arrows: true, padding: true }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
