import type { Meta } from '@storybook/vue3-vite'
import { QDS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default { title: 'Foundations/Spacing & Radius' } satisfies Meta

const space = QDS_TOKENS.filter((t) => t.startsWith('--qds-space-'))
const radius = QDS_TOKENS.filter((t) => t.startsWith('--qds-radius-'))

export const Spacing = {
  render: () => ({
    setup: () => ({ space }),
    template: `<div class="row q-col-gutter-md items-end">
      <div v-for="t in space" :key="t" class="col-auto column items-center" style="gap: 0.5rem">
        <div :style="{ width: 'var(' + t + ')', height: 'var(' + t + ')', background: 'var(--qds-color-primary)', borderRadius: 'var(--qds-radius-xs)' }" />
        <code class="qds-sb-label">{{ t }}</code>
      </div></div>`,
  }),
}

export const Radius = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ radius }),
    template: `<div class="qds-sb-grid"><TokenSwatch v-for="t in radius" :key="t" :token="t" kind="box" /></div>`,
  }),
}
