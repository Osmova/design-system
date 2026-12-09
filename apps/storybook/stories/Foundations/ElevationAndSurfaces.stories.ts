import type { Meta } from '@storybook/vue3-vite'
import { ODS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default { title: 'Foundations/Elevation & Surfaces' } satisfies Meta

const shadows = ODS_TOKENS.filter((t) => t.startsWith('--ods-shadow-') || t.startsWith('--ods-elevation-'))
const surfaces = ODS_TOKENS.filter((t) => t.startsWith('--ods-surface-'))

export const Elevation = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ shadows }),
    template: `<div class="ods-sb-grid"><TokenSwatch v-for="t in shadows" :key="t" :token="t" kind="box" /></div>`,
  }),
}

export const Surfaces = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ surfaces }),
    template: `<div class="ods-sb-grid"><TokenSwatch v-for="t in surfaces" :key="t" :token="t" kind="color" /></div>`,
  }),
}
