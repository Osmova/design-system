import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QField', tags: ['autodocs'], parameters: docs('The field wrapper behind inputs: label, hint, error and adornments.', 'vue-components/field') } satisfies Meta

const c = componentStories({
  tag: 'q-field',
  models: { modelValue: 'Custom control' },
  args: { label: 'Label', hint: '', errorMessage: 'Check the value', counter: false, filled: false, outlined: true, standout: false, borderless: false, rounded: false, square: false, dense: false, disable: false, readonly: false, loading: false, clearable: false, error: false, stackLabel: false },
  body: '<template #control><div class="self-center full-width no-outline" tabindex="0">Custom control</div></template>',
  base: { modelValue: 'Custom control', label: 'Label' },
  states: [
    ['outlined', { outlined: true }], ['filled', { filled: true }], ['standout', { standout: true }], ['borderless', { borderless: true }],
    ['underlined (default)', {}], ['rounded', { outlined: true, rounded: true }], ['dense', { outlined: true, dense: true }],
    ['error', { outlined: true, error: true, errorMessage: 'Check the value' }], ['hint + counter', { outlined: true, hint: 'Helper text', counter: true, maxlength: 24 }],
    ['disabled', { outlined: true, disable: true }], ['readonly', { outlined: true, readonly: true }], ['loading', { outlined: true, loading: true }],
    ['prefix / suffix', { outlined: true, prefix: '$', suffix: 'EUR' }], ['clearable', { outlined: true, clearable: true }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
