import type { DesignOptions } from '@osmova/design-system'

// Also allow Default to check that merging skins leaves Nuxt UI's fallbacks intact.
export const ODS_OPTIONS: DesignOptions = {
  variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme',
  allowedVariants: ['zen', 'ink', 'default'],
  storageFallbacks: false,
}
