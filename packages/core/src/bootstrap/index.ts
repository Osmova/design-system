import { createOdsKernel } from '../runtime/kernel.js'
import type { DesignOptions } from '../runtime/types.js'

const SERIALIZED_OPTIONS = ['mode', 'variant', 'shadcnBaseColor', 'shadcnAccent', 'inkColor', 'syncWithSystem', 'persist', 'storageKey', 'darkClass'] as const

/**
 * Head script body running the controller's resolver before first paint.
 * `null` reads the options from `data-ods-*` attributes on `<html>` (the `./bootstrap.js` path).
 */
export function themeBootstrapSource(options: DesignOptions | null = {}): string {
  return `(function(){try{(${createOdsKernel.toString()})().boot(${serialize(options)},document,window)}catch(e){}})();`
}

/** Inline `<script>` tag for SSR heads; pass `nonce` under a nonce-based CSP. */
export function themeBootstrap(options: DesignOptions & { nonce?: string } = {}): string {
  const nonce = options.nonce ? ` nonce="${escapeAttribute(options.nonce)}"` : ''
  return `<script${nonce}>${themeBootstrapSource(options)}</script>`
}

function serialize(options: DesignOptions | null): string {
  if (options === null) return 'null'
  const picked: Record<string, unknown> = {}
  for (const key of SERIALIZED_OPTIONS) {
    const value = options[key]
    if (typeof value === 'string' || typeof value === 'boolean') picked[key] = value
  }
  return JSON.stringify(picked).replace(/</g, '\\u003c')
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}
