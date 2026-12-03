import type { Meta } from '@storybook/vue3-vite'
import { pluginStories } from '../../component'

export default { title: 'Components/Plugins/BottomSheet' } satisfies Meta

const c = pluginStories({
  args: { message: 'Share with', grid: false },
  run: ($q, args) => {
    $q.bottomSheet({ ...args, actions: [{ label: 'Copy link', id: 'copy' }, { label: 'Email', id: 'email' }, { label: 'Message', id: 'message' }] })
  },
  states: [['list', { grid: false }], ['grid', { grid: true }]],
})

export const Playground = c.Playground
export const States = c.States
