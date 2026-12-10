import type {
  DesignOptions, DesignState, MarkerTarget, ResolvedOptions, ResolveInput, StorageReader,
} from './types.js'

/** Marker values one paint wrote or found: attribute → value (`null` = absent), dark class presence, inline color-scheme. */
export interface MarkerSnapshot {
  attrs: Record<string, string | null>
  cls: boolean | null
  colorScheme: string
}

export interface BootRecord {
  state: Record<string, string>
  options: Record<string, unknown>
  prior: MarkerSnapshot
  written: MarkerSnapshot
}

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
  patch(state: DesignState, patch: unknown, prefersDark: boolean): DesignState
  record(state: DesignState): Record<string, string>
  bootOptions(options: ResolvedOptions): Record<string, unknown>
  getStorage(win: unknown): Storage | null
  systemPrefersDark(win: unknown): boolean
  readBoot(el: MarkerTarget | null | undefined): BootRecord | null
  snapshot(el: MarkerTarget, darkClass: string): MarkerSnapshot
  applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): MarkerSnapshot
  restoreMarkers(el: MarkerTarget, prior: MarkerSnapshot, written: MarkerSnapshot, darkClass: string): void
  readAttributeOptions(el: MarkerTarget): DesignOptions
  boot(options: DesignOptions | null, doc: { documentElement: MarkerTarget }, win: unknown): DesignState
}

// Self-contained on purpose: the build serializes this function into the head bootstrap.
export function createOdsKernel(): OdsKernel {
  var MODES = ['light', 'dark', 'system']
  var VARIANTS = ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass']
  var ALIASES: Record<string, string> = { fluent: 'win', studio: 'win', air: 'win', feather: 'ink', mobile: 'one', terminal: 'term' }
  var SHADCN_BASE_COLORS = ['neutral', 'gray', 'zinc', 'stone', 'slate']
  var SHADCN_ACCENTS = ['none', 'blue']
  var INK_COLORS = ['charcoal', 'black', 'navy']
  var STORAGE_KEYS = ['ods.theme', 'osmova.ds.theme', 'bastvi.quasar-design-system.theme']
  var MARKERS = ['data-ods-variant', 'data-ods-scheme', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent', 'data-ods-ink']
  var BOOT_OPTIONS = ['mode', 'variant', 'shadcnBaseColor', 'shadcnAccent', 'inkColor', 'persist', 'storageKey', 'darkClass']
  var DEFAULTS: ResolvedOptions = {
    mode: 'system', variant: 'default', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal',
    syncWithSystem: true, persist: true, storageKey: STORAGE_KEYS[0], darkClass: '',
  }

  function has(target: any, key: string): boolean {
    return Object.prototype.hasOwnProperty.call(target, key)
  }

  function inList(value: unknown, list: string[]): boolean {
    return typeof value === 'string' && list.indexOf(value) !== -1
  }

  function pick(value: unknown, list: string[], fallback: string): any {
    return inList(value, list) ? value : fallback
  }

  function normalizeVariant(value: unknown): string {
    if (typeof value === 'string' && has(ALIASES, value)) return ALIASES[value]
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

  // Valid = a plain object with at least one known field holding a valid value.
  function isValidRecord(value: any): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    return inList(value.mode, MODES)
      || (typeof value.variant === 'string' && value.variant.length > 0)
      || inList(value.shadcnBaseColor, SHADCN_BASE_COLORS)
      || inList(value.shadcnAccent, SHADCN_ACCENTS)
      || inList(value.inkColor, INK_COLORS)
  }

  // First valid record wins; others, malformed ones included, are skipped and never deleted.
  function readStoredTheme(storage: StorageReader | null | undefined, keys: string[]): unknown {
    if (!storage) return null
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = storage.getItem(keys[i])
        if (raw === null || raw === undefined) continue
        var parsed = JSON.parse(raw)
        if (isValidRecord(parsed)) return parsed
      } catch (error) {
        // A throwing or unparsable entry counts as absent.
      }
    }
    return null
  }

  function build(fields: any, prefersDark: boolean): DesignState {
    var dark = Boolean(prefersDark)
    return {
      mode: fields.mode,
      scheme: fields.mode === 'system' ? (dark ? 'dark' : 'light') : fields.mode,
      prefersDark: dark,
      variant: fields.variant,
      shadcnBaseColor: fields.shadcnBaseColor,
      shadcnAccent: fields.shadcnAccent,
      inkColor: fields.inkColor,
    }
  }

  // Absent fields keep the base; present invalid ones normalize to the default (0.12 semantics).
  function merge(base: any, source: any): any {
    if (!source || typeof source !== 'object') return base
    return {
      mode: pick(source.mode === undefined || source.mode === null ? base.mode : source.mode, MODES, DEFAULTS.mode),
      variant: normalizeVariant(source.variant === undefined || source.variant === null ? base.variant : source.variant),
      shadcnBaseColor: has(source, 'shadcnBaseColor') ? pick(source.shadcnBaseColor, SHADCN_BASE_COLORS, DEFAULTS.shadcnBaseColor) : base.shadcnBaseColor,
      shadcnAccent: has(source, 'shadcnAccent') ? pick(source.shadcnAccent, SHADCN_ACCENTS, DEFAULTS.shadcnAccent) : base.shadcnAccent,
      inkColor: has(source, 'inkColor') ? pick(source.inkColor, INK_COLORS, DEFAULTS.inkColor) : base.inkColor,
    }
  }

  function resolveTheme(input: ResolveInput): DesignState {
    var o = resolveOptions(input.options)
    var fields = o.persist && isValidRecord(input.stored) ? merge(o, input.stored) : o
    return build(fields, input.prefersDark)
  }

  function patch(state: DesignState, value: unknown, prefersDark: boolean): DesignState {
    return build(merge(state, value), prefersDark)
  }

  function record(state: DesignState): Record<string, string> {
    return {
      mode: state.mode, variant: state.variant, shadcnBaseColor: state.shadcnBaseColor,
      shadcnAccent: state.shadcnAccent, inkColor: state.inkColor,
    }
  }

  function bootOptions(options: ResolvedOptions): Record<string, unknown> {
    var out: any = {}
    for (var i = 0; i < BOOT_OPTIONS.length; i++) out[BOOT_OPTIONS[i]] = (options as any)[BOOT_OPTIONS[i]]
    return out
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

  function readBoot(el: MarkerTarget | null | undefined): BootRecord | null {
    try {
      var raw = el ? el.getAttribute('data-ods-boot') : null
      var parsed = raw ? JSON.parse(raw) : null
      return parsed && isValidRecord(parsed.state) && parsed.options && parsed.prior && parsed.written ? parsed : null
    } catch (error) {
      return null
    }
  }

  function hasClass(el: MarkerTarget, name: string): boolean {
    return Boolean(el.classList && el.classList.contains(name))
  }

  function snapshot(el: MarkerTarget, darkClass: string): MarkerSnapshot {
    var attrs: Record<string, string | null> = {}
    for (var i = 0; i < MARKERS.length; i++) attrs[MARKERS[i]] = el.getAttribute(MARKERS[i])
    return { attrs: attrs, cls: darkClass ? hasClass(el, darkClass) : null, colorScheme: el.style && el.style.colorScheme ? el.style.colorScheme : '' }
  }

  function setOrRemove(el: MarkerTarget, name: string, value: string | null): void {
    if (value === null) el.removeAttribute(name)
    else el.setAttribute(name, value)
  }

  function setClass(el: MarkerTarget, name: string, on: boolean): void {
    if (!el.classList) return
    el.classList.toggle(name, on)
    if (!on && el.getAttribute('class') === '') el.removeAttribute('class')
  }

  function setColorScheme(el: MarkerTarget, value: string): void {
    if (!el.style) return
    if (value) {
      el.style.colorScheme = value
      return
    }
    if (el.style.removeProperty) el.style.removeProperty('color-scheme')
    else el.style.colorScheme = ''
    if (el.getAttribute('style') === '') el.removeAttribute('style')
  }

  function applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): MarkerSnapshot {
    var attrs: Record<string, string | null> = {
      'data-ods-variant': state.variant,
      'data-ods-scheme': state.scheme,
      'data-ods-shadcn-base-color': state.variant === 'shadcn' ? state.shadcnBaseColor : null,
      'data-ods-shadcn-accent': state.variant === 'shadcn' && state.shadcnAccent !== 'none' ? state.shadcnAccent : null,
      'data-ods-ink': state.variant === 'ink' ? state.inkColor : null,
    }
    for (var name in attrs) setOrRemove(el, name, attrs[name])
    setColorScheme(el, state.scheme)
    var dark = state.scheme === 'dark'
    if (darkClass) setClass(el, darkClass, dark)
    return { attrs: attrs, cls: darkClass ? dark : null, colorScheme: state.scheme }
  }

  // Restores prior values only where the element still holds what the runtime wrote.
  function restoreMarkers(el: MarkerTarget, prior: MarkerSnapshot, written: MarkerSnapshot, darkClass: string): void {
    for (var name in written.attrs) {
      if (el.getAttribute(name) === written.attrs[name]) setOrRemove(el, name, has(prior.attrs, name) ? prior.attrs[name] : null)
    }
    if (el.style && (el.style.colorScheme || '') === written.colorScheme) setColorScheme(el, prior.colorScheme)
    if (darkClass && written.cls !== null && hasClass(el, darkClass) === written.cls) setClass(el, darkClass, Boolean(prior.cls))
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
    var prior = snapshot(el, o.darkClass)
    var written = applyMarkers(el, state, o.darkClass)
    el.setAttribute('data-ods-boot', JSON.stringify({ state: record(state), options: bootOptions(o), prior: prior, written: written }))
    return state
  }

  return {
    VARIANTS: VARIANTS, SHADCN_BASE_COLORS: SHADCN_BASE_COLORS, SHADCN_ACCENTS: SHADCN_ACCENTS, INK_COLORS: INK_COLORS,
    STORAGE_KEYS: STORAGE_KEYS, DEFAULTS: DEFAULTS,
    resolveOptions: resolveOptions, storageKeys: storageKeys, readStoredTheme: readStoredTheme, resolveTheme: resolveTheme,
    patch: patch, record: record, bootOptions: bootOptions, getStorage: getStorage, systemPrefersDark: systemPrefersDark,
    readBoot: readBoot, snapshot: snapshot, applyMarkers: applyMarkers, restoreMarkers: restoreMarkers,
    readAttributeOptions: readAttributeOptions, boot: boot,
  }
}
