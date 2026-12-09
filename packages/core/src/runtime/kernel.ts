import type {
  DesignOptions, DesignState, MarkerTarget, ResolvedOptions, ResolveInput, StorageReader,
} from './types.js'

export interface OdsKernel {
  VARIANTS: readonly string[]
  SHADCN_BASE_COLORS: readonly string[]
  SHADCN_ACCENTS: readonly string[]
  INK_COLORS: readonly string[]
  STORAGE_KEYS: readonly string[]
  DEFAULTS: ResolvedOptions
  resolveOptions(options?: DesignOptions | null): ResolvedOptions
  storageKeys(options: ResolvedOptions): string[]
  readStoredTheme(storage: StorageReader | null | undefined, keys: string[]): unknown
  resolveTheme(input: ResolveInput): DesignState
  record(state: DesignState): Record<string, string>
  getStorage(win: unknown): Storage | null
  systemPrefersDark(win: unknown): boolean
  readBoot(el: MarkerTarget | null | undefined): unknown
  applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): void
  clearMarkers(el: MarkerTarget, applied: DesignState, darkClass: string): void
  readAttributeOptions(el: MarkerTarget): DesignOptions
  boot(options: DesignOptions | null, doc: { documentElement: MarkerTarget }, win: unknown): DesignState
}

// Self-contained on purpose: `themeBootstrap` serializes this function, so it may reference nothing outside its body.
export function createOdsKernel(): OdsKernel {
  var MODES = ['light', 'dark', 'system']
  var VARIANTS = ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass']
  var ALIASES: Record<string, string> = { fluent: 'win', studio: 'win', air: 'win', feather: 'ink', mobile: 'one', terminal: 'term' }
  var SHADCN_BASE_COLORS = ['neutral', 'gray', 'zinc', 'stone', 'slate']
  var SHADCN_ACCENTS = ['none', 'blue']
  var INK_COLORS = ['charcoal', 'black', 'navy']
  var FIELDS = ['mode', 'variant', 'shadcnBaseColor', 'shadcnAccent', 'inkColor']
  var STORAGE_KEYS = ['ods.theme', 'osmova.ds.theme', 'bastvi.quasar-design-system.theme']
  var MARKERS = ['data-ods-variant', 'data-ods-scheme', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent', 'data-ods-ink', 'data-ods-boot']
  var DEFAULTS: ResolvedOptions = {
    mode: 'system', variant: 'default', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal',
    syncWithSystem: true, persist: true, storageKey: STORAGE_KEYS[0], darkClass: '',
  }

  function has(target: any, key: string): boolean {
    return Object.prototype.hasOwnProperty.call(target, key)
  }

  function pick(value: unknown, list: string[], fallback: string): any {
    return typeof value === 'string' && list.indexOf(value) !== -1 ? value : fallback
  }

  function normalizeVariant(value: unknown): string {
    if (typeof value === 'string' && has(ALIASES, value)) {
      return ALIASES[value]
    }
    return typeof value === 'string' && value.length > 0 ? value : DEFAULTS.variant
  }

  function flag(value: unknown, fallback: boolean): boolean {
    return value === undefined || value === null ? fallback : Boolean(value)
  }

  function resolveOptions(options?: DesignOptions | null): ResolvedOptions {
    var o: any = options || {}
    return {
      mode: pick(o.mode, MODES, DEFAULTS.mode),
      variant: normalizeVariant(o.variant),
      shadcnBaseColor: pick(o.shadcnBaseColor, SHADCN_BASE_COLORS, DEFAULTS.shadcnBaseColor),
      shadcnAccent: pick(o.shadcnAccent, SHADCN_ACCENTS, DEFAULTS.shadcnAccent),
      inkColor: pick(o.inkColor, INK_COLORS, DEFAULTS.inkColor),
      syncWithSystem: flag(o.syncWithSystem, DEFAULTS.syncWithSystem),
      persist: flag(o.persist, DEFAULTS.persist),
      storageKey: typeof o.storageKey === 'string' && o.storageKey.length > 0 ? o.storageKey : DEFAULTS.storageKey,
      darkClass: typeof o.darkClass === 'string' ? o.darkClass.trim() : '',
    }
  }

  function storageKeys(options: ResolvedOptions): string[] {
    var keys = [options.storageKey]
    for (var i = 0; i < STORAGE_KEYS.length; i++) {
      if (keys.indexOf(STORAGE_KEYS[i]) === -1) keys.push(STORAGE_KEYS[i])
    }
    return keys
  }

  function isRecord(value: unknown): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    for (var i = 0; i < FIELDS.length; i++) {
      if (has(value, FIELDS[i])) return true
    }
    return false
  }

  // First valid record wins; malformed records are skipped and never deleted.
  function readStoredTheme(storage: StorageReader | null | undefined, keys: string[]): unknown {
    if (!storage) return null
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = storage.getItem(keys[i])
        if (raw === null || raw === undefined) continue
        var parsed = JSON.parse(raw)
        if (isRecord(parsed)) return parsed
      } catch (error) {
        // A throwing or malformed entry counts as absent.
      }
    }
    return null
  }

  function resolveTheme(input: ResolveInput): DesignState {
    var o = resolveOptions(input.options)
    var stored: any = input.stored
    var mode = o.mode
    var variant = o.variant
    var shadcnBaseColor = o.shadcnBaseColor
    var shadcnAccent = o.shadcnAccent
    var inkColor = o.inkColor
    if (o.persist && isRecord(stored)) {
      mode = pick(stored.mode === undefined || stored.mode === null ? mode : stored.mode, MODES, DEFAULTS.mode)
      variant = normalizeVariant(stored.variant === undefined || stored.variant === null ? variant : stored.variant)
      // An absent palette field keeps the configured one; a present invalid one normalizes to the default.
      if (has(stored, 'shadcnBaseColor')) shadcnBaseColor = pick(stored.shadcnBaseColor, SHADCN_BASE_COLORS, DEFAULTS.shadcnBaseColor)
      if (has(stored, 'shadcnAccent')) shadcnAccent = pick(stored.shadcnAccent, SHADCN_ACCENTS, DEFAULTS.shadcnAccent)
      if (has(stored, 'inkColor')) inkColor = pick(stored.inkColor, INK_COLORS, DEFAULTS.inkColor)
    }
    var prefersDark = Boolean(input.prefersDark)
    return {
      mode: mode,
      scheme: mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode,
      prefersDark: prefersDark,
      variant: variant,
      shadcnBaseColor: shadcnBaseColor,
      shadcnAccent: shadcnAccent,
      inkColor: inkColor,
    }
  }

  function record(state: DesignState): Record<string, string> {
    return {
      mode: state.mode, variant: state.variant, shadcnBaseColor: state.shadcnBaseColor,
      shadcnAccent: state.shadcnAccent, inkColor: state.inkColor,
    }
  }

  function getStorage(win: any): Storage | null {
    try {
      return win && win.localStorage ? win.localStorage : null
    } catch (error) {
      return null
    }
  }

  function systemPrefersDark(win: any): boolean {
    try {
      return Boolean(win && win.matchMedia && win.matchMedia('(prefers-color-scheme: dark)').matches)
    } catch (error) {
      return false
    }
  }

  function readBoot(el: MarkerTarget | null | undefined): unknown {
    try {
      var raw = el ? el.getAttribute('data-ods-boot') : null
      var parsed = raw ? JSON.parse(raw) : null
      return isRecord(parsed) ? parsed : null
    } catch (error) {
      return null
    }
  }

  function setOrRemove(el: MarkerTarget, name: string, value: string | null): void {
    if (value === null) el.removeAttribute(name)
    else el.setAttribute(name, value)
  }

  function applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): void {
    el.setAttribute('data-ods-variant', state.variant)
    el.setAttribute('data-ods-scheme', state.scheme)
    setOrRemove(el, 'data-ods-shadcn-base-color', state.variant === 'shadcn' ? state.shadcnBaseColor : null)
    setOrRemove(el, 'data-ods-shadcn-accent', state.variant === 'shadcn' && state.shadcnAccent !== 'none' ? state.shadcnAccent : null)
    setOrRemove(el, 'data-ods-ink', state.variant === 'ink' ? state.inkColor : null)
    if (el.style) el.style.colorScheme = state.scheme
    if (darkClass && el.classList) el.classList.toggle(darkClass, state.scheme === 'dark')
  }

  function clearMarkers(el: MarkerTarget, applied: DesignState, darkClass: string): void {
    for (var i = 0; i < MARKERS.length; i++) el.removeAttribute(MARKERS[i])
    if (el.style && el.style.colorScheme === applied.scheme) {
      if (el.style.removeProperty) el.style.removeProperty('color-scheme')
      else el.style.colorScheme = ''
      if (el.getAttribute('style') === '') el.removeAttribute('style')
    }
    if (darkClass && el.classList && applied.scheme === 'dark') {
      el.classList.remove(darkClass)
      if (el.getAttribute('class') === '') el.removeAttribute('class')
    }
  }

  function readAttributeOptions(el: MarkerTarget): DesignOptions {
    var options: any = {}
    var map: Record<string, string> = {
      mode: 'data-ods-default-mode',
      variant: 'data-ods-default-variant',
      shadcnBaseColor: 'data-ods-default-shadcn-base-color',
      shadcnAccent: 'data-ods-default-shadcn-accent',
      inkColor: 'data-ods-default-ink-color',
      storageKey: 'data-ods-storage-key',
      darkClass: 'data-ods-dark-class',
      persist: 'data-ods-persist',
      syncWithSystem: 'data-ods-sync-with-system',
    }
    for (var key in map) {
      var value = el.getAttribute(map[key])
      if (value === null) continue
      options[key] = key === 'persist' || key === 'syncWithSystem' ? value !== 'false' : value
    }
    return options
  }

  function boot(options: DesignOptions | null, doc: { documentElement: MarkerTarget }, win: unknown): DesignState {
    var el = doc.documentElement
    var o = resolveOptions(options || readAttributeOptions(el))
    var stored = o.persist ? readStoredTheme(getStorage(win), storageKeys(o)) : null
    var state = resolveTheme({ stored: stored, prefersDark: systemPrefersDark(win), options: o })
    applyMarkers(el, state, o.darkClass)
    el.setAttribute('data-ods-boot', JSON.stringify(record(state)))
    return state
  }

  return {
    VARIANTS: VARIANTS, SHADCN_BASE_COLORS: SHADCN_BASE_COLORS, SHADCN_ACCENTS: SHADCN_ACCENTS, INK_COLORS: INK_COLORS,
    STORAGE_KEYS: STORAGE_KEYS, DEFAULTS: DEFAULTS,
    resolveOptions: resolveOptions, storageKeys: storageKeys, readStoredTheme: readStoredTheme, resolveTheme: resolveTheme,
    record: record, getStorage: getStorage, systemPrefersDark: systemPrefersDark, readBoot: readBoot,
    applyMarkers: applyMarkers, clearMarkers: clearMarkers, readAttributeOptions: readAttributeOptions, boot: boot,
  }
}
