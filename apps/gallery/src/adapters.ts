import type { GalleryTab } from './gallery-url'

export interface Adapter {
  tab: GalleryTab
  name: string
  summary: string
}

// Backticks in text and limits render as <code>.
export interface LibraryAdapter extends Adapter {
  requires: string
  steps: { title: string, text: string, blocks: { code: string, label?: string }[] }[]
  limits: string[]
  tested: string
  runtime?: string
  consumerGuide?: string
}

export const coreReadme = 'https://github.com/Osmova/design-system/blob/develop/packages/core/README.md'

export const libraryAdapters: LibraryAdapter[] = [
  {
    tab: 'tailwind',
    name: 'Tailwind v4',
    summary: 'The design tokens as a Tailwind v4 theme: colours, sizes, radii and fonts as utilities.',
    requires: 'You need an app with Tailwind CSS 4.',
    steps: [
      {
        title: 'Import order',
        text: 'Import the tokens, Tailwind, then the theme. It adds utilities such as `bg-ods-primary` and `rounded-ods-field`. The last line is optional: it makes Tailwind’s `dark:` utilities follow the active scheme.',
        blocks: [{
          code: `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/tailwind/dark";`,
        }],
      },
    ],
    limits: [
      'Every added name contains `ods`. Tailwind’s own colours and sizes stay as they are, but its default body and monospace fonts become the design system’s.',
      'It provides utilities only. It does not style any component.',
    ],
    tested: 'Tailwind CSS 4.3.3, on every variant in light and dark.',
  },
  {
    tab: 'daisyui',
    name: 'daisyUI',
    summary: 'A daisyUI 5 theme whose colours, corner radii, field size and border width come from the design tokens.',
    requires: 'You need an app with Tailwind CSS 4 and daisyUI 5.7 (5.7.50 or later).',
    steps: [
      {
        title: 'Import order',
        text: 'Turn off daisyUI’s own themes and import the design system theme last.',
        blocks: [{
          code: `@import "@osmova/design-system/css";
@import "tailwindcss";
@plugin "daisyui" {
  themes: false;
}
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/tailwind/dark";
@import "@osmova/design-system/daisyui";`,
        }],
      },
    ],
    limits: [
      'It sets theme variables only. daisyUI’s components keep their own structure and styles.',
      'These steps need a build. For CDN pages, the package has a separate stylesheet, listed in its README.',
    ],
    tested: 'daisyUI 5.7.50 and Tailwind CSS 4.3.3, on every variant in light and dark.',
  },
  {
    tab: 'nuxt-ui',
    name: 'Nuxt UI',
    summary: 'The design tokens mapped to Nuxt UI 4’s theme variables, with optional skins that also restyle its components.',
    requires: 'You need a Nuxt 4 app with Nuxt UI 4.',
    steps: [
      {
        title: 'Import order',
        text: 'The theme must come after Nuxt UI. The `tailwind` line is optional: it adds the `ods` utilities and applies the design system’s font family.',
        blocks: [{
          label: 'app/assets/main.css',
          code: `@import "tailwindcss";
@import "@nuxt/ui";
@import "@osmova/design-system/css";
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/nuxt-ui/theme.css";`,
        }],
      },
      {
        title: 'Colour mode and runtime',
        text: 'Required: the theme applies only once the runtime has set its attributes on `<html>`. Turn off Nuxt UI’s colour mode, add the head script and install the Vue plugin.',
        blocks: [
          {
            label: 'nuxt.config.ts',
            code: `import { themeBootstrapSource } from '@osmova/design-system'

const ODS_OPTIONS = { darkClass: 'dark' } // Nuxt UI's \`dark:\` variant reads \`.dark\` on <html>

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/main.css'],
  ui: { colorMode: false },
  app: {
    head: { script: [{ key: 'ods-bootstrap', innerHTML: themeBootstrapSource(ODS_OPTIONS), tagPriority: 'critical' }] },
  },
})`,
          },
          {
            label: 'app/plugins/ods.ts',
            code: `import { createDesignSystem } from '@osmova/design-system/vue'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createDesignSystem({ darkClass: 'dark' }))
})`,
          },
        ],
      },
      {
        title: 'Skins',
        text: 'A skin restyles the shape and states of Nuxt UI components, only in its own variant. Merge the skin and import its stylesheet.',
        blocks: [
          {
            label: 'app/app.config.ts',
            code: `import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'

export default defineAppConfig({ ui: mergeSkins([defaultSkin], { /* your own ui config */ }) })`,
          },
          {
            label: 'app/assets/main.css, after the lines above',
            code: '@import "@osmova/design-system/nuxt-ui/skins/default.css";',
          },
        ],
      },
    ],
    limits: [
      'Skins exist only for the `default` and `shadcn` variants, and cover 18 components. In the other variants, Nuxt UI components keep their own shapes and take the colours, surfaces, borders and control radius.',
      'The theme applies to the whole page. Nested `.light` or `.dark` regions are unsupported.',
    ],
    tested: 'Nuxt 4.7.1, Nuxt UI 4.13.2 and Tailwind CSS 4.3.5.',
    runtime: 'The head script and the plugin above start the runtime. Give both the same options.',
    consumerGuide: 'https://github.com/Osmova/design-system/blob/develop/packages/core/docs/nuxt-ui-consumer.md',
  },
]

export const adapters: Adapter[] = [
  {
    tab: 'quasar',
    name: 'Quasar',
    summary: 'Restyles Quasar 2’s own components with the design tokens, in every variant.',
  },
  ...libraryAdapters,
]
