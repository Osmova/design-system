import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QIntersection', tags: ['autodocs'], parameters: docs('Renders its content when it scrolls into view.', 'vue-components/intersection') } satisfies Meta

const c = componentStories({
  tag: 'q-intersection',
  args: { once: false, transition: 'scale', ssrPrerender: false },
  options: { transition: ['scale', 'fade', 'slide-up', 'jump-up'] },
  body: '<div class="q-pa-md" style="border: 1px solid currentColor">Revealed when it enters the viewport.</div>',
  wrap: (inner) => `<div style="height: 8rem; overflow: auto; max-width: 20rem"><div style="height: 12rem">Scroll down</div>${inner}</div>`,
  states: [['scale', {}], ['fade', { transition: 'fade' }]],
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
