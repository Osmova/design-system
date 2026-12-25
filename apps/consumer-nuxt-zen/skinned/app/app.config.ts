import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'

export default defineAppConfig({ ui: mergeSkins([zenSkin]) })
