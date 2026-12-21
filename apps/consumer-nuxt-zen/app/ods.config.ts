import type { DesignOptions } from '@osmova/design-system'

// One options object for the head bootstrap (nuxt.config.ts) and the Vue plugin (plugins/ods.ts).
// An app-specific storage key: `ods.theme` is shared by every ODS app on the same origin.
export const ODS_OPTIONS: DesignOptions = { variant: 'zen', darkClass: 'dark', storageKey: 'consumer-zen.theme' }
