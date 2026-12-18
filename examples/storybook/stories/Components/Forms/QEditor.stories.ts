import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Forms/QEditor', tags: ['autodocs'], parameters: docs('A WYSIWYG rich-text editor with a toolbar.', 'vue-components/editor') } satisfies Meta

const c = componentStories({
  tag: 'q-editor',
  models: { modelValue: '<p>Native editor content</p>' },
  args: { minHeight: '5rem', flat: false, square: false, dense: false, disable: false, readonly: false },
  base: { modelValue: '<p>Native editor content</p>', minHeight: '4rem' },
  states: [['default', {}], ['flat', { flat: true }], ['dense', { dense: true }], ['disabled', { disable: true }], ['readonly', { readonly: true }]],
  cell: '22rem',
})

export const Playground = c.Playground
export const States = c.States
