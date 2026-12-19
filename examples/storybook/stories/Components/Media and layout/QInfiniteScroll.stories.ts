import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QInfiniteScroll', tags: ['autodocs'], parameters: docs('Loads more content as the user scrolls.', 'vue-components/infinite-scroll') } satisfies Meta

const c = componentStories({
  tag: 'q-infinite-scroll',
  args: { offset: 50, debounce: 100, disable: false },
  attrs: '@load="onLoad"',
  extra: () => ({ onLoad: (index: number, done: (stop?: boolean) => void) => { setTimeout(() => done(index > 3), 400) } }),
  body: '<div v-for="n in 6" :key="n" class="q-pa-sm">Loaded row {{ n }}</div><template #loading><div class="row justify-center q-my-md"><q-spinner-dots color="primary" size="2rem" /></div></template>',
  wrap: (inner) => `<div style="height: 10rem; overflow: auto; max-width: 20rem">${inner}</div>`,
  states: [['default', {}]],
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
