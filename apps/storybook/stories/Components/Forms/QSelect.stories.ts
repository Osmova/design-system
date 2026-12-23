import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QSelect', tags: ['autodocs'], parameters: docs('A select with single, multiple, chips and filtering.', 'vue-components/select') } satisfies Meta

const c = componentStories({
  tag: 'q-select',
  models: { modelValue: 'Account' },
  args: { label: 'Section', options: ['Account', 'Password', 'Billing'], multiple: false, useChips: false, filled: false, outlined: true, standout: false, borderless: false, rounded: false, square: false, dense: false, disable: false, readonly: false, loading: false, clearable: false, error: false, stackLabel: false },
  base: { modelValue: 'Account', label: 'Section', options: ['Account', 'Password', 'Billing'] },
  states: [
    ['outlined', { outlined: true }], ['filled', { filled: true }], ['standout', { standout: true }], ['borderless', { borderless: true }],
    ['underlined (default)', {}], ['rounded', { outlined: true, rounded: true }], ['dense', { outlined: true, dense: true }],
    ['error', { outlined: true, error: true, errorMessage: 'Check the value' }],
    ['disabled', { outlined: true, disable: true }], ['readonly', { outlined: true, readonly: true }], ['loading', { outlined: true, loading: true }],
    ['prefix / suffix', { outlined: true, prefix: '$', suffix: 'EUR' }], ['clearable', { outlined: true, clearable: true }], ['multiple + chips', { outlined: true, multiple: true, useChips: true, modelValue: ['Account', 'Billing'] }]],
  cell: '16rem',
})

export const Playground = c.Playground
export const States = c.States
