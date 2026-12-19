import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'

export default mergeSkins([defaultSkin, shadcnSkin])
