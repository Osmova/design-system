import type { Meta } from '@storybook/vue3-vite'
import { componentStories, SIZES, docs } from '../../component'

export default { title: 'Components/Navigation/QPagination', tags: ['autodocs'], parameters: docs('Page numbers for paged content.', 'vue-components/pagination') } satisfies Meta

const c = componentStories({
  tag: 'q-pagination',
  models: { modelValue: 3 },
  args: { max: 10, maxPages: 6, directionLinks: true, boundaryLinks: false, boundaryNumbers: false, ellipses: true, input: false, dense: false, flat: false, outline: false, rounded: false, disable: false, color: 'primary' },
  options: { size: SIZES },
  base: { modelValue: 3, max: 10, maxPages: 6, color: 'primary', directionLinks: true },
  states: [['default', {}], ['boundary links', { boundaryLinks: true }], ['rounded', { rounded: true }], ['outline', { outline: true }], ['flat', { flat: true }], ['input', { input: true }], ['disabled', { disable: true }]],
  cell: '22rem',
})

export const Playground = c.Playground
export const States = c.States
