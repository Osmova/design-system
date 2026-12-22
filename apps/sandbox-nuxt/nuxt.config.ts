import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { themeBootstrapSource } from '@osmova/design-system'
import { ODS_OPTIONS } from './app/ods.config'

const ODS_BOOTSTRAP = themeBootstrapSource(ODS_OPTIONS)

// The control build drops the ODS Tailwind theme and the skin, to compare Nuxt UI's own output.
const control = process.env.ODS_SANDBOX_CONTROL === '1'

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: [control ? '~/assets/control.css' : '~/assets/main.css'],
  alias: { '#ods-ui': fileURLToPath(new URL(control ? './app/skins/none.ts' : './app/skins/merged.ts', import.meta.url)) },
  // ODS owns colour mode: no @nuxtjs/color-mode, and no Nuxt UI font provider in the fixture.
  // Prose components are registered for the linked prose Card and Callout of the focus gate.
  ui: { colorMode: false, fonts: false, prose: true },
  app: {
    head: {
      script: [{ key: 'ods-bootstrap', innerHTML: ODS_BOOTSTRAP, tagPriority: 'critical' }],
    },
  },
  // Same options and package version, same bootstrap string: a strict CSP can allow its hash.
  runtimeConfig: { odsBootstrapHash: `'sha256-${createHash('sha256').update(ODS_BOOTSTRAP).digest('base64')}'` },
  routeRules: { '/spa': { ssr: false } },
  // Mismatch details for the hydration gates; devtools hooks expose each node's owning component
  // (__vueParentComponent) to the inventory's rendered-ownership walk.
  vite: { define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true', __VUE_PROD_DEVTOOLS__: 'true' } },
  telemetry: false,
  devtools: { enabled: false },
  compatibilityDate: '2026-12-01',
})
