// Role bindings shared by every Nuxt UI skin: on a part that takes a `color`, they set which ODS role
// it carries and Nuxt UI's own colour for it (`role-ui`, the fallback). They change no paint by
// themselves; a skin's variables read them only in its own variant. Class strings stay literal.
// Owned by the default lane, like shared.ts: other skin lanes request additions and never edit it.

export type NuxtUiColor = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error' | 'neutral'

export const ROLE: Record<NuxtUiColor, string> = {
  primary: '[--_ods-nx-role-ui:var(--ui-primary)] [--_ods-nx-role-line:var(--ui-primary)] [--_ods-nx-role-fill:var(--ods-color-primary)] [--_ods-nx-role-on:var(--ods-text-on-primary)] [--_ods-nx-role-fg:var(--ods-fg-primary)] [--_ods-nx-role-soft:var(--ods-surface-brand-soft)] [--_ods-nx-role-hover:var(--ods-color-primary-hover)] [--_ods-nx-role-pressed:var(--ods-color-primary-pressed)]',
  secondary: '[--_ods-nx-role-ui:var(--ui-secondary)] [--_ods-nx-role-line:var(--ui-secondary)] [--_ods-nx-role-fill:var(--ods-color-secondary)] [--_ods-nx-role-on:var(--ods-text-on-secondary)] [--_ods-nx-role-fg:var(--ods-fg-secondary)] [--_ods-nx-role-soft:var(--ods-bg-layer)] [--_ods-nx-role-hover:color-mix(in_srgb,var(--ods-color-secondary)_var(--ods-fill-hover-mix),var(--ods-fill-state-base))] [--_ods-nx-role-pressed:color-mix(in_srgb,var(--ods-color-secondary)_var(--ods-fill-pressed-mix),var(--ods-fill-state-base))]',
  success: '[--_ods-nx-role-ui:var(--ui-success)] [--_ods-nx-role-line:var(--ui-success)] [--_ods-nx-role-fill:var(--ods-color-positive)] [--_ods-nx-role-on:var(--ods-text-on-positive)] [--_ods-nx-role-fg:var(--ods-fg-positive)] [--_ods-nx-role-soft:var(--ods-surface-positive-soft)] [--_ods-nx-role-hover:color-mix(in_srgb,var(--ods-color-positive)_var(--ods-fill-hover-mix),var(--ods-fill-state-base))] [--_ods-nx-role-pressed:color-mix(in_srgb,var(--ods-color-positive)_var(--ods-fill-pressed-mix),var(--ods-fill-state-base))]',
  info: '[--_ods-nx-role-ui:var(--ui-info)] [--_ods-nx-role-line:var(--ui-info)] [--_ods-nx-role-fill:var(--ods-color-info)] [--_ods-nx-role-on:var(--ods-text-on-info)] [--_ods-nx-role-fg:var(--ods-fg-info)] [--_ods-nx-role-soft:var(--ods-surface-info-soft)] [--_ods-nx-role-hover:color-mix(in_srgb,var(--ods-color-info)_var(--ods-fill-hover-mix),var(--ods-fill-state-base))] [--_ods-nx-role-pressed:color-mix(in_srgb,var(--ods-color-info)_var(--ods-fill-pressed-mix),var(--ods-fill-state-base))]',
  warning: '[--_ods-nx-role-ui:var(--ui-warning)] [--_ods-nx-role-line:var(--ui-warning)] [--_ods-nx-role-fill:var(--ods-color-warning)] [--_ods-nx-role-on:var(--ods-text-on-warning)] [--_ods-nx-role-fg:var(--ods-fg-warning)] [--_ods-nx-role-soft:var(--ods-surface-warning-soft)] [--_ods-nx-role-hover:color-mix(in_srgb,var(--ods-color-warning)_var(--ods-fill-hover-mix),var(--ods-fill-state-base))] [--_ods-nx-role-pressed:color-mix(in_srgb,var(--ods-color-warning)_var(--ods-fill-pressed-mix),var(--ods-fill-state-base))]',
  error: '[--_ods-nx-role-ui:var(--ui-error)] [--_ods-nx-role-line:var(--ui-error)] [--_ods-nx-role-fill:var(--ods-color-negative)] [--_ods-nx-role-on:var(--ods-text-on-negative)] [--_ods-nx-role-fg:var(--ods-fg-negative)] [--_ods-nx-role-soft:var(--ods-surface-negative-soft)] [--_ods-nx-role-hover:color-mix(in_srgb,var(--ods-color-negative)_var(--ods-fill-hover-mix),var(--ods-fill-state-base))] [--_ods-nx-role-pressed:color-mix(in_srgb,var(--ods-color-negative)_var(--ods-fill-pressed-mix),var(--ods-fill-state-base))]',
  // Neutral has no role fill: Nuxt UI paints it with its inverted surface and line colours.
  neutral: '[--_ods-nx-role-ui:var(--ui-bg-inverted)] [--_ods-nx-role-line:var(--ui-border-inverted)]',
}

/** The six roles with a fill (every Nuxt UI colour but neutral). */
export const ROLE_COLORS = ['primary', 'secondary', 'success', 'info', 'warning', 'error'] as const

/** `variants.color` (or one slot of it) carrying the role bindings. */
export const roleVariants = (slot?: string) => Object.fromEntries(
  (Object.keys(ROLE) as NuxtUiColor[]).map((c) => [c, slot ? { [slot]: ROLE[c] } : ROLE[c]]),
) as Record<NuxtUiColor, string | Record<string, string>>

/**
 * The same bindings as compound variants on one slot, for a component whose Nuxt UI `color` values
 * are strings but which has no `base` slot (a string variant only reaches `base`; an object one
 * would not merge with Nuxt UI's strings).
 */
export const roleCompounds = (slot: string) =>
  (Object.keys(ROLE) as NuxtUiColor[]).map((color) => ({ color, class: { [slot]: ROLE[color] } }))
