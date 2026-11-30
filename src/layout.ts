import { defineComponent, h, inject, ref, type Component } from 'vue'
import { QDrawer, QFooter, QHeader } from 'quasar'
import { DESIGN_SYSTEM_THEME_KEY, type DesignSystemController } from './runtime/theme.js'

/** `undefined` (default) follows the variant; `true`/`false` force floating on or off. */
export type QdsFloating = boolean | undefined

const FLOATING_MINI_WIDTH = 66
const DRAWER_FLOATS_BY_DEFAULT = new Set(['shadcn', 'glass', 'default'])

type DrawerMethod = (...args: unknown[]) => unknown

function floatingClass(floating: QdsFloating) {
  return floating === true ? 'qds-floating' : floating === false ? 'qds-floating-off' : undefined
}

function defineFloatingSurface(name: string, Native: Component, drawer = false) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      floating: { type: Boolean, default: undefined },
    },
    setup(props, { attrs, slots, expose }) {
      const ds = inject<DesignSystemController | null>(DESIGN_SYSTEM_THEME_KEY, null)
      const inner = ref<Record<string, DrawerMethod> | null>(null)
      const call = (method: string) => (...args: unknown[]) => inner.value?.[method]?.(...args)

      expose(drawer
        ? { nativeRef: inner, show: call('show'), hide: call('hide'), toggle: call('toggle') }
        : { nativeRef: inner })

      return () => {
        const floats = props.floating ?? DRAWER_FLOATS_BY_DEFAULT.has(ds?.variant.value ?? '')

        return h(Native, {
          ...(drawer && floats ? { miniWidth: FLOATING_MINI_WIDTH } : {}),
          ...attrs,
          class: [floatingClass(props.floating), attrs.class],
          ref: inner,
        }, slots)
      }
    },
  })
}

export const QdsDrawer = defineFloatingSurface('QdsDrawer', QDrawer, true)
export const QdsHeader = defineFloatingSurface('QdsHeader', QHeader)
export const QdsFooter = defineFloatingSurface('QdsFooter', QFooter)
