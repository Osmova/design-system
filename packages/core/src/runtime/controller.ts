import { createOdsKernel } from './kernel.js'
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
  let bootTarget: MarkerTarget | null = null
  let applied: DesignState | null = null
  let media: MediaLike | null = null
  let onMediaChange: ((event: { matches: boolean }) => void) | null = null

  // Re-resolves with the current state as configuration so absent patch fields keep their values.
  const next = (patch: unknown, prefersDark: boolean): DesignState => kernel.resolveTheme({
    stored: patch, prefersDark, options: { ...options, ...kernel.record(state), persist: true },
  })

  const commit = (value: DesignState) => {
    state = freeze(value)
    if (started && target) {
      kernel.applyMarkers(target, state, options.darkClass)
      applied = state
    }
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
    const query = window.matchMedia('(prefers-color-scheme: dark)') as unknown as MediaLike
    const listener = (event: { matches: boolean }) => commit(next(null, event.matches))
    if (query.addEventListener) query.addEventListener('change', listener)
    else if (query.addListener) query.addListener(listener)
    else return
    media = query
    onMediaChange = listener
  }

  const detach = () => {
    if (!media || !onMediaChange) return
    if (media.removeEventListener) media.removeEventListener('change', onMediaChange)
    else media.removeListener?.(onMediaChange)
    media = null
    onMediaChange = null
  }

  return {
    get: () => state,
    set(patch) {
      commit(next(patch, state.prefersDark))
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
      bootTarget = boot ? root : null
      const stored = boot ?? (options.persist ? kernel.readStoredTheme(kernel.getStorage(window), kernel.storageKeys(options)) : null)
      started = true
      attach()
      commit(kernel.resolveTheme({
        stored, prefersDark: kernel.systemPrefersDark(window), options: boot ? { ...options, persist: true } : options,
      }))
    },
    destroy() {
      detach()
      if (target && applied) kernel.clearMarkers(target, applied, options.darkClass)
      if (bootTarget && bootTarget !== target) bootTarget.removeAttribute('data-ods-boot')
      started = false
      target = null
      bootTarget = null
      applied = null
    },
  }
}

function freeze(state: DesignState): Readonly<DesignState> {
  return Object.freeze({ ...state })
}
