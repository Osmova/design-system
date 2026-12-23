import type { Meta } from '@storybook/vue3-vite'
import { pluginStories, docs } from '../../component'

export default { title: 'Components/Plugins/Notify', tags: ['autodocs'], parameters: docs('The Notify plugin: toast notifications.', 'quasar-plugins/notify') } satisfies Meta

const c = pluginStories({
  args: { message: 'Saved successfully', caption: 'Notify plugin', type: 'positive', position: 'bottom', timeout: 3000, multiLine: false, progress: false },
  options: { type: ['positive', 'negative', 'warning', 'info', 'ongoing'], position: ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right'] },
  run: ($q, args) => { $q.notify({ ...args }) },
  states: [['positive', { type: 'positive' }], ['negative', { type: 'negative', message: 'Something failed' }], ['warning', { type: 'warning', message: 'Check this first' }], ['info', { type: 'info', message: 'For your information' }], ['ongoing', { type: 'ongoing', message: 'Working...' }], ['with action', { actions: [{ label: 'Undo', color: 'white' }] }], ['progress', { progress: true, timeout: 4000 }]],
})

export const Playground = c.Playground
export const States = c.States
