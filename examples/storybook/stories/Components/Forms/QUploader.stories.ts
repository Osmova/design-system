import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { componentStories, ICONS, docs } from '../../component'

export default { title: 'Components/Forms/QUploader', tags: ['autodocs'], parameters: docs('A file uploader with a queue, thumbnails and a custom header slot.', 'vue-components/uploader') } satisfies Meta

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

export const CustomHeader: StoryObj = {
  render: () => ({
    setup: () => ({ icons: ICONS }),
    template: `
      <q-uploader url="http://127.0.0.1:1/upload" label="Custom header" color="primary" style="max-width: 20rem">
        <template #header="scope">
          <div class="row no-wrap items-center q-pa-sm q-gutter-xs">
            <div class="col q-uploader__title">Custom header</div>
            <q-btn v-if="scope.canAddFiles" type="a" round dense flat :icon="icons.plus" aria-label="Pick files">
              <q-uploader-add-trigger />
            </q-btn>
          </div>
        </template>
      </q-uploader>`,
  }),
}
