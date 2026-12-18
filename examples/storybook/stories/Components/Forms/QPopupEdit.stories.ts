import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QPopupEdit', tags: ['autodocs'], parameters: docs('Edit a value in place through a small popup.', 'vue-components/popup-edit') } satisfies Meta

const c = componentStories({
  tag: 'q-popup-edit',
  models: { modelValue: 'Click to edit' },
  args: { cover: true, buttons: true, autoSave: false, disable: false, title: 'Edit value' },
  body: '<template #default="scope"><q-input v-model="scope.value" dense autofocus counter @keyup.enter="scope.set" /></template>',
  wrap: (inner) => `<div class="q-pa-md"><span class="text-primary cursor-pointer" tabindex="0">Click to edit${inner}</span></div>`,
  states: [['default', { modelValue: 'Click to edit', cover: true, buttons: true }], ['no buttons', { modelValue: 'Click to edit', buttons: false, autoSave: true }]],
  noDark: false,
})

export const Playground = c.Playground
export const States = c.States
