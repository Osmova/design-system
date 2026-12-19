import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QFile', tags: ['autodocs'], parameters: docs('A file input that looks like the other fields.', 'vue-components/file') } satisfies Meta

const c = componentStories({
  tag: 'q-file',
  models: { modelValue: null },
  args: { label: 'File', multiple: false, counter: false, useChips: false, filled: false, outlined: true, standout: false, borderless: false, rounded: false, square: false, dense: false, disable: false, readonly: false, loading: false, clearable: false, error: false, stackLabel: false },
  base: { modelValue: null, label: 'File' },
  states: [
    ['outlined', { outlined: true }], ['filled', { filled: true }], ['standout', { standout: true }], ['borderless', { borderless: true }],
    ['underlined (default)', {}], ['rounded', { outlined: true, rounded: true }], ['dense', { outlined: true, dense: true }],
    ['error', { outlined: true, error: true, errorMessage: 'Check the value' }], ['dashed drop zone', { outlined: true, class: 'qds-file--drop' }],
    ['disabled', { outlined: true, disable: true }], ['readonly', { outlined: true, readonly: true }], ['loading', { outlined: true, loading: true }],
    ['prefix / suffix', { outlined: true, prefix: '$', suffix: 'EUR' }], ['clearable', { outlined: true, clearable: true }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
