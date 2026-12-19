import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QTimeline', tags: ['autodocs'], parameters: docs('A vertical sequence of dated entries.', 'vue-components/timeline') } satisfies Meta

const c = componentStories({
  tag: 'q-timeline',
  args: { layout: 'dense', side: 'right', color: 'primary' },
  options: { layout: ['dense', 'comfortable', 'loose'], side: ['left', 'right'] },
  body: '<q-timeline-entry heading>Timeline</q-timeline-entry><q-timeline-entry title="First" subtitle="Today" color="primary">Opened.</q-timeline-entry><q-timeline-entry title="Second" subtitle="Tomorrow" :icon="icons.check" color="positive">Done.</q-timeline-entry>',
  base: { color: 'primary' },
  states: [['dense', { layout: 'dense' }], ['comfortable', { layout: 'comfortable' }], ['loose', { layout: 'loose' }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
