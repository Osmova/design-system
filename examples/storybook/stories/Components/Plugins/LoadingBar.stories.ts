import type { Meta } from '@storybook/vue3-vite'
import { pluginStories } from '../../component'

export default { title: 'Components/Plugins/LoadingBar' } satisfies Meta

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
