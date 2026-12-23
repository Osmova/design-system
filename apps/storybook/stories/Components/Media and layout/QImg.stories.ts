import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Media and layout/QImg', tags: ['autodocs'], parameters: docs('A responsive image with ratio, placeholder and caption.', 'vue-components/img') } satisfies Meta

const c = componentStories({
  tag: 'q-img',
  args: { src: `${import.meta.env.BASE_URL}ods-media-loading.svg`, alt: 'ODS media', ratio: 1.7778, fit: 'cover', loading: 'eager' },
  options: { fit: ['cover', 'contain', 'fill', 'none', 'scale-down'] },
  body: '<div class="absolute-bottom text-subtitle2">Caption</div>',
  base: { src: `${import.meta.env.BASE_URL}ods-media-loading.svg`, alt: 'ODS media', ratio: 1.7778 },
  states: [['default', {}], ['contain', { fit: 'contain' }], ['error', { src: `${import.meta.env.BASE_URL}ods-media-error.svg` }]],
  cell: '16rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
