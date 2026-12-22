import { KERNEL_SOURCE, POLICY_SOURCE } from './kernel-source.js'
import type { DesignOptions } from '../runtime/types.js'

const SERIALIZED_OPTIONS = ['mode', 'variant', 'shadcnBaseColor', 'shadcnAccent', 'inkColor', 'syncWithSystem', 'persist', 'storageKey', 'darkClass'] as const

/** Head script running the controller's resolver; `null` reads `data-ods-*` on <html>. */
export function themeBootstrapSource(options: DesignOptions | null = {}): string {
  const policy = options === null ? null : policyOptions(options)
  if (!policy) return `(function(){try{(${KERNEL_SOURCE})().boot(${serialize(options)},document,window)}catch(e){}})();`
  // `allowedVariants` / `storageFallbacks` set: the policy wraps the kernel. Unset, the script is unchanged.
  const serialized = serialize(options, policy).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  return `(function(){try{(${POLICY_SOURCE})().boot((${KERNEL_SOURCE})(),${serialized},document,window)}catch(e){}})();`
}

/** Inline `<script>` tag for SSR heads; pass `nonce` under a nonce-based CSP. */
export function themeBootstrap(options: DesignOptions & { nonce?: string } = {}): string {
  const nonce = options.nonce ? ` nonce="${escapeAttribute(options.nonce)}"` : ''
  return `<script${nonce}>${themeBootstrapSource(options)}</script>`
}

function serialize(options: DesignOptions | null, extra: object = {}): string {
  if (options === null) return 'null'
  const picked: Record<string, unknown> = {}
  for (const key of SERIALIZED_OPTIONS) {
    const value = options[key]
    if (typeof value === 'string' || typeof value === 'boolean') picked[key] = value
  }
  return json({ ...picked, ...extra })
}

// Only values that change the result: a non-empty string list, `storageFallbacks: false`.
function policyOptions(options: DesignOptions): { allowedVariants?: string[], storageFallbacks?: false } | null {
  const policy: { allowedVariants?: string[], storageFallbacks?: false } = {}
  // The bootstrap's list is capped like the policy's (64 usable entries).
  const variants = Array.isArray(options.allowedVariants) ? options.allowedVariants.filter((v) => typeof v === 'string' && v.length > 0).slice(0, 64) : []
  if (variants.length > 0) policy.allowedVariants = variants
  if (options.storageFallbacks === false) policy.storageFallbacks = false
  return Object.keys(policy).length > 0 ? policy : null
}

// JSON as a script literal: no `<`, so no `</script` and no `<!--`. U+2028/U+2029 are escaped on the
// policy path only, so a bootstrap without the policy stays byte-identical to earlier releases.
function json(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}
