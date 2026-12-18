import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QPullToRefresh', tags: ['autodocs'], parameters: docs('Pull down to refresh content.', 'vue-components/pull-to-refresh') } satisfies Meta

const c = componentStories({
  tag: 'q-pull-to-refresh',
  args: { color: 'primary', noMouse: false, disable: false },
  attrs: '@refresh="onRefresh"',
  extra: () => ({ onRefresh: (done: () => void) => { setTimeout(done, 600) } }),
  body: '<div class="q-pa-md">Pull down with touch (or the mouse) to refresh.</div>',
  wrap: (inner) => `<div style="height: 8rem; overflow: auto; max-width: 20rem; border: 1px solid currentColor">${inner}</div>`,
  states: [['default', {}], ['touch only', { noMouse: true }]],
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
