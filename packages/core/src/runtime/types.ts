export type DesignMode = 'light' | 'dark' | 'system'
export type DesignScheme = 'light' | 'dark'
export type CanonicalVariantName = 'default' | 'win' | 'ink' | 'one' | 'term' | 'shadcn' | 'zen' | 'glass'
export type LegacyVariantName = 'fluent' | 'studio' | 'air' | 'feather' | 'mobile' | 'terminal'
// Custom variants are any non-empty string; `(string & {})` keeps literal autocompletion.
export type VariantName = CanonicalVariantName | (string & {})
export type ShadcnBaseColor = 'neutral' | 'gray' | 'zinc' | 'stone' | 'slate'
export type ShadcnAccent = 'none' | 'blue'
export type InkColor = 'charcoal' | 'black' | 'navy'
export type ZenPalette = 'calm'

export interface VariantOptions {
  shadcnBaseColor?: ShadcnBaseColor
  shadcnAccent?: ShadcnAccent
  inkColor?: InkColor
  zenPalette?: ZenPalette
}

export interface DesignOptions extends VariantOptions {
  mode?: DesignMode
  variant?: VariantName | LegacyVariantName
  syncWithSystem?: boolean
  persist?: boolean
  /** Active storage key: read first, and the only key ever written. */
  storageKey?: string
  /** Class toggled on the target while the scheme is dark (e.g. `dark` for Nuxt UI). */
  darkClass?: string
  /**
   * Variants this app accepts (at most 64 are read). A stored variant outside the list resolves to `variant`, or
   * to the first entry when `variant` is not listed; `set()` with one keeps the current variant. Unset or without
   * a usable entry: any variant (the default). The bootstrap applies it only from inline options, not from
   * `data-ods-*` attributes.
   */
  allowedVariants?: readonly (VariantName | LegacyVariantName)[]
  /**
   * Read the fallback keys (`STORAGE_KEYS`) after `storageKey`. Default `true`; `false` reads `storageKey` only.
   * It isolates the app only with a custom `storageKey`: the default key is `ods.theme`, shared by every ODS app on
   * the origin (the controller warns in development). The bootstrap applies it only from inline options, not from
   * `data-ods-*` attributes.
   */
  storageFallbacks?: boolean
}

/** Options as the kernel resolves them; `allowedVariants` and `storageFallbacks` are applied by the policy. */
export type ResolvedOptions = Required<Omit<DesignOptions, 'allowedVariants' | 'storageFallbacks'>>

export interface DesignState {
  mode: DesignMode
  scheme: DesignScheme
  prefersDark: boolean
  variant: VariantName
  shadcnBaseColor: ShadcnBaseColor
  shadcnAccent: ShadcnAccent
  inkColor: InkColor
  zenPalette: ZenPalette
}

export type DesignPatch = Partial<Pick<DesignState, 'mode' | 'variant'>> & VariantOptions

export interface ResolveInput {
  stored: unknown
  prefersDark: boolean
  options: DesignOptions
}

export interface StorageReader {
  getItem(key: string): string | null
}

export interface MarkerTarget {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  getAttribute(name: string): string | null
  ownerDocument?: { documentElement?: unknown } | null
  classList?: { contains?(name: string): boolean, toggle(name: string, force?: boolean): unknown, remove(...names: string[]): void }
  style?: {
    colorScheme?: string
    getPropertyValue?(name: string): string
    getPropertyPriority?(name: string): string
    setProperty?(name: string, value: string, priority?: string): void
    removeProperty?(name: string): unknown
  }
}
