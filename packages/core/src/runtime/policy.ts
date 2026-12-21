import type { OdsKernel } from './kernel.js'
import type { DesignOptions, DesignState } from './types.js'

export interface OdsPolicy {
  /** Normalized allowlist, or `null` when `options.allowedVariants` has no usable entry (no restriction). */
  allowed(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] | null
  /** The state with a variant outside the allowlist replaced; the same object when nothing changes. */
  restrict(kernel: OdsKernel, state: DesignState, options: DesignOptions | null | undefined): DesignState
  /** Storage keys to read: `storageKey` only when `storageFallbacks` is `false`. */
  keys(kernel: OdsKernel, options: DesignOptions | null | undefined): string[]
  /** `kernel.boot` with the policy applied; needs inline options. */
  boot(kernel: OdsKernel, options: DesignOptions, doc: { documentElement: any }, win: unknown): DesignState
}

// `allowedVariants` and `storageFallbacks`, kept out of the kernel so that a bootstrap without them stays
// byte-identical. Self-contained on purpose: the build serializes this function next to the kernel,
// and the bootstrap includes it only when one of the two options is set.
export function createOdsPolicy(): OdsPolicy {
  function allowed(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] | null {
    var list: any = options && options.allowedVariants
    if (!Array.isArray(list)) return null
    var out: string[] = []
    for (var i = 0; i < list.length; i++) {
      if (typeof list[i] !== 'string' || list[i].length === 0) continue
      var name = kernel.resolveOptions({ variant: list[i] }).variant
      if (out.indexOf(name) === -1) out.push(name)
    }
    return out.length > 0 ? out : null
  }

  function restrict(kernel: OdsKernel, state: DesignState, options: DesignOptions | null | undefined): DesignState {
    var list = allowed(kernel, options)
    if (!list || list.indexOf(state.variant) !== -1) return state
    var preferred = kernel.resolveOptions(options).variant
    var copy: any = {}
    for (var key in state) copy[key] = (state as any)[key]
    copy.variant = list.indexOf(preferred) !== -1 ? preferred : list[0]
    return copy
  }

  function keys(kernel: OdsKernel, options: DesignOptions | null | undefined): string[] {
    var o = kernel.resolveOptions(options)
    return options && options.storageFallbacks === false ? [o.storageKey] : kernel.storageKeys(o)
  }

  function boot(kernel: OdsKernel, options: DesignOptions, doc: { documentElement: any }, win: unknown): DesignState {
    var el = doc.documentElement
    var o = kernel.resolveOptions(options)
    var stored = o.persist ? kernel.readStoredTheme(kernel.getStorage(win), keys(kernel, options)) : null
    var state = restrict(kernel, kernel.resolveTheme({ stored: stored, prefersDark: kernel.systemPrefersDark(win), options: o }), options)
    var prior = kernel.baseline(el, o.darkClass).prior
    var wrote = kernel.applyMarkers(el, state, o.darkClass)
    el.setAttribute('data-ods-boot', JSON.stringify({ darkClass: o.darkClass, prior: prior, written: wrote }))
    return state
  }

  return { allowed: allowed, restrict: restrict, keys: keys, boot: boot }
}
