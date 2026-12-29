import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { inkSkin } from '@osmova/design-system/nuxt-ui/skins/ink'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'

// The skins this app merges; specs read the skinned variants from this list.
export const SKINS = [defaultSkin, inkSkin, shadcnSkin]

export default mergeSkins(SKINS)
