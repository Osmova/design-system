import type { Meta } from '@storybook/vue3-vite'
import { QDS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default { title: 'Foundations/Elevation & Surfaces' } satisfies Meta

const shadows = QDS_TOKENS.filter((t) => t.startsWith('--qds-shadow-') || t.startsWith('--qds-elevation-'))
const surfaces = QDS_TOKENS.filter((t) => t.startsWith('--qds-surface-'))

export const Elevation = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ shadows }),
    template: `<div class="qds-sb-grid"><TokenSwatch v-for="t in shadows" :key="t" :token="t" kind="box" /></div>`,
  }),
}

export const Surfaces = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ surfaces }),
    template: `<div class="qds-sb-grid"><TokenSwatch v-for="t in surfaces" :key="t" :token="t" kind="color" /></div>`,
  }),
}
