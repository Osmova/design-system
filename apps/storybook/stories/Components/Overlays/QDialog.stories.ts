import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Overlays/QDialog', tags: ['autodocs'], parameters: docs('A modal or seamless dialog.', 'vue-components/dialog') } satisfies Meta

const c = componentStories({
  tag: 'q-dialog',
  models: { modelValue: false },
  args: { persistent: false, maximized: false, seamless: false, fullWidth: false, fullHeight: false, noBackdropDismiss: false },
  options: { position: ['standard', 'top', 'right', 'bottom', 'left'], transitionShow: ['scale', 'fade', 'slide-up', 'jump-up'] },
  body: '<q-card style="min-width: 18rem"><q-card-section><div class="text-h6">Dialog</div></q-card-section><q-card-section>Dialog content explains the decision.</q-card-section><q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Cancel" /><q-btn v-close-popup color="primary" no-caps label="Confirm" /></q-card-actions></q-card>',
  wrap: (inner, S) => `<div><q-btn color="primary" no-caps label="Open dialog" @click="${S}.modelValue = true" />${inner}</div>`,
  base: { modelValue: false },
  states: [['default', {}], ['persistent', { persistent: true }], ['top', { position: 'top' }], ['right', { position: 'right' }], ['maximized', { maximized: true }]],
  cell: '10rem',
})

export const Playground = c.Playground
export const States = c.States
