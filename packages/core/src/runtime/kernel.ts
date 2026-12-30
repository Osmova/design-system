import type {
  DesignOptions, DesignState, MarkerTarget, ResolvedOptions, ResolveInput, StorageReader,
} from './types.js'

/** An element's markers: attributes (`null` = absent), dark class, inline color-scheme. */
export interface MarkerSnapshot {
  attrs: Record<string, string | null>
  cls: boolean | null
  scheme: string
  priority?: string
  classAttr?: boolean
  styleAttr?: boolean
}

/** `data-ods-boot`: the bootstrap's teardown baseline and what it wrote. */
interface BootRecord {
  darkClass: string
  prior: MarkerSnapshot
  written: MarkerSnapshot
}

export interface OdsKernel {
  VARIANTS: readonly string[]
  SHADCN_BASE_COLORS: readonly string[]
  SHADCN_ACCENTS: readonly string[]
  INK_COLORS: readonly string[]
  ZEN_PALETTES: readonly string[]
  STORAGE_KEYS: readonly string[]
  DEFAULTS: ResolvedOptions
  resolveOptions(options?: DesignOptions | null): ResolvedOptions
  storageKeys(options: ResolvedOptions): string[]
  readStoredTheme(storage: StorageReader | null | undefined, keys: string[]): unknown
  resolveTheme(input: ResolveInput): DesignState
  patch(state: DesignState, patch: unknown, prefersDark: boolean): DesignState
  record(state: DesignState): Record<string, string>
  getStorage(win: unknown): Storage | null
  systemPrefersDark(win: unknown): boolean
  snapshot(el: MarkerTarget, darkClass: string): MarkerSnapshot
  baseline(el: MarkerTarget, darkClass: string): { prior: MarkerSnapshot, adopted: string | null }
  applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): MarkerSnapshot
  restoreMarkers(el: MarkerTarget, prior: MarkerSnapshot, wrote: MarkerSnapshot, darkClass: string): void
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
  var ZEN_PALETTES = ['calm']
  var STORAGE_KEYS = ['ods.theme', 'osmova.ds.theme', 'bastvi.quasar-design-system.theme']
  var MARKERS = ['data-ods-variant', 'data-ods-scheme', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent', 'data-ods-ink', 'data-ods-zen-palette']
  var DEFAULTS: ResolvedOptions = {
    mode: 'system', variant: 'default', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm',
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
      zenPalette: pick(o.zenPalette, ZEN_PALETTES, DEFAULTS.zenPalette),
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

  function isValidRecord(value: any): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    return inList(value.mode, MODES)
      || (typeof value.variant === 'string' && value.variant.length > 0)
      || inList(value.shadcnBaseColor, SHADCN_BASE_COLORS)
      || inList(value.shadcnAccent, SHADCN_ACCENTS)
      || inList(value.inkColor, INK_COLORS)
      || inList(value.zenPalette, ZEN_PALETTES)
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
      zenPalette: fields.zenPalette,
    }
  }

  // Absent fields keep the base; present invalid ones normalize to the default.
  function choice(base: any, source: any, key: string, list: string[]): any {
    return has(source, key) ? pick(source[key], list, (DEFAULTS as any)[key]) : base[key]
  }

  function merge(base: any, source: any): any {
    if (!source || typeof source !== 'object') return base
    return {
      mode: pick(source.mode === undefined || source.mode === null ? base.mode : source.mode, MODES, DEFAULTS.mode),
      variant: normalizeVariant(source.variant === undefined || source.variant === null ? base.variant : source.variant),
      shadcnBaseColor: choice(base, source, 'shadcnBaseColor', SHADCN_BASE_COLORS),
      shadcnAccent: choice(base, source, 'shadcnAccent', SHADCN_ACCENTS),
      inkColor: choice(base, source, 'inkColor', INK_COLORS),
      zenPalette: choice(base, source, 'zenPalette', ZEN_PALETTES),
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
      shadcnAccent: state.shadcnAccent, inkColor: state.inkColor, zenPalette: state.zenPalette,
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

  function isSnapshot(value: any, full: boolean): boolean {
    if (!value || typeof value !== 'object' || !value.attrs || typeof value.attrs !== 'object') return false
    for (var i = 0; i < MARKERS.length; i++) {
      var v = value.attrs[MARKERS[i]]
      if (v !== null && typeof v !== 'string') return false
    }
    if (value.cls !== null && typeof value.cls !== 'boolean') return false
    if (typeof value.scheme !== 'string') return false
    return !full || (typeof value.priority === 'string' && typeof value.classAttr === 'boolean' && typeof value.styleAttr === 'boolean')
  }

  function readBoot(el: MarkerTarget | null | undefined): BootRecord | null {
    try {
      var raw = el ? el.getAttribute('data-ods-boot') : null
      var parsed = raw ? JSON.parse(raw) : null
      var valid = parsed && typeof parsed === 'object' && typeof parsed.darkClass === 'string'
        && isSnapshot(parsed.prior, true) && isSnapshot(parsed.written, false)
      return valid ? parsed : null
    } catch (error) {
      return null
    }
  }

  function hasClass(el: MarkerTarget, name: string): boolean {
    if (el.classList && el.classList.contains) return el.classList.contains(name)
    var value = el.getAttribute('class')
    return value ? (' ' + value.replace(/\s+/g, ' ') + ' ').indexOf(' ' + name + ' ') !== -1 : false
  }

  function getScheme(el: MarkerTarget): string {
    if (!el.style) return ''
    return (el.style.getPropertyValue ? el.style.getPropertyValue('color-scheme') : el.style.colorScheme) || ''
  }

  function snapshot(el: MarkerTarget, darkClass: string): MarkerSnapshot {
    var attrs: Record<string, string | null> = {}
    for (var i = 0; i < MARKERS.length; i++) attrs[MARKERS[i]] = el.getAttribute(MARKERS[i])
    return {
      attrs: attrs,
      cls: darkClass ? hasClass(el, darkClass) : null,
      scheme: getScheme(el),
      priority: el.style && el.style.getPropertyPriority ? el.style.getPropertyPriority('color-scheme') : '',
      classAttr: el.getAttribute('class') !== null,
      styleAttr: el.getAttribute('style') !== null,
    }
  }

  function written(el: MarkerTarget, darkClass: string): MarkerSnapshot {
    var shot = snapshot(el, darkClass)
    return { attrs: shot.attrs, cls: shot.cls, scheme: shot.scheme, classAttr: shot.classAttr }
  }

  function setOrRemove(el: MarkerTarget, name: string, value: string | null): void {
    if (el.getAttribute(name) === value) return
    if (value === null) el.removeAttribute(name)
    else el.setAttribute(name, value)
  }

  function setClass(el: MarkerTarget, name: string, on: boolean, keepEmpty: boolean): void {
    if (!el.classList) return
    // Without contains() presence is unknown, so always write (toggle/remove are idempotent).
    if (!(el.classList.contains && el.classList.contains(name) === on)) {
      if (on) el.classList.toggle(name, true)
      else el.classList.remove(name)
    }
    if (!keepEmpty && el.getAttribute('class') === '') el.removeAttribute('class')
  }

  function setScheme(el: MarkerTarget, value: string, priority: string, keepEmpty: boolean): void {
    if (!el.style) return
    var current = el.style.getPropertyPriority ? el.style.getPropertyPriority('color-scheme') : ''
    if (getScheme(el) === value && current === priority) return
    if (value) {
      if (el.style.setProperty) el.style.setProperty('color-scheme', value, priority)
      else el.style.colorScheme = value
      return
    }
    if (el.style.removeProperty) el.style.removeProperty('color-scheme')
    else el.style.colorScheme = ''
    if (!keepEmpty && el.getAttribute('style') === '') el.removeAttribute('style')
  }

  // Writes only what differs, so a matching bootstrap handoff causes no mutation.
  function applyMarkers(el: MarkerTarget, state: DesignState, darkClass: string): MarkerSnapshot {
    var attrs: Record<string, string | null> = {
      'data-ods-variant': state.variant,
      'data-ods-scheme': state.scheme,
      'data-ods-shadcn-base-color': state.variant === 'shadcn' ? state.shadcnBaseColor : null,
      'data-ods-shadcn-accent': state.variant === 'shadcn' && state.shadcnAccent !== 'none' ? state.shadcnAccent : null,
      'data-ods-ink': state.variant === 'ink' ? state.inkColor : null,
      'data-ods-zen-palette': state.variant === 'zen' ? state.zenPalette : null,
    }
    for (var name in attrs) setOrRemove(el, name, attrs[name])
    setScheme(el, state.scheme, '', true)
    if (darkClass) setClass(el, darkClass, state.scheme === 'dark', true)
    return written(el, darkClass)
  }

  // Restores the baseline only where the element still holds what the runtime wrote.
  function restoreMarkers(el: MarkerTarget, prior: MarkerSnapshot, wrote: MarkerSnapshot, darkClass: string): void {
    for (var name in wrote.attrs) {
      if (el.getAttribute(name) === wrote.attrs[name]) setOrRemove(el, name, has(prior.attrs, name) ? prior.attrs[name] : null)
    }
    var priority = el.style && el.style.getPropertyPriority ? el.style.getPropertyPriority('color-scheme') : ''
    if (getScheme(el) === wrote.scheme && priority === '') setScheme(el, prior.scheme, prior.priority || '', Boolean(prior.styleAttr))
    // An empty class attribute absent after the last paint is the app's, not the runtime's.
    if (darkClass && wrote.cls !== null && hasClass(el, darkClass) === wrote.cls) setClass(el, darkClass, Boolean(prior.cls), Boolean(prior.classAttr) || wrote.classAttr === false)
  }

  // Per marker: boot's prior where the page still holds what boot wrote, else the live value.
  function baseline(el: MarkerTarget, darkClass: string): { prior: MarkerSnapshot, adopted: string | null } {
    var current = snapshot(el, darkClass)
    var record = readBoot(el)
    if (!record) return { prior: current, adopted: null }
    var prior = record.prior
    var live = written(el, record.darkClass)
    for (var i = 0; i < MARKERS.length; i++) {
      var name = MARKERS[i]
      if (live.attrs[name] === record.written.attrs[name]) current.attrs[name] = prior.attrs[name]
    }
    if (live.scheme === record.written.scheme && current.priority === '') {
      current.scheme = prior.scheme
      current.priority = prior.priority
      current.styleAttr = prior.styleAttr
    }
    if (record.darkClass && live.cls === record.written.cls) {
      if (record.darkClass === darkClass) {
        current.cls = prior.cls
        current.classAttr = prior.classAttr
      } else {
        setClass(el, record.darkClass, Boolean(prior.cls), Boolean(prior.classAttr))
        if (darkClass) current.cls = hasClass(el, darkClass)
        current.classAttr = el.getAttribute('class') !== null
      }
    }
    return { prior: current, adopted: el.getAttribute('data-ods-boot') }
  }

  function readAttributeOptions(el: MarkerTarget): DesignOptions {
    var options: any = {}
    var map: Record<string, string> = {
      mode: 'data-ods-default-mode',
      variant: 'data-ods-default-variant',
      shadcnBaseColor: 'data-ods-default-shadcn-base-color',
      shadcnAccent: 'data-ods-default-shadcn-accent',
      inkColor: 'data-ods-default-ink-color',
      zenPalette: 'data-ods-default-zen-palette',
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
    var prior = baseline(el, o.darkClass).prior
    var wrote = applyMarkers(el, state, o.darkClass)
    el.setAttribute('data-ods-boot', JSON.stringify({ darkClass: o.darkClass, prior: prior, written: wrote }))
    return state
  }

  return {
    VARIANTS: VARIANTS, SHADCN_BASE_COLORS: SHADCN_BASE_COLORS, SHADCN_ACCENTS: SHADCN_ACCENTS, INK_COLORS: INK_COLORS,
    ZEN_PALETTES: ZEN_PALETTES,
    STORAGE_KEYS: STORAGE_KEYS, DEFAULTS: DEFAULTS,
    resolveOptions: resolveOptions, storageKeys: storageKeys, readStoredTheme: readStoredTheme, resolveTheme: resolveTheme,
    patch: patch, record: record, getStorage: getStorage, systemPrefersDark: systemPrefersDark,
    snapshot: snapshot, baseline: baseline, applyMarkers: applyMarkers, restoreMarkers: restoreMarkers, boot: boot,
  }
}
