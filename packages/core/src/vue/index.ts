import {
  computed, getCurrentInstance, inject, onMounted, shallowRef,
  type App, type ComputedRef, type InjectionKey, type Ref, type ShallowRef,
} from 'vue'

import { createDesignController, type ControllerOptions, type DesignController } from '../runtime/controller.js'
import type { DesignMode, DesignPatch, DesignScheme, DesignState, InkColor, ShadcnAccent, ShadcnBaseColor, VariantName, ZenPalette } from '../runtime/types.js'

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
  zenPalette: ComputedRef<ZenPalette>
  set: (patch: DesignPatch) => Readonly<DesignState>
}

export interface DesignSystemPlugin {
  controller: DesignController
  install: (app: App) => void
}

export const DESIGN_SYSTEM_KEY: InjectionKey<DesignSystemContext> = Symbol('osmova-design-system')

// Client contexts -> the state the server rendered, for components that hydrate late.
const serverViews = new WeakMap<DesignSystemContext, () => Readonly<DesignState>>()

/** Vue plugin: options own a controller destroyed at the last unmount; a given one is kept. */
export function createDesignSystem(source: ControllerOptions | DesignController = {}): DesignSystemPlugin {
  const owned = !isController(source)
  const controller = isController(source) ? source : createDesignController(source)
  // What a server render shows; a client app renders it until mounted so hydration matches.
  const now = controller.get()
  const initial: DesignState = {
    mode: now.mode, scheme: now.scheme, prefersDark: now.prefersDark, variant: now.variant,
    shadcnBaseColor: now.shadcnBaseColor, shadcnAccent: now.shadcnAccent, inkColor: now.inkColor,
    zenPalette: now.zenPalette,
  }
  const requested = () => controller.getRequested?.() ?? initial
  let installs = 0

  return {
    controller,
    install(app) {
      // The server never mounts: its state stays live so request-time set() calls render.
      let mounted = Boolean(app._container) || typeof window === 'undefined'
      let cleaned = false
      const unwatch = watchPointer()
      const state = shallowRef(requested())
      const unsubscribe = controller.subscribe((value) => {
        state.value = mounted ? value : requested()
      })
      const context = contextOf(controller, state)
      app.provide(DESIGN_SYSTEM_KEY, context)
      let serverView: Readonly<DesignState> | null = null
      if (!mounted) serverViews.set(context, () => serverView ?? requested())
      installs++
      controller.start()
      if (mounted) state.value = controller.get()
      const mount = app.mount
      app.mount = ((...args: Parameters<typeof mount>) => {
        serverView = requested()
        const instance = mount.apply(app, args)
        mounted = true
        state.value = controller.get()
        return instance
      }) as typeof mount
      onUnmount(app, () => {
        // Vue 3.5 runs plugin cleanups again on a repeated unmount().
        if (cleaned) return
        cleaned = true
        unsubscribe()
        unwatch()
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
  const serverView = serverViews.get(context)
  // A component hydrating server markup (its DOM node is known before setup) can resolve after
  // app.mount() returns, under an async <Suspense>: it renders the server state until mounted.
  // Once mounted (onMounted, onActivated, later calls) its node exists too, but it reads live state.
  const instance = getCurrentInstance()
  if (!serverView || !instance?.vnode.el || instance.isMounted) return context
  const view = serverView()
  const mounted = shallowRef(false)
  onMounted(() => { mounted.value = true })
  return contextOf(context.controller, computed(() => (mounted.value ? context.state.value : view)))
}

function contextOf(controller: DesignController, state: Readonly<Ref<Readonly<DesignState>>>): DesignSystemContext {
  return {
    controller,
    state: state as Readonly<ShallowRef<Readonly<DesignState>>>,
    mode: computed(() => state.value.mode),
    scheme: computed(() => state.value.scheme),
    isDark: computed(() => state.value.scheme === 'dark'),
    variant: computed(() => state.value.variant),
    shadcnBaseColor: computed(() => state.value.shadcnBaseColor),
    shadcnAccent: computed(() => state.value.shadcnAccent),
    inkColor: computed(() => state.value.inkColor),
    zenPalette: computed(() => state.value.zenPalette),
    set: (patch) => controller.set(patch),
  }
}

function isController(value: unknown): value is DesignController {
  const candidate = value as Partial<DesignController> | null
  return Boolean(candidate) && typeof candidate?.get === 'function' && typeof candidate?.subscribe === 'function'
}

// On the document, not in this module: apps bundled apart each have their own copy of it.
const POINTER = Symbol.for('osmova-design-system.pointer')

/**
 * `data-ods-pointer` on <html> while the pointer moved last, until a key is pressed. In a list driven by a text
 * field, CSS alone cannot tell the option the arrows reached from the one under the pointer.
 * The apps of a document share the listeners; the last one to unmount removes them.
 */
function watchPointer(): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
  const shared = document as Document & { [POINTER]?: { apps: number, stop: () => void } }
  const watch = shared[POINTER] ??= { apps: 0, stop: listenPointer() }
  watch.apps++
  return () => {
    if (--watch.apps > 0) return
    watch.stop()
    delete shared[POINTER]
  }
}

function listenPointer(): () => void {
  const root = document.documentElement
  const last = new Map<number, { x: number, y: number }>()
  const move = ({ pointerId, pointerType, buttons, clientX: x, clientY: y }: PointerEvent) => {
    if (pointerType === 'touch') return
    const at = last.get(pointerId)
    last.set(pointerId, { x, y })
    // A pen on the screen writes or scrolls, it does not hover.
    if (pointerType === 'pen' && buttons) return
    // A list that scrolls or opens under a still pointer also sends the event.
    if (at && (at.x !== x || at.y !== y) && root.getAttribute('data-ods-pointer') === null) root.setAttribute('data-ods-pointer', '')
  }
  const press = ({ key }: KeyboardEvent) => {
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(key)) root.removeAttribute('data-ods-pointer')
  }
  // Capture: before the list moves its highlight.
  window.addEventListener('pointermove', move, { capture: true, passive: true })
  window.addEventListener('keydown', press, true)
  return () => {
    window.removeEventListener('pointermove', move, true)
    window.removeEventListener('keydown', press, true)
    root.removeAttribute('data-ods-pointer')
  }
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
