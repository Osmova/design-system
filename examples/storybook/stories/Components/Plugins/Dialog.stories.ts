import type { Meta } from '@storybook/vue3-vite'
import { pluginStories, docs } from '../../component'

export default { title: 'Components/Plugins/Dialog', tags: ['autodocs'], parameters: docs('The Dialog plugin: alert, confirm and prompt dialogs from code.', 'quasar-plugins/dialog') } satisfies Meta

const c = pluginStories({
  args: { title: 'Confirm', message: 'Continue with this change?', cancel: true, persistent: false, prompt: false },
  run: ($q, args) => {
    const { prompt, ...options } = args
    $q.dialog({ ...options, ...(prompt ? { prompt: { model: '', type: 'text' } } : {}) })
  },
  states: [['confirm', { cancel: true }], ['alert', { cancel: false }], ['prompt', { cancel: true, prompt: true, message: 'Name this item' }], ['persistent', { cancel: true, persistent: true }]],
})

export const Playground = c.Playground
export const States = c.States
