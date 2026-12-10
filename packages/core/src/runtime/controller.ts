import { createOdsKernel, type BootRecord, type MarkerSnapshot } from './kernel.js'
import type {
  DesignOptions, DesignPatch, DesignState, MarkerTarget, ResolveInput, ResolvedOptions, StorageReader,
} from './types.js'

const kernel = /* @__PURE__ */ createOdsKernel()

export const VARIANTS = kernel.VARIANTS as readonly ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass']
export const SHADCN_BASE_COLORS = kernel.SHADCN_BASE_COLORS as readonly ['neutral', 'gray', 'zinc', 'stone', 'slate']
export const SHADCN_ACCENTS = kernel.SHADCN_ACCENTS as readonly ['none', 'blue']
export const INK_COLORS = kernel.INK_COLORS as readonly ['charcoal', 'black', 'navy']
/** Fallback keys read after `options.storageKey`, newest first. */
export const STORAGE_KEYS = kernel.STORAGE_KEYS as readonly ['ods.theme', 'osmova.ds.theme', 'bastvi.quasar-design-system.theme']
export const DEFAULT_DESIGN_OPTIONS: Readonly<ResolvedOptions> = Object.freeze({ ...kernel.DEFAULTS })

export function resolveOptions(options?: DesignOptions | null): ResolvedOptions {
  return kernel.resolveOptions(options)
}

export function resolveTheme(input: ResolveInput): DesignState {
  return kernel.resolveTheme(input)
}

export function readStoredTheme(storage: StorageReader | null, keys: string[]): unknown {
  return kernel.readStoredTheme(storage, keys)
}

export interface ControllerOptions extends DesignOptions {
  /** Element that receives the markers; defaults to `<html>` on start, `null` writes no DOM. */
  target?: MarkerTarget | null
}

export interface DesignController {
  get(): Readonly<DesignState>
  set(patch: DesignPatch): Readonly<DesignState>
  subscribe(fn: (state: Readonly<DesignState>) => void): () => void
  start(): void
  destroy(): void
}

interface MediaLike {
  addEventListener?: (type: string, fn: (event: { matches: boolean }) => void) => void
  removeEventListener?: (type: string, fn: (event: { matches: boolean }) => void) => void
  addListener?: (fn: (event: { matches: boolean }) => void) => void
  removeListener?: (fn: (event: { matches: boolean }) => void) => void
}

export function createDesignController(input: ControllerOptions = {}): DesignController {
  const options = kernel.resolveOptions(input)
  const subscribers = new Set<(state: Readonly<DesignState>) => void>()
  let state = freeze(kernel.resolveTheme({ stored: null, prefersDark: false, options }))
  let started = false
  let target: MarkerTarget | null = null
  let prior: MarkerSnapshot | null = null
  let written: MarkerSnapshot | null = null
  let adoptedBoot: { el: MarkerTarget, raw: string } | null = null
  let media: MediaLike | null = null
  let onMediaChange: ((event: { matches: boolean }) => void) | null = null

  const commit = (value: DesignState) => {
    state = freeze(value)
    if (started && target) written = kernel.applyMarkers(target, state, options.darkClass)
    subscribers.forEach((fn) => fn(state))
  }

  const save = () => {
    if (!options.persist || typeof window === 'undefined') return
    try {
      kernel.getStorage(window)?.setItem(options.storageKey, JSON.stringify(kernel.record(state)))
    } catch {
      // Persistence is best effort; switching must still work.
    }
  }

  const attach = () => {
    if (!options.syncWithSystem || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    try {
      const query = window.matchMedia('(prefers-color-scheme: dark)') as unknown as MediaLike
      const listener = (event: { matches: boolean }) => commit(kernel.patch(state, null, event.matches))
      if (query.addEventListener) query.addEventListener('change', listener)
      else if (query.addListener) query.addListener(listener)
      else return
      media = query
      onMediaChange = listener
    } catch {
      // A blocked matchMedia only loses live system sync.
    }
  }

  const detach = () => {
    if (!media || !onMediaChange) return
    try {
      if (media.removeEventListener) media.removeEventListener('change', onMediaChange)
      else media.removeListener?.(onMediaChange)
    } catch {
      // Nothing left to release.
    }
    media = null
    onMediaChange = null
  }

  // Takes over a bootstrap that painted this target: its pre-boot values become ours to restore.
  const adopt = (el: MarkerTarget, boot: BootRecord) => {
    const current = kernel.snapshot(el, options.darkClass)
    for (const name of Object.keys(boot.written.attrs)) {
      if (current.attrs[name] === boot.written.attrs[name]) current.attrs[name] = boot.prior.attrs[name] ?? null
    }
    if (current.colorScheme === boot.written.colorScheme) current.colorScheme = boot.prior.colorScheme
    const bootClass = typeof boot.options.darkClass === 'string' ? boot.options.darkClass : ''
    if (bootClass && bootClass === options.darkClass) {
      if (current.cls === boot.written.cls) current.cls = boot.prior.cls
    } else if (bootClass && el.classList && el.classList.contains(bootClass) === boot.written.cls) {
      el.classList.toggle(bootClass, Boolean(boot.prior.cls))
      if (el.getAttribute('class') === '') el.removeAttribute('class')
    }
    adoptedBoot = { el, raw: el.getAttribute('data-ods-boot') ?? '' }
    return current
  }

  const sameOptions = (boot: BootRecord) => JSON.stringify(boot.options) === JSON.stringify(kernel.bootOptions(options))

  return {
    get: () => state,
    set(patch) {
      commit(kernel.patch(state, patch, state.prefersDark))
      save()
      return state
    },
    subscribe(fn) {
      subscribers.add(fn)
      return () => {
        subscribers.delete(fn)
      }
    },
    start() {
      if (started || typeof window === 'undefined') return
      const root = typeof document === 'undefined' ? null : (document.documentElement as unknown as MarkerTarget)
      target = input.target === undefined ? root : input.target
      const boot = kernel.readBoot(root)
      if (target) prior = boot && target === root ? adopt(target, boot) : kernel.snapshot(target, options.darkClass)
      const seed = boot && sameOptions(boot) ? boot.state : null
      const stored = seed ?? (options.persist ? kernel.readStoredTheme(kernel.getStorage(window), kernel.storageKeys(options)) : null)
      started = true
      commit(kernel.resolveTheme({
        stored, prefersDark: kernel.systemPrefersDark(window), options: seed ? { ...options, persist: true } : options,
      }))
      attach()
    },
    destroy() {
      detach()
      if (target && prior && written) kernel.restoreMarkers(target, prior, written, options.darkClass)
      if (adoptedBoot && adoptedBoot.el.getAttribute('data-ods-boot') === adoptedBoot.raw) adoptedBoot.el.removeAttribute('data-ods-boot')
      started = false
      target = null
      prior = null
      written = null
      adoptedBoot = null
    },
  }
}

function freeze(state: DesignState): Readonly<DesignState> {
  return Object.freeze({ ...state })
}
