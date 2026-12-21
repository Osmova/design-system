import { createDesignSystem } from '@osmova/design-system/vue'
import { ODS_OPTIONS } from '../ods.config'

export default defineNuxtPlugin((nuxtApp) => {
  const ods = createDesignSystem(ODS_OPTIONS)
  nuxtApp.vueApp.use(ods)
  // Zen-only app: a record left by another ODS app on this origin can name another variant.
  if (import.meta.client && ods.controller.get().variant !== ODS_OPTIONS.variant) ods.controller.set({ variant: ODS_OPTIONS.variant })
})
