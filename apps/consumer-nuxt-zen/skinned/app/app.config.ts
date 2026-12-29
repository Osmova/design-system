import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { inkSkin } from '@osmova/design-system/nuxt-ui/skins/ink'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'

export default defineAppConfig({ ui: mergeSkins([zenSkin, inkSkin]) })
