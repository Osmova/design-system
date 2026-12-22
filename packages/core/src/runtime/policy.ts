import type { OdsKernel } from './kernel.js'
import type { DesignOptions, DesignState } from './types.js'

export interface OdsPolicy {
  /** Normalized, deduplicated allowlist (at most 64 entries), or `null` when there is no usable entry. */
  allowed(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] | null
  /** Variant a rejected stored variant resolves to: `options.variant` if listed, else the first entry. */
  fallback(kernel: OdsKernel, options: DesignOptions | null | undefined, list: string[]): string
  /** The state with a variant outside `list` replaced by `fallback`; the same object when nothing changes. */
  restrict(state: DesignState, list: string[] | null, fallback: string): DesignState
  /** Storage keys to read: `storageKey` only when `storageFallbacks` is `false`. */
  keys(kernel: OdsKernel, options: DesignOptions | null | undefined): string[]
  /** `kernel.boot` with the policy applied; needs inline options. */
  boot(kernel: OdsKernel, options: DesignOptions, doc: { documentElement: any }, win: unknown): DesignState
}

// `allowedVariants` and `storageFallbacks`, kept out of the kernel so that a bootstrap without them does
// not carry their code. Self-contained on purpose: the build serializes this function next to the kernel,
// and the bootstrap includes it only when one of the two options is set.
export function createOdsPolicy(): OdsPolicy {
  var MAX_VARIANTS = 64

  function allowed(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] | null {
    var list: any = options && options.allowedVariants
    if (!Array.isArray(list)) return null
    var out: string[] = []
    var seen: Record<string, boolean> = Object.create(null)
    for (var i = 0; i < list.length && out.length < MAX_VARIANTS; i++) {
      if (typeof list[i] !== 'string' || list[i].length === 0) continue
      var name = kernel.resolveOptions({ variant: list[i] }).variant
      if (seen[name] === true) continue
      seen[name] = true
      out.push(name)
    }
    return out.length > 0 ? out : null
  }

  function fallback(kernel: OdsKernel, options: DesignOptions | null | undefined, list: string[]): string {
    var preferred = kernel.resolveOptions(options).variant
    return list.indexOf(preferred) !== -1 ? preferred : list[0]
  }

  function restrict(state: DesignState, list: string[] | null, fallbackVariant: string): DesignState {
    if (!list || list.indexOf(state.variant) !== -1) return state
    var copy: any = {}
    for (var key in state) copy[key] = (state as any)[key]
    copy.variant = fallbackVariant
    return copy
  }

  function keys(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] {
    var o = kernel.resolveOptions(options)
    return options && options.storageFallbacks === false ? [o.storageKey] : kernel.storageKeys(o)
  }

  function boot(kernel: OdsKernel, options: DesignOptions, doc: { documentElement: any }, win: unknown): DesignState {
    var el = doc.documentElement
    var o = kernel.resolveOptions(options)
    var list = allowed(kernel, options)
    var stored = o.persist ? kernel.readStoredTheme(kernel.getStorage(win), keys(kernel, options)) : null
    var resolved = kernel.resolveTheme({ stored: stored, prefersDark: kernel.systemPrefersDark(win), options: o })
    var state = restrict(resolved, list, list ? fallback(kernel, options, list) : '')
    var prior = kernel.baseline(el, o.darkClass).prior
    var wrote = kernel.applyMarkers(el, state, o.darkClass)
    el.setAttribute('data-ods-boot', JSON.stringify({ darkClass: o.darkClass, prior: prior, written: wrote }))
    return state
  }

  return { allowed: allowed, fallback: fallback, restrict: restrict, keys: keys, boot: boot }
}
