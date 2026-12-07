import { defineComponent, h, inject, ref, type Component } from 'vue'
import { QDrawer, QFooter, QHeader, useQuasar } from 'quasar'
import { DESIGN_SYSTEM_THEME_KEY, type DesignSystemController } from './runtime/theme.js'

/** `undefined` (default) follows the variant; `true`/`false` force floating on or off. */
export type OdsFloating = boolean | undefined

const FLOATING_WIDTH = 256
const FLOATING_MOBILE_WIDTH = 288
const FLOATING_MINI_WIDTH = 66
const DRAWER_FLOATS_BY_DEFAULT = new Set(['shadcn', 'glass', 'default'])

type DrawerMethod = (...args: unknown[]) => unknown

function floatingClass(floating: OdsFloating) {
  return floating === true ? 'ods-floating' : floating === false ? 'ods-floating-off' : undefined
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
      const $q = useQuasar()
      const mobile = () => attrs.behavior === 'mobile'
        || (attrs.behavior !== 'desktop' && $q.screen.width <= Number(attrs.breakpoint ?? 1023))
      const inner = ref<Record<string, DrawerMethod> | null>(null)
      const call = (method: string) => (...args: unknown[]) => inner.value?.[method]?.(...args)

      expose(drawer
        ? { nativeRef: inner, show: call('show'), hide: call('hide'), toggle: call('toggle') }
        : { nativeRef: inner })

      return () => {
        const floats = props.floating ?? DRAWER_FLOATS_BY_DEFAULT.has(ds?.variant.value ?? '')
        // shadcn sidebars keep 16rem/18rem whether floating or docked.
        const sized = floats || ds?.variant.value === 'shadcn'

        return h(Native, {
          ...(drawer && sized ? { width: mobile() ? FLOATING_MOBILE_WIDTH : FLOATING_WIDTH } : {}),
          ...(drawer && floats ? { miniWidth: FLOATING_MINI_WIDTH } : {}),
          ...attrs,
          class: [floatingClass(props.floating), attrs.class],
          ref: inner,
        }, slots)
      }
    },
  })
}

export const OdsDrawer = defineFloatingSurface('OdsDrawer', QDrawer, true)
export const OdsHeader = defineFloatingSurface('OdsHeader', QHeader)
export const OdsFooter = defineFloatingSurface('OdsFooter', QFooter)
