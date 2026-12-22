import type { DesignOptions } from '@osmova/design-system'

// One options object for the head bootstrap (nuxt.config.ts) and the Vue plugin (plugins/ods.ts).
// A zen-only app on an origin it may share with other ODS apps: its own key, and only zen.
export const ODS_OPTIONS: DesignOptions = {
  variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme',
  allowedVariants: ['zen'],
  storageFallbacks: false,
}
