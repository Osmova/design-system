import type { Meta } from '@storybook/vue3-vite'
import { ODS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default {
  title: 'Foundations/Colors',
  parameters: { docs: { description: { component: 'Every public --ods-color-* token, grouped by role from ODS_TOKENS, then surfaces, text and borders.' } } },
} satisfies Meta

const colors = ODS_TOKENS.filter((t) => t.startsWith('--ods-color-') && !t.endsWith('-rgb'))
const roles = [...new Set(colors.map((t) => t.slice('--ods-color-'.length).split('-')[0]))]
const groups = roles.map((role) => ({ name: role, tokens: colors.filter((t) => t.slice('--ods-color-'.length).split('-')[0] === role) }))
const chrome = [
  { name: 'surface', tokens: ODS_TOKENS.filter((t) => t.startsWith('--ods-surface-')) },
  { name: 'text', tokens: ODS_TOKENS.filter((t) => t.startsWith('--ods-text')) },
  { name: 'border', tokens: ODS_TOKENS.filter((t) => t.startsWith('--ods-border') && !t.startsWith('--ods-border-width-')) },
]

export const Roles = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ groups }),
    template: `<div v-for="g in groups" :key="g.name"><h3 class="ods-sb-heading">{{ g.name }}</h3>
      <div class="ods-sb-grid"><TokenSwatch v-for="t in g.tokens" :key="t" :token="t" kind="color" /></div></div>`,
  }),
}

export const SurfacesTextBorders = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ groups: chrome }),
    template: `<div v-for="g in groups" :key="g.name"><h3 class="ods-sb-heading">{{ g.name }}</h3>
      <div class="ods-sb-grid"><TokenSwatch v-for="t in g.tokens" :key="t" :token="t" kind="color" /></div></div>`,
  }),
}
