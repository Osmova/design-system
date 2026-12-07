import type { Meta } from '@storybook/vue3-vite'
import { QDS_TOKENS } from '@osmova/quasar-design-system'

export default { title: 'Foundations/Motion' } satisfies Meta

const motion = QDS_TOKENS.filter((t) => t.startsWith('--qds-motion-'))

export const Tokens = {
  render: () => ({
    setup: () => ({ motion }),
    template: `<div class="row q-col-gutter-md">
      <div v-for="t in motion" :key="t" class="col-auto column items-center" style="gap: 0.5rem">
        <div class="qds-sb-motion-dot" :style="{ transition: 'transform var(' + t + ')' }" />
        <code class="qds-sb-label">{{ t }}</code>
      </div></div>
      <p class="qds-sb-note">Hover a dot to feel the duration or easing. Reduced-motion settings apply as in the product.</p>`,
  }),
}
