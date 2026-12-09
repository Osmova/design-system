import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Forms/QUploader' } satisfies Meta

const c = componentStories({
  tag: 'q-uploader',
  args: { label: 'Upload files', url: 'http://127.0.0.1:1/upload', multiple: false, flat: false, bordered: false, square: false, noThumbnails: false, disable: false, color: 'primary' },
  base: { label: 'Upload files', url: 'http://127.0.0.1:1/upload', color: 'primary', style: 'max-width: 100%' },
  states: [['default', {}], ['bordered', { bordered: true }], ['flat', { flat: true }], ['square', { square: true }], ['disabled', { disable: true }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
