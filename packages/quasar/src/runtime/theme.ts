import {
  computed,
  getCurrentInstance,
  inject,
  reactive,
  readonly,
  type App,
  type ComputedRef,
} from 'vue'

import {
  createDesignController,
  readStoredTheme,
  resolveOptions,
  STORAGE_KEYS,
  type DesignPatch,
} from '@osmova/design-system'

import {
  DESIGN_SYSTEM_VARIANTS,
  isBuiltInDesignSystemVariantName,
  type DesignSystemVariant,
  type DesignSystemVariantName,
  type InkColor,
  type QuasarDesignTheme,
  type ShadcnAccentColor,
  type ShadcnBaseColor,
  type ZenPalette,
} from '../themes/index.js'

export type DesignSystemMode = 'light' | 'dark' | 'system'
export type DesignSystemResolvedMode = 'light' | 'dark'

export interface DesignSystemOptions {
  enabled?: boolean
  mode?: DesignSystemMode
  variant?: DesignSystemVariantName
  shadcnBaseColor?: ShadcnBaseColor
  shadcnAccent?: ShadcnAccentColor
  inkColor?: InkColor
  zenPalette?: ZenPalette
  syncWithSystem?: boolean
  persist?: boolean
  storageKey?: string
  /**
   * Additional class toggled on the target alongside the package scope class
   * `.ods-ui`. This does NOT replace the scope class the CSS is compiled
   * against; set it only when you need an extra hook class.
   */
  rootClass?: string
  target?: HTMLElement | null
  /**
   * Vars-only themes registered by an external project. Their variants are
   * merged into the runtime variant registry so their cssClass is toggled and
   * cleaned up like a built-in.
   */
  themes?: Record<string, QuasarDesignTheme>
  /** Vars-only variants registered by an external project. */
  variants?: Record<string, DesignSystemVariant>
  /**
   * Quasar icon-set object to apply on initialization.
   * The recommended way to set the icon-set is via Quasar's own plugin:
   *   app.use(Quasar, { iconSet: odsIconSet })
   * Supply this option only when you need `configureDesignSystem` to apply it
   * after Quasar is already mounted (e.g. runtime switching). Requires Quasar
   * to be present on the app instance; silently ignored otherwise.
   * With `iconSets`, it is the fallback for variants the map does not cover.
   */
  iconSet?: object
  /**
   * Per-variant Quasar icon sets (`default` is the Osmova key, not a catch-all), resolved as
   * `iconSets[variant] ?? iconSet ?? installed set`. Client-only, applied after the root mounts;
   * one switching controller per Quasar instance.
   */
  iconSets?: Partial<Record<DesignSystemVariantName, QuasarIconSetLike>>
}

export interface DesignSystemState {
  enabled: boolean
  initialized: boolean
  mode: DesignSystemMode
  resolvedMode: DesignSystemResolvedMode
  isDark: boolean
  prefersDark: boolean
  variant: DesignSystemVariantName
  shadcnBaseColor: ShadcnBaseColor
  shadcnAccent: ShadcnAccentColor
  inkColor: InkColor
  zenPalette: ZenPalette
  syncWithSystem: boolean
  persist: boolean
  storageKey: string
  rootClass: string
}

export interface DesignSystemController {
  state: Readonly<DesignSystemState>
  mode: ComputedRef<DesignSystemMode>
  resolvedMode: ComputedRef<DesignSystemResolvedMode>
  isDark: ComputedRef<boolean>
  variant: ComputedRef<DesignSystemVariantName>
  shadcnBaseColor: ComputedRef<ShadcnBaseColor>
  shadcnAccent: ComputedRef<ShadcnAccentColor>
  inkColor: ComputedRef<InkColor>
  zenPalette: ComputedRef<ZenPalette>
  initialize: () => void
  destroy: () => void
  setMode: (mode: DesignSystemMode) => DesignSystemMode
  setLight: () => DesignSystemMode
  setDark: () => DesignSystemMode
  setSystem: () => DesignSystemMode
  toggleMode: () => DesignSystemMode
  setVariant: (variant: DesignSystemVariantName) => DesignSystemVariantName
  setShadcnBaseColor: (color: ShadcnBaseColor) => ShadcnBaseColor
  setShadcnAccent: (accent: ShadcnAccentColor) => ShadcnAccentColor
  setInkColor: (color: InkColor) => InkColor
  setZenPalette: (palette: ZenPalette) => ZenPalette
}

interface QuasarDarkLike {
  set?: (value: boolean) => void
}

export interface QuasarIconSetLike {
  [key: string]: unknown
}

interface QuasarLike {
  dark?: QuasarDarkLike
  iconSet?: QuasarIconSetLike
}

interface IconSetOwner {
  previous?: IconSetOwner
  released: boolean
}

interface IconSetSwitcher {
  claim: () => void
  activate: (variant: DesignSystemVariantName) => void
  applyVariant: (variant: DesignSystemVariantName) => void
  onRelease: (restore: () => void) => void
  release: () => void
}

export const DESIGN_SYSTEM_THEME_KEY = Symbol('osmova-design-system')

export const DEFAULT_DESIGN_SYSTEM_OPTIONS: Required<
  Omit<DesignSystemOptions, 'target' | 'iconSet' | 'iconSets' | 'themes' | 'variants'>
> = {
  enabled: true,
  mode: 'system',
  variant: 'default',
  shadcnBaseColor: 'neutral',
  shadcnAccent: 'none',
  inkColor: 'charcoal',
  zenPalette: 'calm',
  syncWithSystem: true,
  persist: true,
  storageKey: 'osmova.ds.theme',
  rootClass: 'ods-ui',
}

// The core and 0.12 keys: the facade reads them but never deletes them, even when configured.
const KEPT_STORAGE_KEYS: readonly string[] = STORAGE_KEYS.filter((key) => key !== DEFAULT_DESIGN_SYSTEM_OPTIONS.storageKey)
const THEME_MODES: DesignSystemMode[] = ['light', 'dark', 'system']
const DESIGN_SYSTEM_SCOPE_CLASS = 'ods-ui'
const LEGACY_VARIANT_CLASSES = [
  'ods-variant-fluent',
  'ods-variant-air',
  'ods-variant-feather',
  'ods-variant-mobile',
  'ods-variant-terminal',
]
let fallbackController: DesignSystemController | null = null

// Quasar's client icon set is module-shared: only its latest switcher may restore it.
const iconSetOwners = new WeakMap<QuasarIconSetLike, IconSetOwner>()
const iconSwitchers = new WeakMap<DesignSystemController, IconSetSwitcher>()

export function configureDesignSystem(app: App, options: DesignSystemOptions = {}): DesignSystemController {
  const q = app.config.globalProperties?.$q as unknown as QuasarLike | undefined
  const controller = createDesignSystemController(options, q)

  app.provide(DESIGN_SYSTEM_THEME_KEY, controller)
  app.config.globalProperties.$designSystem = controller
  controller.initialize()
  fallbackController = controller

  const icons = iconSwitchers.get(controller)
  if (icons) {
    icons.claim()
    if (typeof app.mount === 'function' && isRootMounted(app) === false) {
      deferIconSwitchingToMount(app, controller, icons)
    } else {
      icons.activate(controller.variant.value)
    }
  } else if (options.iconSet && q?.iconSet) {
    Object.assign(q.iconSet, options.iconSet)
  }

  return controller
}

// One-shot `mount` wrapper: applies the latest variant's set once mount/hydration returns.
function deferIconSwitchingToMount(app: App, controller: DesignSystemController, icons: IconSetSwitcher): void {
  const originalMount = app.mount
  let installed = true

  function restore() {
    if (installed && app.mount === wrapper) {
      app.mount = originalMount
    }
    installed = false
  }

  function wrapper(this: App, ...args: Parameters<App['mount']>) {
    restore()
    const result = originalMount.apply(this, args)
    icons.activate(controller.variant.value)
    return result
  }

  app.mount = wrapper
  icons.onRelease(restore)
}

function isRootMounted(app: App): boolean {
  // Vue internals, set only by `mount`; absent flags defer to the mount wrapper.
  const mounted = app as unknown as { _instance?: unknown; _container?: unknown }
  return mounted._instance != null || mounted._container != null
}

export function useDesignSystem(): DesignSystemController {
  const injected = inject<DesignSystemController | null>(DESIGN_SYSTEM_THEME_KEY, null)
  if (injected) {
    return injected
  }

  if (fallbackController) {
    return fallbackController
  }

  const instance = getCurrentInstance()
  const q = (instance?.proxy as unknown as { $q?: QuasarLike } | undefined)?.$q
  const controller = createDesignSystemController({ enabled: false }, q)
  controller.initialize()
  fallbackController = controller
  return controller
}

export function getDesignSystemController(): DesignSystemController | null {
  return fallbackController
}

export function createDesignSystemController(
  options: DesignSystemOptions = {},
  q?: QuasarLike,
): DesignSystemController {
  const target = options.target === undefined ? getDefaultTarget() : options.target
  const icons = createIconSetSwitcher(q, options)

  const variantRegistry: Record<string, DesignSystemVariant> = { ...DESIGN_SYSTEM_VARIANTS }
  if (options.themes) {
    Object.values(options.themes).forEach((theme) => Object.assign(variantRegistry, theme.variants))
  }
  if (options.variants) {
    Object.assign(variantRegistry, options.variants)
  }

  const initial = resolveOptions(options)
  const state = reactive<DesignSystemState>({
    enabled: options.enabled ?? DEFAULT_DESIGN_SYSTEM_OPTIONS.enabled,
    initialized: false,
    mode: initial.mode,
    resolvedMode: 'light',
    isDark: false,
    prefersDark: false,
    variant: initial.variant,
    shadcnBaseColor: initial.shadcnBaseColor,
    shadcnAccent: initial.shadcnAccent,
    inkColor: initial.inkColor,
    zenPalette: initial.zenPalette,
    syncWithSystem: options.syncWithSystem ?? DEFAULT_DESIGN_SYSTEM_OPTIONS.syncWithSystem,
    persist: options.persist ?? DEFAULT_DESIGN_SYSTEM_OPTIONS.persist,
    storageKey: options.storageKey ?? DEFAULT_DESIGN_SYSTEM_OPTIONS.storageKey,
    rootClass: options.rootClass ?? DEFAULT_DESIGN_SYSTEM_OPTIONS.rootClass,
  })

  // Core owns state and system sync; the facade owns storage, Quasar and the DOM.
  const core = createDesignController({ ...selection(state), syncWithSystem: state.syncWithSystem, persist: false, target: null })
  const checkedVariants = new Set<string>()
  let quiet = false

  core.subscribe((next) => {
    state.mode = next.mode
    state.variant = next.variant
    state.shadcnBaseColor = next.shadcnBaseColor
    state.shadcnAccent = next.shadcnAccent
    state.inkColor = next.inkColor
    state.zenPalette = next.zenPalette
    state.prefersDark = next.prefersDark
    state.resolvedMode = next.scheme
    state.isDark = next.scheme === 'dark'
    if (!quiet) {
      applyState()
    }
  })

  const applyState = () => {
    q?.dark?.set?.(state.isDark)
    icons?.applyVariant(state.variant)

    if (!target) {
      return
    }

    target.dataset.odsMode = state.mode
    target.dataset.odsResolved = state.resolvedMode
    target.dataset.odsVariant = state.variant
    if (state.variant === 'shadcn') {
      target.dataset.odsShadcnBaseColor = state.shadcnBaseColor
    } else {
      delete target.dataset.odsShadcnBaseColor
    }
    if (state.variant === 'shadcn' && state.shadcnAccent !== 'none') {
      target.dataset.odsShadcnAccent = state.shadcnAccent
    } else {
      delete target.dataset.odsShadcnAccent
    }
    if (state.variant === 'ink') {
      target.dataset.odsInk = state.inkColor
    } else {
      delete target.dataset.odsInk
    }
    if (state.variant === 'zen') {
      target.dataset.odsZenPalette = state.zenPalette
    } else {
      delete target.dataset.odsZenPalette
    }
    target.classList.toggle('ods-theme-light', !state.isDark)
    target.classList.toggle('ods-theme-dark', state.isDark)
    target.classList.toggle(DESIGN_SYSTEM_SCOPE_CLASS, state.enabled)
    if (state.rootClass !== DESIGN_SYSTEM_SCOPE_CLASS) {
      target.classList.toggle(state.rootClass, state.enabled)
    }

    LEGACY_VARIANT_CLASSES.forEach((cssClass) => target.classList.remove(cssClass))
    Object.values(variantRegistry).forEach((variant) => {
      target.classList.toggle(variant.cssClass, variant.name === state.variant)
    })

    if (state.enabled && !checkedVariants.has(state.variant)) {
      checkedVariants.add(state.variant)
      warnIfVariantCssMissing(target, state.variant)
    }
  }

  // Applies a patch through the core, then persists and paints once, in the 0.12 order.
  const update = (patch: DesignPatch) => {
    quiet = true
    try {
      core.set(patch)
    } finally {
      quiet = false
    }
    saveState()
    applyState()
  }

  // The active key reads as in 0.12; an unreadable record is dropped unless the key is the core
  // or 0.12 key. Without a record, the other known keys are read in core order and never deleted.
  const removeUnreadable = (storage: Storage | null) => {
    if (!KEPT_STORAGE_KEYS.includes(state.storageKey)) {
      storage?.removeItem(state.storageKey)
    }
  }

  const loadStoredState = (): unknown => {
    if (!state.persist || typeof window === 'undefined') {
      return null
    }

    let storage: Storage | null = null
    try {
      storage = window.localStorage
      const raw = storage.getItem(state.storageKey)
      const stored: unknown = raw ? JSON.parse(raw) : null
      if (stored !== null) {
        return stored
      }
      if (raw) {
        removeUnreadable(storage)
      }
    } catch {
      try {
        removeUnreadable(storage)
      } catch {
        // Storage can be unavailable even when a window exists.
      }
    }

    return readStoredTheme(storage, STORAGE_KEYS.filter((key) => key !== state.storageKey))
  }

  const saveState = () => {
    if (!state.persist || typeof window === 'undefined') {
      return
    }

    try {
      window.localStorage.setItem(state.storageKey, JSON.stringify({
        mode: state.mode, variant: state.variant, shadcnBaseColor: state.shadcnBaseColor,
        shadcnAccent: state.shadcnAccent, inkColor: state.inkColor, zenPalette: state.zenPalette,
      }))
    } catch {
      // Persistence is best effort; theme switching must still work.
    }
  }

  const setMode = (mode: DesignSystemMode): DesignSystemMode => {
    update({ mode: resolveOptions({ mode }).mode })
    return state.mode
  }

  const setVariant = (variant: DesignSystemVariantName): DesignSystemVariantName => {
    update({ variant: resolveOptions({ variant }).variant })
    return state.variant
  }

  const initialize = () => {
    if (state.initialized) {
      return
    }

    // start() resolves from the creation options and the system, and its update reaches the
    // state synchronously; restore the selection taken before it.
    const current = selection(state)
    quiet = true
    try {
      core.start()
      core.set(current)
      const stored = loadStoredState()
      if (stored !== null) {
        core.set(stored as DesignPatch)
      }
    } finally {
      quiet = false
    }
    applyState()
    state.initialized = true
  }

  const destroy = () => {
    icons?.release()
    core.destroy()
    if (target) {
      target.classList.remove(DESIGN_SYSTEM_SCOPE_CLASS, state.rootClass, 'ods-theme-light', 'ods-theme-dark')
      target.classList.remove(...LEGACY_VARIANT_CLASSES)
      Object.values(variantRegistry).forEach((variant) => target.classList.remove(variant.cssClass))
      delete target.dataset.odsMode
      delete target.dataset.odsResolved
      delete target.dataset.odsVariant
      delete target.dataset.odsShadcnBaseColor
      delete target.dataset.odsShadcnAccent
      delete target.dataset.odsInk
      delete target.dataset.odsZenPalette
    }
    state.initialized = false
  }

  const controller: DesignSystemController = {
    state: readonly(state) as Readonly<DesignSystemState>,
    mode: computed(() => state.mode),
    resolvedMode: computed(() => state.resolvedMode),
    isDark: computed(() => state.isDark),
    variant: computed(() => state.variant),
    shadcnBaseColor: computed(() => state.shadcnBaseColor),
    shadcnAccent: computed(() => state.shadcnAccent),
    inkColor: computed(() => state.inkColor),
    zenPalette: computed(() => state.zenPalette),
    initialize,
    destroy,
    setMode,
    setLight: () => setMode('light'),
    setDark: () => setMode('dark'),
    setSystem: () => setMode('system'),
    toggleMode: () => setMode(THEME_MODES[(THEME_MODES.indexOf(state.mode) + 1) % THEME_MODES.length]),
    setVariant,
    setShadcnBaseColor: (color) => {
      update({ shadcnBaseColor: resolveOptions({ shadcnBaseColor: color }).shadcnBaseColor })
      return state.shadcnBaseColor
    },
    setShadcnAccent: (accent) => {
      update({ shadcnAccent: resolveOptions({ shadcnAccent: accent }).shadcnAccent })
      return state.shadcnAccent
    },
    setInkColor: (color) => {
      update({ inkColor: resolveOptions({ inkColor: color }).inkColor })
      return state.inkColor
    },
    setZenPalette: (palette) => {
      update({ zenPalette: resolveOptions({ zenPalette: palette }).zenPalette })
      return state.zenPalette
    },
  }

  if (icons) {
    iconSwitchers.set(controller, icons)
  }

  return controller
}

function createIconSetSwitcher(
  q: QuasarLike | undefined,
  options: DesignSystemOptions,
): IconSetSwitcher | null {
  const live = q?.iconSet
  const map = options.iconSets
  if (!live || !map || typeof map !== 'object') {
    return null
  }

  const isClient = typeof window !== 'undefined'
  const fallback = options.iconSet && typeof options.iconSet === 'object'
    ? options.iconSet as Record<string, unknown>
    : undefined
  const installed = plainIconData(live)
  const restoreData = fallback ? plainIconData(fallback) : installed
  const written = new Map<string, unknown>()
  const removed = new Set<string>()
  const owner: IconSetOwner = { released: false }
  let activated = false
  let applied: QuasarIconSetLike | null = null
  let restoreMount: (() => void) | null = null

  const write = (next: QuasarIconSetLike) => {
    const data = plainIconData(next)
    if (isClient && typeof live.set === 'function') {
      live.set(data)
    } else {
      Object.assign(live, data)
    }
    for (const key of Object.keys(data)) {
      written.set(key, live[key])
      removed.delete(key)
    }
  }

  // `set` merges, so drop keys this switcher introduced that the next set lacks.
  const dropStale = (effective: QuasarIconSetLike) => {
    for (const [key, value] of [...written]) {
      if (hasOwn(effective, key) || live[key] !== value) {
        continue
      }

      if (hasOwn(installed, key)) {
        live[key] = installed[key]
        written.set(key, live[key])
      } else {
        delete live[key]
        written.delete(key)
        removed.add(key)
      }
    }
  }

  const resolve = (variant: DesignSystemVariantName): QuasarIconSetLike => {
    const mapped = hasOwn(map, variant) ? map[variant] : undefined
    return mapped ?? fallback ?? installed
  }

  const applyVariant = (variant: DesignSystemVariantName) => {
    if (!isClient || activated !== true) {
      return
    }

    const effective = resolve(variant)
    if (effective === applied && iconSetOwners.get(live) === owner) {
      return
    }
    if (effective === installed && applied === null && written.size === 0) {
      applied = effective
      return
    }

    iconSetOwners.set(live, owner)
    write(effective)
    dropStale(effective)
    applied = effective
  }

  if (fallback) {
    write(fallback)
  }

  return {
    // The latest configured switcher owns the set before it mounts, so older teardown cannot restore over it.
    claim: () => {
      // Idempotent: a second claim must not link the token to itself.
      if (isClient && iconSetOwners.get(live) !== owner) {
        owner.previous = iconSetOwners.get(live)
        iconSetOwners.set(live, owner)
      }
    },
    activate: (variant) => {
      activated = true
      applyVariant(variant)
    },
    applyVariant,
    onRelease: (restore) => {
      restoreMount = restore
    },
    release: () => {
      owner.released = true
      if (restoreMount) {
        const restore = restoreMount
        restoreMount = null
        restore()
      }

      if (!isClient || iconSetOwners.get(live) !== owner) {
        return
      }

      // Restore only fields still holding what this switcher wrote.
      for (const [key, value] of written) {
        if (live[key] !== value) {
          continue
        }

        if (hasOwn(restoreData, key)) {
          live[key] = restoreData[key]
        } else {
          delete live[key]
        }
      }
      for (const key of removed) {
        if (!hasOwn(live, key) && hasOwn(restoreData, key)) {
          live[key] = restoreData[key]
        }
      }
      written.clear()
      removed.clear()
      applied = null
      // A switcher disposed before mount hands ownership back to the latest unreleased one it displaced.
      let previous = activated ? undefined : owner.previous
      while (previous?.released) {
        previous = previous.previous
      }
      owner.previous = undefined
      if (previous) {
        iconSetOwners.set(live, previous)
      } else {
        iconSetOwners.delete(live)
      }
    },
  }
}

function plainIconData(source: QuasarIconSetLike): QuasarIconSetLike {
  const data: QuasarIconSetLike = {}
  for (const key of Object.keys(source)) {
    if (key !== 'set') {
      data[key] = source[key]
    }
  }
  return data
}

function hasOwn(target: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key)
}

function selection(state: DesignSystemState): DesignPatch {
  return {
    mode: state.mode, variant: state.variant, shadcnBaseColor: state.shadcnBaseColor,
    shadcnAccent: state.shadcnAccent, inkColor: state.inkColor, zenPalette: state.zenPalette,
  }
}

function isProduction(): boolean {
  try {
    // Bundlers replace this exact expression; a browser without one throws and counts as development.
    return process.env.NODE_ENV === 'production'
  } catch {
    return false
  }
}

function warnIfVariantCssMissing(target: HTMLElement, variant: string): void {
  if (isProduction() || !isBuiltInDesignSystemVariantName(variant) || typeof getComputedStyle !== 'function' || target.isConnected === false) {
    return
  }

  try {
    if (getComputedStyle(target).getPropertyValue('--_ods-variant').trim() !== variant) {
      const file = variant === 'default' ? 'css' : `css/variants/${variant}`
      console.warn(`[osmova-design-system] The "${variant}" variant is active but its stylesheet is not loaded. Import '@osmova/quasar-design-system/${file}' (or css/all) before applying it.`)
    }
  } catch {
    // Diagnostics must never break theming.
  }
}

function getDefaultTarget(): HTMLElement | null {
  return typeof document === 'undefined' ? null : document.body
}
