import type { Preview } from '@storybook/vue3-vite'
import { setup } from '@storybook/vue3-vite'
import { h, type Component } from 'vue'
import * as quasar from 'quasar'

// The controller comes from the compiled package entrypoint (dist); the catalog
// preview helper resolves the same file, so the injection key identity holds.
import {
  configureDesignSystem,
  odsIconSet,
  odsInkIconSet,
  odsLucideIconSet,
  odsZenIconSet,
  DESIGN_SYSTEM_VARIANTS,
  INK_COLORS,
  SHADCN_BASE_COLORS,
  type CanonicalDesignSystemVariantName,
  type DesignSystemController,
  type DesignSystemMode,
  type InkColor,
  type ShadcnBaseColor,
} from '@osmova/quasar-design-system'
import { ownPreviewController } from '../../../packages/quasar/catalog/preview/index'

// Same consumer order as the gallery: native Quasar, ODS, QWindow extension, then demo helpers and fonts.
import '../../gallery/src/adoption-default.scss'
import '../../gallery/src/fonts/plus-jakarta-sans.css'
import '../../gallery/src/gallery.css'
import '@osmova/quasar-design-system/fonts/default.css'
import '@osmova/quasar-design-system/fonts/open-sans.css'
import '@osmova/quasar-design-system/fonts/selawik.css'
import '@osmova/quasar-design-system/fonts/zen.css'
import '@osmova/quasar-design-system/fonts/ink.css'
import '@osmova/quasar-design-system/fonts/shadcn.css'
import '../stories/stories.css'

// The gallery relies on the Quasar Vite auto-import; the catalog registers every native component instead.
const components = Object.fromEntries(
  Object.entries(quasar).filter(([name]) => /^Q[A-Z]/.test(name)),
) as Record<string, Component>

setup((app) => {
  app.use(quasar.Quasar, {
    iconSet: odsIconSet,
    components,
    plugins: {
      BottomSheet: quasar.BottomSheet,
      Dialog: quasar.Dialog,
      Loading: quasar.Loading,
      LoadingBar: quasar.LoadingBar,
      Notify: quasar.Notify,
    },
    directives: { ClosePopup: quasar.ClosePopup },
    config: { loadingBar: { color: 'primary', size: '4px', skipHijack: true } },
  })

  const controller = configureDesignSystem(app, {
    persist: false,
    mode: 'light',
    variant: 'default',
    iconSets: { shadcn: odsLucideIconSet, ink: odsInkIconSet, zen: odsZenIconSet },
  })
  ownPreviewController(app, controller)
})

const variants = Object.values(DESIGN_SYSTEM_VARIANTS)
  .filter(({ name, cssClass }) => cssClass === `ods-variant-${name}`)

export const globalTypes = {
  mode: {
    description: 'Design-system color mode (controller.setMode)',
    toolbar: {
      title: 'ODS mode',
      icon: 'mirror',
      dynamicTitle: true,
      items: [
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
        { value: 'system', title: 'System' },
      ],
    },
  },
  variant: {
    description: 'Design-system variant (controller.setVariant)',
    toolbar: {
      title: 'ODS variant',
      icon: 'summarize',
      dynamicTitle: true,
      items: variants.map(({ name, label }) => ({ value: name, title: label })),
    },
  },
  shadcnBaseColor: {
    description: 'Shadcn palette axis (controller.setShadcnBaseColor; shadcn variant only)',
    toolbar: {
      title: 'Shadcn palette',
      icon: 'paintbrush',
      dynamicTitle: true,
      items: SHADCN_BASE_COLORS.map(({ name, label }) => ({ value: name, title: label })),
    },
  },
  inkColor: {
    description: 'Ink colour (controller.setInkColor; ink variant only)',
    toolbar: {
      title: 'Ink colour',
      icon: 'contrast',
      dynamicTitle: true,
      items: INK_COLORS.map(({ name, label }) => ({ value: name, title: label })),
    },
  },
} as const

interface CatalogGlobals {
  mode?: DesignSystemMode
  variant?: CanonicalDesignSystemVariantName
  shadcnBaseColor?: ShadcnBaseColor
  inkColor?: InkColor
}

const preview: Preview = {
  parameters: {
    layout: 'padded',
    options: {
      storySort: {
        order: [
          'Introduction', 'Guides', ['Getting started', 'Theming', 'Accessibility', 'Design review'], 'Foundations',
          'Components', ['Overview', 'Actions', 'Forms', 'Data display', 'Navigation', 'Overlays', 'Feedback', 'Media and layout', 'Plugins', ['Overview']],
          'Patterns', 'Conformance',
        ],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      // Docs canvases render in their own iframe so each owns one controller.
      story: { inline: false },
      iframeHeight: '480px',
      source: { type: 'code' },
    },
  },
  initialGlobals: {
    mode: 'light',
    variant: 'default',
    shadcnBaseColor: 'neutral',
    inkColor: 'charcoal',
  },
  decorators: [
    (story, context) => {
      // Docs chrome runs decorators too; only canvases carry theme paint.
      if (context.viewMode === 'docs') {
        return story()
      }

      const holder = globalThis as unknown as Record<string, unknown>
      const controller = holder.__odsCatalogController as DesignSystemController | undefined
      const phase = (holder.__odsCatalogPhase as (() => string) | undefined)?.() ?? 'unknown'

      if (!controller || !controller.state?.initialized || phase !== 'mounted') {
        return h(
          'div',
          { role: 'alert', style: 'padding:1rem;border:1px solid #a4262c;color:#a4262c;font-family:ui-sans-serif,system-ui;' },
          `Controller blocker: no live preview controller injected for this canvas document (phase: ${phase}). Host setup must call configureDesignSystem(app, { persist: false }) from the compiled package entrypoint.`,
        )
      }

      const globals = (context.globals ?? {}) as CatalogGlobals
      if (globals.mode) controller.setMode(globals.mode)
      if (globals.variant) controller.setVariant(globals.variant)
      if (globals.shadcnBaseColor) controller.setShadcnBaseColor(globals.shadcnBaseColor)
      if (globals.inkColor) controller.setInkColor(globals.inkColor)

      return story()
    },
  ],
}

export default preview
