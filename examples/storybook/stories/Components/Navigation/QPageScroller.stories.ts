import type { Meta } from '@storybook/vue3-vite'
import { ppArrowDown } from 'quasar-extras-svg-icons/phosphor-icons-v2'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QPageScroller', tags: ['autodocs'], parameters: docs('A sticky button that scrolls the page; with reverse it shows at rest and jumps to the end.', 'layout/page-scroller') } satisfies Meta

const c = componentStories({
  tag: 'q-page-scroller',
  args: { position: 'bottom-right', reverse: true, scrollOffset: 0, offset: [18, 18] },
  options: { position: ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'top', 'right', 'bottom', 'left'] },
  body: '<q-btn fab color="primary" :icon="arrowDown" aria-label="Scroll to the end" />',
  wrap: (inner) => `<q-layout view="hHh lpR fFf" container style="height: 14rem"><q-page-container><q-page padding><p v-for="n in 12" :key="n">Paragraph {{ n }} of a long page.</p>${inner}</q-page></q-page-container></q-layout>`,
  extra: () => ({ arrowDown: ppArrowDown }),
  base: { reverse: true, scrollOffset: 0, offset: [18, 18] },
  states: [['bottom-right', { position: 'bottom-right' }], ['bottom-left', { position: 'bottom-left' }]],
  cell: '20rem',
})

export const Playground = c.Playground
export const States = c.States
