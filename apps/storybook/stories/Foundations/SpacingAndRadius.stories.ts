import type { Meta } from '@storybook/vue3-vite'
import { ODS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default { title: 'Foundations/Spacing & Radius' } satisfies Meta

const space = ODS_TOKENS.filter((t) => t.startsWith('--ods-space-'))
const radius = ODS_TOKENS.filter((t) => t.startsWith('--ods-radius-'))

export const Spacing = {
  render: () => ({
    setup: () => ({ space }),
    template: `<div class="row q-col-gutter-md items-end">
      <div v-for="t in space" :key="t" class="col-auto column items-center" style="gap: 0.5rem">
        <div :style="{ width: 'var(' + t + ')', height: 'var(' + t + ')', background: 'var(--ods-color-primary)', borderRadius: 'var(--ods-radius-xs)' }" />
        <code class="ods-sb-label">{{ t }}</code>
      </div></div>`,
  }),
}

export const Radius = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ radius }),
    template: `<div class="ods-sb-grid"><TokenSwatch v-for="t in radius" :key="t" :token="t" kind="box" /></div>`,
  }),
}
