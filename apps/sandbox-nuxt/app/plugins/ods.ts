import { createDesignSystem } from '@osmova/design-system/vue'
import { ODS_OPTIONS } from '../ods.config'

// Universal: the server renders option defaults; the client adopts what the head bootstrap painted.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createDesignSystem(ODS_OPTIONS))
})
