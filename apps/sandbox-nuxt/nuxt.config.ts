import { fileURLToPath } from 'node:url'
import { themeBootstrapSource } from '@osmova/design-system'
import { ODS_OPTIONS } from './app/ods.config'

// The control build drops the ODS Tailwind theme and the skin, to compare Nuxt UI's own output.
const control = process.env.ODS_SANDBOX_CONTROL === '1'

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: [control ? '~/assets/control.css' : '~/assets/main.css'],
  alias: { '#ods-ui': fileURLToPath(new URL(control ? './app/skins/none.ts' : './app/skins/merged.ts', import.meta.url)) },
  // ODS owns colour mode: no @nuxtjs/color-mode, and no Nuxt UI font provider in the fixture.
  ui: { colorMode: false, fonts: false },
  app: {
    head: {
      script: [{ key: 'ods-bootstrap', innerHTML: themeBootstrapSource(ODS_OPTIONS), tagPriority: 'critical' }],
    },
  },
  routeRules: { '/spa': { ssr: false } },
  vite: { define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' } },
  telemetry: false,
  devtools: { enabled: false },
  compatibilityDate: '2026-12-01',
})
