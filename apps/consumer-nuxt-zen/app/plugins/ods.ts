import { createDesignSystem } from '@osmova/design-system/vue'
import { ODS_OPTIONS } from '../ods.config'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createDesignSystem(ODS_OPTIONS))
})
