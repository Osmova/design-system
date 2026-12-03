import type { Meta } from '@storybook/vue3-vite'
import { QDS_TOKENS } from '@osmova/quasar-design-system'
import TokenSwatch from '../../../gallery/src/components/TokenSwatch.vue'

export default {
  title: 'Foundations/Colors',
  parameters: { docs: { description: { component: 'Every public --qds-color-* token, grouped by role from QDS_TOKENS, then surfaces, text and borders.' } } },
} satisfies Meta

const colors = QDS_TOKENS.filter((t) => t.startsWith('--qds-color-') && !t.endsWith('-rgb'))
const roles = [...new Set(colors.map((t) => t.slice('--qds-color-'.length).split('-')[0]))]
const groups = roles.map((role) => ({ name: role, tokens: colors.filter((t) => t.slice('--qds-color-'.length).split('-')[0] === role) }))
const chrome = [
  { name: 'surface', tokens: QDS_TOKENS.filter((t) => t.startsWith('--qds-surface-')) },
  { name: 'text', tokens: QDS_TOKENS.filter((t) => t.startsWith('--qds-text')) },
  { name: 'border', tokens: QDS_TOKENS.filter((t) => t.startsWith('--qds-border') && !t.startsWith('--qds-border-width-')) },
]

export const Roles = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ groups }),
    template: `<div v-for="g in groups" :key="g.name"><h3 class="qds-sb-heading">{{ g.name }}</h3>
      <div class="qds-sb-grid"><TokenSwatch v-for="t in g.tokens" :key="t" :token="t" kind="color" /></div></div>`,
  }),
}

export const SurfacesTextBorders = {
  render: () => ({
    components: { TokenSwatch },
    setup: () => ({ groups: chrome }),
    template: `<div v-for="g in groups" :key="g.name"><h3 class="qds-sb-heading">{{ g.name }}</h3>
      <div class="qds-sb-grid"><TokenSwatch v-for="t in g.tokens" :key="t" :token="t" kind="color" /></div></div>`,
  }),
}
