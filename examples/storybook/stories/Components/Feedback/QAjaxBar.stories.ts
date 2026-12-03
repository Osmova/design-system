import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Feedback/QAjaxBar' } satisfies Meta

const c = componentStories({
  tag: 'q-ajax-bar',
  args: { position: 'top', color: 'primary', size: '4px', reverse: false, skipHijack: true },
  options: { position: ['top', 'right', 'bottom', 'left'] },
  attrs: 'ref="bar"',
  wrap: (inner) => `<div><q-btn color="primary" no-caps label="Start" @click="$refs.bar.start()" /> <q-btn flat no-caps label="Stop" @click="$refs.bar.stop()" />${inner}</div>`,
  states: [['top', { skipHijack: true }]],
  noFocus: true,
  noDark: true,
})

export const Playground = c.Playground
export const States = c.States
