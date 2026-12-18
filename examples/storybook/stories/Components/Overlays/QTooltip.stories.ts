import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Overlays/QTooltip', tags: ['autodocs'], parameters: docs('A short hint shown on hover or focus.', 'vue-components/tooltip') } satisfies Meta

const c = componentStories({
  tag: 'q-tooltip',
  args: { text: 'Tooltip text', anchor: 'bottom middle', self: 'top middle', delay: 0, hideDelay: 0, maxWidth: '16rem', transitionShow: 'jump-down', transitionHide: 'jump-up' },
  options: { anchor: ['top left', 'top middle', 'top right', 'center left', 'center middle', 'center right', 'bottom left', 'bottom middle', 'bottom right'], self: ['top left', 'top middle', 'top right', 'center left', 'center middle', 'center right', 'bottom left', 'bottom middle', 'bottom right'] },
  body: (A) => '{{ ' + A + '.text }}',
  omit: ['text'],
  wrap: (inner) => `<q-btn color="primary" no-caps label="Hover or focus me">${inner}</q-btn>`,
  base: { text: 'Tooltip text' },
  states: [['bottom', {}], ['top', { anchor: 'top middle', self: 'bottom middle' }], ['right', { anchor: 'center right', self: 'center left' }], ['delayed', { delay: 600 }]],
  cell: '12rem',
})

export const Playground = c.Playground
export const States = c.States
