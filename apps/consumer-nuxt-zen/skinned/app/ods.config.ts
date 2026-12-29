import type { DesignOptions } from '@osmova/design-system'

// The skinned app offers two variants, switched at run time.
export const ODS_OPTIONS: DesignOptions = {
  variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme',
  allowedVariants: ['zen', 'ink'],
  storageFallbacks: false,
}
