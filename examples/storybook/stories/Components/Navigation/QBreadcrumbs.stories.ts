import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Navigation/QBreadcrumbs', tags: ['autodocs'], parameters: docs('The path to the current page.', 'vue-components/breadcrumbs') } satisfies Meta

const c = componentStories({
  tag: 'q-breadcrumbs',
  args: { separator: '/', gutter: 'sm', activeColor: 'primary', separatorColor: '' },
  options: { gutter: ['none', 'xs', 'sm', 'md', 'lg', 'xl'], align: ['left', 'center', 'right', 'between', 'around', 'evenly'] },
  body: '<q-breadcrumbs-el label="Home" :icon="icons.heart" /><q-breadcrumbs-el label="Library" /><q-breadcrumbs-el label="Current" />',
  states: [['slash', {}], ['chevron', { separator: '>' }], ['wide gutter', { gutter: 'lg' }], ['centered', { align: 'center' }]],
  cell: '18rem',
})

export const Playground = c.Playground
export const States = c.States
