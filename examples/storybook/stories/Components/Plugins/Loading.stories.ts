import type { Meta } from '@storybook/vue3-vite'
import { pluginStories, docs } from '../../component'

export default { title: 'Components/Plugins/Loading', tags: ['autodocs'], parameters: docs('The Loading plugin: a full-screen loading overlay.', 'quasar-plugins/loading') } satisfies Meta

const c = pluginStories({
  args: { message: 'Loading...', boxClass: '', spinnerSize: 48, delay: 0 },
  run: ($q, args) => {
    $q.loading.show({ ...args })
    setTimeout(() => $q.loading.hide(), 1800)
  },
  states: [['default', {}], ['no message', { message: '' }], ['big spinner', { spinnerSize: 96 }]],
})

export const Playground = c.Playground
export const States = c.States
