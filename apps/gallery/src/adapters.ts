import type { GalleryTab } from './gallery-url'

export interface Adapter {
  tab: GalleryTab
  name: string
  summary: string
  link?: string
}

// Backticks in text and limits render as <code>.
export interface LibraryAdapter extends Adapter {
  requires: string
  steps: { title: string, text: string, blocks: { code: string, label?: string }[] }[]
  limits: string[]
  tested: string
  runtime?: string
  consumerGuide?: string
  guideLabel?: string
  delivery?: string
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
@import "@osmova/design-system/tailwind/theme.css";
@import "@osmova/design-system/tailwind/dark.css";`,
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
    requires: 'You need an app with Tailwind CSS 4 and daisyUI 5.8 (5.8.3 or later).',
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
@import "@osmova/design-system/tailwind/theme.css";
@import "@osmova/design-system/tailwind/dark.css";
@import "@osmova/design-system/daisyui/theme.css";`,
        }],
      },
    ],
    limits: [
      'It sets theme variables only. daisyUI’s components keep their own structure and styles.',
      'These steps need a build. For CDN pages, the package has a separate stylesheet, listed in its README.',
    ],
    tested: 'daisyUI 5.8.3 and Tailwind CSS 4.3.3, on every variant in light and dark.',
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
@import "@osmova/design-system/tailwind/theme.css";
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
  {
    tab: 'shadcn-ui',
    name: 'shadcn/ui',
    delivery: 'New in 1.0.0-alpha.3: it is not in alpha.2. The adapter ships in the core package.',
    summary: 'One stylesheet that themes unmodified shadcn/ui, shadcn-vue and shadcn-svelte components.',
    requires: 'You need a React, Vue or Svelte app where the shadcn command-line tool has run `init` with Tailwind CSS 4.',
    steps: [
      {
        title: 'Import order',
        text: 'Add the first and last lines to the stylesheet that `init` wrote (`globals.css`, `index.css` or `app.css`), and keep the rest of the file.',
        blocks: [{
          code: `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css"; /* if init wrote it */
@import "@osmova/design-system/shadcn/theme.css";`,
        }],
      },
      {
        title: 'Start the runtime',
        text: 'Required: `darkClass` keeps the `.dark` class of shadcn/ui on the active scheme. Remove any other theme switcher, such as `next-themes` or `mode-watcher`.',
        blocks: [
          {
            label: 'React, src/main.tsx',
            code: `import { createDesignController } from '@osmova/design-system'

export const theme = createDesignController({ mode: 'system', variant: 'zen', darkClass: 'dark' })
theme.start()`,
          },
          {
            label: 'Vue, src/main.ts',
            code: `import { createDesignSystem } from '@osmova/design-system/vue'

createApp(App).use(createDesignSystem({ mode: 'system', variant: 'zen', darkClass: 'dark' })).mount('#app')`,
          },
          {
            label: 'Svelte, src/routes/+layout.svelte',
            code: `<script>
  import { onMount } from 'svelte'
  import { createDesignController } from '@osmova/design-system'

  let { children } = $props()
  const theme = createDesignController({ mode: 'system', variant: 'zen', darkClass: 'dark' })
  onMount(() => { theme.start(); return () => theme.destroy() })
</script>

{@render children()}`,
          },
        ],
      },
    ],
    limits: [
      'This is not the variant named `shadcn`: the stylesheet works in every variant, and `shadcn` is the one that looks like shadcn/ui’s own theme.',
      'It sets theme variables only. Components keep their own structure, and `accent` stays shadcn/ui’s hover wash, not the design system’s accent colour.',
      'Colours that shadcn/ui paints at partial opacity, such as an inactive tab label, can have low contrast. The README lists them.',
    ],
    tested: 'components from shadcn 4.24.1 (React 19), shadcn-vue 2.9.0 (Vue 3.5) and shadcn-svelte 1.8.2 (Svelte 5), on every variant in light and dark.',
    runtime: 'The code above starts the runtime. With server rendering, also add the head script described in the README.',
  },
  {
    tab: 'unocss',
    name: 'UnoCSS',
    delivery: 'New in 1.0.0-alpha.3: it is not in alpha.2. The adapter ships in the core package.',
    summary: 'A preset that gives UnoCSS the same utilities and variants as the Tailwind theme.',
    requires: 'You need an app with UnoCSS 66 (66.14 or later) and its `presetWind4` preset.',
    steps: [
      {
        title: 'Configuration',
        text: 'Add the preset after `presetWind4`.',
        blocks: [{
          label: 'uno.config.ts',
          code: `import { defineConfig, presetWind4 } from 'unocss'
import { presetOds } from '@osmova/design-system/unocss'

export default defineConfig({
  presets: [presetWind4({ preflights: { reset: true } }), presetOds()],
})`,
        }],
      },
      {
        title: 'Styles',
        text: 'Import the tokens, then the generated utilities. `bg-ods-primary`, `rounded-ods-field` and `ods-zen:` mean the same as in Tailwind.',
        blocks: [{
          label: 'main.ts',
          code: `import '@osmova/design-system/css'
import 'virtual:uno.css'`,
        }],
      },
    ],
    limits: [
      'It works with `presetWind4` only, not `presetWind3`.',
      '`dark:` always follows the active scheme. `group-*` and `peer-*` forms of the design system’s variants exist only in Tailwind.',
      'It provides utilities only. It does not style any component.',
    ],
    tested: 'UnoCSS 66.14.0.',
  },
  {
    tab: 'headless',
    name: 'Headless libraries',
    link: 'Headless library examples',
    delivery: 'These libraries ship without styles, so there is no adapter: use the Tailwind theme of the core package.',
    summary: 'Examples for Radix, Base UI and Reka UI: one set of Tailwind classes to copy, the same in the three libraries.',
    requires: 'You need an app with Tailwind CSS 4 and one of these libraries.',
    steps: [
      {
        title: 'Import order',
        text: 'Import the tokens, Tailwind, then the theme.',
        blocks: [{
          code: `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind/theme.css";`,
        }],
      },
      {
        title: 'A switch',
        text: 'The three libraries set the same ARIA attributes, so the same classes follow their state.',
        blocks: [
          {
            label: 'classes.ts',
            code: `export const SWITCH = 'group inline-flex h-6 w-10 shrink-0 items-center rounded-ods-full border border-ods-stroke-strong bg-ods-surface-0 px-[3px] aria-checked:bg-ods-primary data-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ods-stroke-focus'
export const THUMB = 'block size-4 rounded-ods-full bg-ods-stroke-strong ltr:group-aria-checked:translate-x-4 rtl:group-aria-checked:-translate-x-4 group-aria-checked:bg-ods-text-on-primary forced-colors:bg-[ButtonText]!'`,
          },
          {
            label: 'Radix',
            code: `import { Switch } from 'radix-ui'
import { SWITCH, THUMB } from './classes'

<Switch.Root aria-label="Wifi" className={SWITCH}><Switch.Thumb className={THUMB} /></Switch.Root>`,
          },
          {
            label: 'Base UI',
            code: `import { Switch } from '@base-ui/react/switch'
import { SWITCH, THUMB } from './classes'

<Switch.Root aria-label="Wifi" className={SWITCH}><Switch.Thumb className={THUMB} /></Switch.Root>`,
          },
          {
            label: 'Reka UI',
            code: `<script setup>
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { SWITCH, THUMB } from './classes'
</script>

<template>
  <SwitchRoot aria-label="Wifi" :class="SWITCH"><SwitchThumb :class="THUMB" /></SwitchRoot>
</template>`,
          },
        ],
      },
    ],
    limits: [
      'These are examples to copy, not a package entry. The example app also has buttons, fields, a select, tabs, a menu, a popover and a dialog.',
      'Use `border-ods-stroke-strong` for control edges. `border-ods-border` is a light divider.',
    ],
    tested: 'Radix 1.9.1, Base UI 1.10.0, Reka UI 2.12.0 and Tailwind CSS 4.3.3, on every variant in light and dark.',
    consumerGuide: 'https://github.com/Osmova/design-system/tree/develop/apps/sandbox-headless',
    guideLabel: 'Example app',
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
