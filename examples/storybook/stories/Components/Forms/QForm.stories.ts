import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QForm', tags: ['autodocs'], parameters: docs('A form that validates its fields together.', 'vue-components/form') } satisfies Meta

const c = componentStories({
  tag: 'q-form',
  args: { greedy: false, autofocus: false, noErrorFocus: false },
  body: '<q-input outlined dense label="Name" model-value="Alex Morgan" /><q-input outlined dense label="Email" model-value="" :rules="[(v) => !!v || \'Required\']" lazy-rules="ondemand" /><div class="row q-gutter-sm"><q-btn color="primary" no-caps type="submit" label="Submit" /><q-btn flat no-caps type="reset" label="Reset" /></div>',
  wrap: (inner) => inner.replace('<q-form', '<q-form class="q-gutter-md"'),
  states: [['default', {}], ['greedy', { greedy: true }]],
  noFocus: true,
  cell: '18rem',
})

export const Playground = c.Playground
export const States = c.States
