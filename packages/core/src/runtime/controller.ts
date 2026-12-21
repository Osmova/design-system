import { createOdsKernel, type MarkerSnapshot } from './kernel.js'
import { createOdsPolicy } from './policy.js'
import type {
  DesignOptions, DesignPatch, DesignState, MarkerTarget, ResolveInput, ResolvedOptions, StorageReader,
} from './types.js'

const kernel = /* @__PURE__ */ createOdsKernel()
const policy = /* @__PURE__ */ createOdsPolicy()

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
  return policy.restrict(kernel, kernel.resolveTheme(input), input.options)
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
  /** Options plus set() changes, no storage/system input; needed to hydrate a pre-mount set(). */
  getRequested?(): Readonly<DesignState>
  start(): void
  destroy(): void
}

interface MediaLike {
  addEventListener?: (type: string, fn: (event: { matches: boolean }) => void) => void
  removeEventListener?: (type: string, fn: (event: { matches: boolean }) => void) => void
  addListener?: (fn: (event: { matches: boolean }) => void) => void
  removeListener?: (fn: (event: { matches: boolean }) => void) => void
}

interface TargetEntry {
  prior: MarkerSnapshot
  written: MarkerSnapshot | null
  adopted: string | null
  owners: Array<() => void>
}

// One baseline per target, restored when its last live controller is destroyed.
const targets = new WeakMap<object, TargetEntry>()

export function createDesignController(input: ControllerOptions = {}): DesignController {
  const options = kernel.resolveOptions(input)
  const subscribers = new Set<(state: Readonly<DesignState>) => void>()
  // A copy, so later changes to the caller's array do not change this controller.
  const policyInput: ControllerOptions = { ...input, allowedVariants: Array.isArray(input.allowedVariants) ? input.allowedVariants.slice() : undefined }
  const restrict = (value: DesignState) => policy.restrict(kernel, value, policyInput)
  let state = freeze(restrict(kernel.resolveTheme({ stored: null, prefersDark: false, options })))
  // The server view; updated before subscribers run, so a nested set() lands last.
  let requested = state
  let started = false
  let target: MarkerTarget | null = null
  let entry: TargetEntry | null = null
  let media: MediaLike | null = null
  let onMediaChange: ((event: { matches: boolean }) => void) | null = null

  // Only the most recently started live owner of a target paints it.
  const paint = () => {
    if (target && entry && entry.owners[entry.owners.length - 1] === paint) entry.written = kernel.applyMarkers(target, state, options.darkClass)
  }

  const commit = (value: DesignState) => {
    state = freeze(value)
    if (started) paint()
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
    if (!options.syncWithSystem || onMediaChange) return
    try {
      if (typeof window.matchMedia !== 'function') return
      const query = window.matchMedia('(prefers-color-scheme: dark)') as unknown as MediaLike
      const listener = (event: { matches: boolean }) => commit(restrict(kernel.patch(state, null, event.matches)))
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

  return {
    get: () => state,
    getRequested: () => requested,
    set(input) {
      const patch = readOnce(input)
      requested = freeze(restrict(kernel.patch(requested, patch, false)))
      commit(restrict(kernel.patch(state, patch, state.prefersDark)))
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
      if (target) {
        entry = targets.get(target) ?? null
        if (!entry) {
          const isRoot = target === root || target.ownerDocument?.documentElement === target
          const base = isRoot ? kernel.baseline(target, options.darkClass) : { prior: kernel.snapshot(target, options.darkClass), adopted: null }
          entry = { prior: base.prior, written: null, adopted: base.adopted, owners: [] }
          targets.set(target, entry)
        }
        entry.owners.push(paint)
      }
      const stored = options.persist ? kernel.readStoredTheme(kernel.getStorage(window), policy.keys(kernel, policyInput)) : null
      started = true
      commit(restrict(kernel.resolveTheme({ stored, prefersDark: kernel.systemPrefersDark(window), options })))
      // A subscriber may have destroyed (and restarted) this controller meanwhile.
      if (started) attach()
    },
    destroy() {
      detach()
      if (target && entry) {
        const painting = entry.owners[entry.owners.length - 1] === paint
        entry.owners = entry.owners.filter((owner) => owner !== paint)
        const next = entry.owners[entry.owners.length - 1]
        if (next) {
          if (painting) next()
        } else {
          if (entry.written) kernel.restoreMarkers(target, entry.prior, entry.written, options.darkClass)
          if (entry.adopted !== null && target.getAttribute('data-ods-boot') === entry.adopted) target.removeAttribute('data-ods-boot')
          targets.delete(target)
        }
      }
      started = false
      target = null
      entry = null
    },
  }
}

// One read per field, so a getter cannot give state and requested different values.
function readOnce(patch: DesignPatch): DesignPatch {
  if (!patch || typeof patch !== 'object') return patch
  const fields: Record<string, unknown> = { mode: patch.mode, variant: patch.variant }
  for (const key of ['shadcnBaseColor', 'shadcnAccent', 'inkColor'] as const) {
    if (Object.hasOwn(patch, key)) fields[key] = patch[key]
  }
  return fields as DesignPatch
}

function freeze(state: DesignState): Readonly<DesignState> {
  return Object.freeze({ ...state })
}
