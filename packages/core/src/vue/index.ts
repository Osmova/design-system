import { computed, inject, shallowRef, type App, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue'

import { createDesignController, type ControllerOptions, type DesignController } from '../runtime/controller.js'
import type { DesignMode, DesignPatch, DesignScheme, DesignState, InkColor, ShadcnAccent, ShadcnBaseColor, VariantName } from '../runtime/types.js'

export interface DesignSystemContext {
  controller: DesignController
  state: Readonly<ShallowRef<Readonly<DesignState>>>
  mode: ComputedRef<DesignMode>
  scheme: ComputedRef<DesignScheme>
  isDark: ComputedRef<boolean>
  variant: ComputedRef<VariantName>
  shadcnBaseColor: ComputedRef<ShadcnBaseColor>
  shadcnAccent: ComputedRef<ShadcnAccent>
  inkColor: ComputedRef<InkColor>
  set: (patch: DesignPatch) => Readonly<DesignState>
}

export interface DesignSystemPlugin {
  controller: DesignController
  install: (app: App) => void
}

export const DESIGN_SYSTEM_KEY: InjectionKey<DesignSystemContext> = Symbol('osmova-design-system')

/** Vue plugin; pass options to own a new controller (destroyed when the last app using it unmounts), or an existing controller (never destroyed here). */
export function createDesignSystem(source: ControllerOptions | DesignController = {}): DesignSystemPlugin {
  const owned = !isController(source)
  const controller = isController(source) ? source : createDesignController(source)
  let installs = 0

  return {
    controller,
    install(app) {
      const state = shallowRef(controller.get())
      const unsubscribe = controller.subscribe((value) => {
        state.value = value
      })
      app.provide(DESIGN_SYSTEM_KEY, {
        controller,
        state,
        mode: computed(() => state.value.mode),
        scheme: computed(() => state.value.scheme),
        isDark: computed(() => state.value.scheme === 'dark'),
        variant: computed(() => state.value.variant),
        shadcnBaseColor: computed(() => state.value.shadcnBaseColor),
        shadcnAccent: computed(() => state.value.shadcnAccent),
        inkColor: computed(() => state.value.inkColor),
        set: (patch) => controller.set(patch),
      })
      installs++
      controller.start()
      onUnmount(app, () => {
        unsubscribe()
        if (--installs === 0 && owned) controller.destroy()
      })
    },
  }
}

export function useDesignSystem(): DesignSystemContext {
  const context = inject(DESIGN_SYSTEM_KEY, null)
  if (!context) {
    throw new Error('[osmova-design-system] useDesignSystem() needs app.use(createDesignSystem()) first.')
  }
  return context
}

function isController(value: unknown): value is DesignController {
  const candidate = value as Partial<DesignController> | null
  return Boolean(candidate) && typeof candidate?.get === 'function' && typeof candidate?.subscribe === 'function'
}

function onUnmount(app: App, fn: () => void): void {
  const withHook = app as App & { onUnmount?: (fn: () => void) => void }
  if (typeof withHook.onUnmount === 'function') {
    withHook.onUnmount(fn)
    return
  }
  // Vue < 3.5 has no app.onUnmount.
  const unmount = app.unmount
  app.unmount = function (this: App) {
    fn()
    return unmount.call(this)
  }
}
