import type { Meta } from '@storybook/vue3-vite'
import { pluginStories, docs } from '../../component'

export default { title: 'Components/Plugins/LoadingBar', tags: ['autodocs'], parameters: docs('The LoadingBar plugin: a thin progress bar at the top of the page.', 'quasar-plugins/loading-bar') } satisfies Meta

const c = pluginStories({
  args: { color: 'primary', size: '4px' },
  run: ($q) => {
    $q.loadingBar.start()
    setTimeout(() => $q.loadingBar.stop(), 1500)
  },
  states: [['start / stop', {}]],
})

export const Playground = c.Playground
export const States = c.States
