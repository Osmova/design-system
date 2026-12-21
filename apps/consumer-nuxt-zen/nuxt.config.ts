import { themeBootstrapSource } from '@osmova/design-system'
import { ODS_OPTIONS } from './app/ods.config'

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/main.css'],
  // ODS owns colour mode (no @nuxtjs/color-mode); the app ships its own font files.
  ui: { colorMode: false, fonts: false },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      script: [{ key: 'ods-bootstrap', innerHTML: themeBootstrapSource(ODS_OPTIONS), tagPriority: 'critical' }],
    },
  },
  // Fixture only: hydration mismatch details in the production build, so the gate can see them.
  vite: { define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' } },
  telemetry: false,
  devtools: { enabled: false },
  compatibilityDate: '2026-12-01',
})
