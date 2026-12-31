# Osmova Design System — core

> **1.0.0-alpha.** APIs, token names and file paths can still change before 1.0.0.

The framework-neutral part of the Osmova Design System: design tokens as CSS custom properties, the eight
variants, and a small runtime that switches light, dark and system mode and the active variant. Adapters for
UI libraries build on it; [`@osmova/quasar-design-system`](https://github.com/Osmova/design-system/tree/develop/packages/quasar)
is the Quasar adapter.

## Install

```bash
pnpm add @osmova/design-system@alpha
```

## Tokens

```ts
import '@osmova/design-system/css'                  // all eight variants
import '@osmova/design-system/css/variants/shadcn'  // or one variant, complete on its own
```

For several variants but not all, import the base once, then each variant without its base, in any order:

```ts
import '@osmova/design-system/css/base'
import '@osmova/design-system/css/variant-only/zen'
import '@osmova/design-system/css/variant-only/ink'
```

Never combine two `css/variants/*` files: each repeats the base on `:root`, so the second one overrides tokens of the
first. A `css/variant-only/*` file needs `css/base`. Every token resolves as with `css`; base, zen and ink together are
10 KB gzipped instead of 28 KB. Limit the runtime to the variants you import with `allowedVariants: ['zen', 'ink']`.

Tokens live in `@layer ods.tokens` and switch on attributes of `<html>`: `data-ods-variant`, `data-ods-scheme`,
and `data-ods-shadcn-base-color`, `data-ods-shadcn-accent`, `data-ods-ink` or `data-ods-zen-palette` where they apply. The runtime writes
them; you do not set them by hand. `@osmova/design-system/tokens.json` lists every public token.

## Runtime

```ts
import { createDesignController } from '@osmova/design-system'

const theme = createDesignController({ mode: 'system', variant: 'default' })
theme.start()
theme.set({ mode: 'dark' })
```

The controller resolves the stored choice, the options and the system preference, writes the `<html>` markers and
remembers the choice in `localStorage` (`ods.theme`; records from the Quasar package's `osmova.ds.theme` and the
0.x key are read too, never deleted). It does nothing at import time and nothing on the server.

An app that shares its origin with other ODS apps can limit what it adopts. `storageKey` gives it its own key;
`storageFallbacks: false` then stops it reading the other keys (it isolates the app only together with a custom
`storageKey`: without one, the app's key is `ods.theme` itself, and the controller warns in development).
`allowedVariants: ['zen']` resolves a stored variant outside the list to `variant`, and makes `set()` ignore one.

- `@osmova/design-system/vue`: `createDesignSystem()` plugin and `useDesignSystem()` composable.
- `themeBootstrap()` returns an inline head script that applies the same choice before first paint, with every option
  above. `@osmova/design-system/bootstrap.js` is the options-free form of that script as a file, for a strict CSP: it
  reads its options from `data-ods-*` attributes on `<html>` and does not support `allowedVariants` or
  `storageFallbacks`.

## Before the first paint

The controller starts with your app's JavaScript, so the page can first show without its theme. A script in the head avoids
that. Give it the same options as the controller. Leave out `darkClass` if nothing in your app reads a `.dark` class.

### Vite

Vite does not bundle a classic script, so copy `bootstrap.js` to `public/` before each run:

```json
{
  "scripts": {
    "ods": "node -e \"fs.mkdirSync('public',{recursive:true});fs.copyFileSync('node_modules/@osmova/design-system/dist/bootstrap.js','public/ods-bootstrap.js')\"",
    "dev": "npm run ods && vite",
    "build": "npm run ods && vite build"
  }
}
```

```html
<!-- index.html: the options are attributes of <html> -->
<html lang="en" data-ods-default-variant="zen" data-ods-default-mode="system" data-ods-dark-class="dark">
  <head>
    <script src="/ods-bootstrap.js"></script>
```

```ts
// main.ts
import { createDesignController } from '@osmova/design-system'

createDesignController({ mode: 'system', variant: 'zen', darkClass: 'dark' }).start()
```

### Next.js

`suppressHydrationWarning` is needed because the script changes `<html>` before React hydrates it.

```ts
// app/ods.ts
import type { DesignOptions } from '@osmova/design-system'

export const ODS_OPTIONS: DesignOptions = { mode: 'system', variant: 'zen', darkClass: 'dark' }
```

```tsx
// app/theme.tsx
'use client'
import { useEffect } from 'react'
import { createDesignController } from '@osmova/design-system'
import { ODS_OPTIONS } from './ods'

export const theme = createDesignController(ODS_OPTIONS)

export function Theme() {
  useEffect(() => theme.start(), [])
  return null
}
```

```tsx
// app/layout.tsx
import type { ReactNode } from 'react'
import { themeBootstrapSource } from '@osmova/design-system'
import { ODS_OPTIONS } from './ods'
import { Theme } from './theme'
import './globals.css'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapSource(ODS_OPTIONS) }} />
      </head>
      <body>
        <Theme />
        {children}
      </body>
    </html>
  )
}
```

`globals.css` imports the tokens and your library's theme, as in the sections below. For Nuxt, see [Nuxt UI](#nuxt-ui).

## Library themes

| Export | Content |
| --- | --- |
| `./tailwind` | Tailwind v4 theme with `ods`-namespaced names (`bg-ods-primary`, `rounded-ods-field`) and `ods-<variant>:` / `ods-dark:` variants |
| `./tailwind/dark` | Opt-in: Tailwind's `dark:` follows `data-ods-scheme` |
| `./unocss` | `presetOds()` for UnoCSS with `presetWind4()`: the same utility names and variants as the two entries above |
| `./shadcn/theme.css` | The CSS variables of shadcn/ui, shadcn-vue and shadcn-svelte components, from the ODS tokens |
| `./daisyui` | daisyUI 5 `ods` theme for the plugin path (`themes: false`) |
| `./daisyui/cdn.css` | The same theme for the CDN path, loaded after daisyUI's `themes.css` |
| `./nuxt-ui/theme.css` | Nuxt UI 4 `--ui-*` colours, text, backgrounds, borders and radius, and the focus indicator, from the ODS tokens |
| `./nuxt-ui` | `mergeSkins()` and `odsTwMergeConfig` for Nuxt UI's `app/app.config.ts` |
| `./nuxt-ui/skins/default`, `./nuxt-ui/skins/ink`, `./nuxt-ui/skins/shadcn`, `./nuxt-ui/skins/zen` | One variant's Nuxt UI skin (`ui` data) for `mergeSkins()`; Tier 1 components |
| `./nuxt-ui/skins/default.css`, `./nuxt-ui/skins/ink.css`, `./nuxt-ui/skins/shadcn.css`, `./nuxt-ui/skins/zen.css` | That skin's variables, and the Tailwind `@source` for its classes |

Every entry follows the same `<html>` attributes, so one controller themes several front ends the same way. What each one carries:

| | Colours | Radius | Shadows | Fonts | Spacing and text sizes |
| --- | --- | --- | --- | --- | --- |
| `./tailwind`, `./unocss` | `ods-*` utilities | `rounded-ods-*` | `shadow-ods-*` | page font, `font-mono` | `*-ods-*` utilities |
| `./shadcn/theme.css` | all components | from one base radius | `shadow-2xs` to `shadow-2xl` | page font, headings, `font-mono` | shadcn/ui's own |
| `./daisyui` | all components | box, field, selector | none (`--depth: 0`) | with `./tailwind`, or `cdn.css` | control height only |
| `./nuxt-ui/theme.css` | all components | from one base radius | Nuxt UI's own | with `./tailwind` | Nuxt UI's own |

None of these themes redraws components: the hand-drawn strokes and fill patterns of `ink` and the relief of `zen` (raised keys,
sunken tracks) come from the Quasar adapter or, on Nuxt UI, from their optional skins. The core loads no font files; load the fonts your variants name yourself.
Where a shadow token is `none` (nearly all of them in `ink` and `term`, `sm` and `4` in `one`), a `shadow-ods-*` class also
cancels a `ring-*` class on the same element; the shadcn/ui bridge does not have this limit.

## Tailwind v4

```css
/* style.css */
@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/tailwind/dark"; /* optional: `dark:` follows the active scheme */
```

Then start the controller: it sets the variant and scheme on `<html>`.

```ts
// main.ts
import { createDesignController } from '@osmova/design-system'
import './style.css'

export const theme = createDesignController({ mode: 'system', variant: 'zen' })
theme.start()
```

This adds utilities such as `bg-ods-primary` and `rounded-ods-field`. Tailwind's own colours and sizes stay as they are, but its
default body and monospace fonts become the design system's.

## daisyUI

You need Tailwind CSS 4 and daisyUI 5.8 (5.8.3 or later). Turn off daisyUI's own themes and import the ODS theme last:

```css
/* style.css */
@import "@osmova/design-system/css";
@import "tailwindcss";
@plugin "daisyui" {
  themes: false;
}
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/tailwind/dark";
@import "@osmova/design-system/daisyui";
```

Start the controller as for [Tailwind](#tailwind-v4). daisyUI's components keep their own structure and take the ODS colours,
corner radii, field size and border width.

## daisyUI without a build

```html
<!doctype html>
<html lang="en" data-ods-default-variant="zen" data-ods-default-mode="system">
<head>
  <script src="https://cdn.jsdelivr.net/npm/@osmova/design-system@1.0.0-alpha.4/dist/bootstrap.js"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@osmova/design-system@1.0.0-alpha.4/dist/css/tokens.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/daisyui@5.8.3/daisyui.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/daisyui@5.8.3/themes.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@osmova/design-system@1.0.0-alpha.4/daisyui/cdn.css">
</head>
<body>
  <button class="btn btn-primary">Save</button>
</body>
</html>
```

The script sets the variant and scheme on `<html>` before the first paint. It must stay in the head, before the stylesheets.
`cdn.css` must come after daisyUI's `themes.css`. To let people switch, load the controller from the Runtime section.

## shadcn/ui, shadcn-vue, shadcn-svelte

`@osmova/design-system/shadcn/theme.css` themes components copied by the shadcn command-line tools, without editing them.
One file serves the three libraries, because they share the same CSS variables and Tailwind CSS v4. It is not the ODS variant
named `shadcn`: the bridge works in all eight variants, and `shadcn` is the one that looks like shadcn/ui's own default theme.

Add two imports to the `globals.css` (or `index.css`, `app.css`) that `init` wrote, and keep the rest of the file:

```css
@import "@osmova/design-system/css";
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css"; /* if `init` wrote it */
@import "@osmova/design-system/shadcn/theme.css";
```

The bridge outweighs the `:root` and `.dark` values of that file, so its place among the imports does not matter. Then start
the controller with `darkClass: 'dark'`: the generated file declares `dark:` on the `.dark` class, and this keeps that class on
the ODS scheme. Remove any other theme switcher (`next-themes`, `mode-watcher`, `useColorMode`): it would write the same class.

React:

```tsx
// src/main.tsx
import { createDesignController } from '@osmova/design-system'

export const theme = createDesignController({ mode: 'system', variant: 'zen', darkClass: 'dark' })
theme.start()
// later: theme.set({ variant: 'ink', mode: 'dark' })
```

Vue:

```ts
// src/main.ts
import { createDesignSystem } from '@osmova/design-system/vue'

createApp(App).use(createDesignSystem({ mode: 'system', variant: 'zen', darkClass: 'dark' })).mount('#app')
```

Svelte:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { onMount } from 'svelte'
  import { createDesignController } from '@osmova/design-system'

  let { children } = $props()
  const theme = createDesignController({ mode: 'system', variant: 'zen', darkClass: 'dark' })
  onMount(() => { theme.start(); return () => theme.destroy() })
</script>

{@render children()}
```

With server rendering, put `themeBootstrapSource()` with the same options in an inline head script, as in the Nuxt UI section:
until `<html>` has its `data-ods-*` attributes, the page keeps shadcn/ui's own look. See [Before the first paint](#before-the-first-paint).

- `accent` is shadcn/ui's hover and selection wash, and reads `--ods-surface-3`, not the ODS accent colour. For ODS role
  colours, add `./tailwind` and use `bg-ods-accent`.
- `primary` is the solid fill. `text-primary` reads the text-grade `--ods-fg-primary`, so links stay legible in `term`.
- `bg-input` and `bg-destructive` read fill-grade colours; `border-input`, `border-destructive` and `text-destructive` read `--input` and `--destructive`.
- `shadow-sm`, `shadow-md` and the other sizes are the ODS shadows; a shadow colour or opacity class (`shadow-red-500`, `shadow-md/50`) has no effect on them.
- `--radius` is the control radius; cards and dialogs use shadcn/ui's multiples of it, not `--ods-radius-box`.
- The page font and `font-heading` follow ODS. If you use the `font-sans` class itself, delete the `--font-sans` line of the generated file.
- On `ink` every role but `destructive` is the same ink, charts included; elsewhere some of the five chart colours can be equal.
- To change one value, set the ODS token, or the shadcn/ui variable in an `html[data-ods-variant]` rule after the import.

Computed from the shipped values, in every variant, palette and scheme: text on its surface reaches 4.5:1, error text on its
resting wash included, and the opaque focus edge, the thumb of a switch that is on, the invalid edge in light and the chart
colours 3:1. What shadcn/ui paints at partial opacity in other states is not covered: the wide ring around the focus edge
(2.1:1 in `default` light), muted text on the `accent` wash (3.9:1 in `glass`, 4.4:1 in `default` light), the invalid edge
in dark (2.3:1 in `shadcn`), the label of a hovered destructive button in light (3.8:1 in `shadcn`). An inactive tab
(`text-foreground/60`) is under 4.5:1 in light in every variant but `shadcn` and black `ink` (2.8:1 in `default`), and so is
the label of a hovered primary button (`bg-primary/80`) in some variants (3.6:1 in `default`). A destructive button draws
its focus at 20 to 40% opacity. Field edges are under 3:1 in `default`, `win`, `shadcn` and `zen`, and the track of a switch
that is off in most variants, as in shadcn/ui. In `term` light, a checked checkbox or switch is 1.5:1 against the page: its
mark or thumb carries the state.

## UnoCSS

```bash
pnpm add -D unocss @unocss/preset-wind4
```

```ts
// uno.config.ts
import { defineConfig, presetWind4 } from 'unocss'
import { presetOds } from '@osmova/design-system/unocss'

export default defineConfig({
  presets: [presetWind4({ preflights: { reset: true } }), presetOds()],
})
```

```ts
// vite.config.ts
import UnoCSS from 'unocss/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [UnoCSS()] }) // next to your framework's plugin
```

```ts
// main.ts
import { createDesignController } from '@osmova/design-system'
import '@osmova/design-system/css'
import 'virtual:uno.css'

createDesignController({ mode: 'system', variant: 'zen' }).start()
```

`bg-ods-primary`, `rounded-ods-field`, `h-ods-control-md`, `text-ods-body`, `shadow-ods-md`, `ods-zen:` and `ods-dark:` mean what they
mean in Tailwind, because both are generated from one table. `dark:` and `not-dark:` always follow `data-ods-scheme` here; `light:` and `.dark:`
stay `presetWind4`'s own. As with that preset's `dark:`, a utility under one of these variants outweighs a plain or `md:` one and
weighs as much as a `hover:` one, where Tailwind goes by order. When two of them set the same property, stack them:
`ods-zen:dark:bg-ods-bg-card`, `dark:hover:bg-ods-bg-card-hover`. The default font and `font-mono` read the ODS fonts. Only `presetWind4` is supported, not `presetWind3`. `group-dark:`, `group-ods-zen:` and other `group-*` or `peer-*` forms of these variants exist only in Tailwind.

## Headless libraries

Radix, Base UI and Reka UI ship behaviour without styles, so they need no ODS adapter: put the Tailwind classes on their parts.

```css
@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind";
```

Start the controller as in [Runtime](#runtime). The parts used here carry the same ARIA and data attributes in the three libraries, so one set of classes serves them all:

```ts
// classes.ts
export const SWITCH = 'group inline-flex h-6 w-10 shrink-0 items-center rounded-ods-full border border-ods-stroke-strong bg-ods-surface-0 px-[3px] aria-checked:bg-ods-primary data-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ods-stroke-focus'
export const THUMB = 'block size-4 rounded-ods-full bg-ods-stroke-strong ltr:group-aria-checked:translate-x-4 rtl:group-aria-checked:-translate-x-4 group-aria-checked:bg-ods-text-on-primary forced-colors:bg-[ButtonText]!'
```

Radix:

```tsx
import { Switch } from 'radix-ui'
import { SWITCH, THUMB } from './classes'

<Switch.Root aria-label="Wifi" className={SWITCH}><Switch.Thumb className={THUMB} /></Switch.Root>
```

Base UI:

```tsx
import { Switch } from '@base-ui/react/switch'
import { SWITCH, THUMB } from './classes'

<Switch.Root aria-label="Wifi" className={SWITCH}><Switch.Thumb className={THUMB} /></Switch.Root>
```

Reka UI:

```vue
<script setup>
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { SWITCH, THUMB } from './classes'
</script>

<template>
  <SwitchRoot aria-label="Wifi" :class="SWITCH"><SwitchThumb :class="THUMB" /></SwitchRoot>
</template>
```

[`apps/sandbox-headless`](https://github.com/Osmova/design-system/tree/develop/apps/sandbox-headless) has one page per library with
buttons, text fields, a select, checkboxes, switches, tabs, a menu, a popover and a dialog, and
[one file of classes](https://github.com/Osmova/design-system/blob/develop/apps/sandbox-headless/src/classes.ts) to copy. It is an example, not a package entry.

- Popups render at the end of `<body>`. They are themed because the controller sets its attributes on `<html>`.
- Put `isolate` on your app root, as Base UI's setup guide asks, so that no `z-index` in the page covers a popup.
- Use `border-ods-stroke-strong` for control edges. `border-ods-border` is for dividers and popups: it reaches 3:1 only in `term`.
- Keep that border on a checked control: in `term` light the primary fill alone is 1.49:1 against the page.
- `bg-ods-surface-2` is at most 1.37:1 against the popup, so the highlighted option or menu item also needs its outline.

Tested in every variant, in light and dark, with the default palettes: the three pages paint the same colours, enabled text reaches 4.5:1, and focus outlines, control edges
(the filled button has none), check marks and switch thumbs 3:1.

## Nuxt UI

Step-by-step consumer contract (install, `nuxt generate`, fonts, what not to do), proven by a minimal
fixture app: [`docs/nuxt-ui-consumer.md`](https://github.com/Osmova/design-system/blob/develop/packages/core/docs/nuxt-ui-consumer.md).

Tested with Nuxt 4.7.1, Nuxt UI 4.13.2 and Tailwind CSS 4.3.5, from the packed package, SSR and client-only routes.
`@nuxt/ui` is not a peer dependency: no ODS entry imports anything from Nuxt UI, they only produce CSS and config.
Every variant works at theme level: Nuxt UI components keep their own shapes and read the ODS colours, surfaces,
borders and control radius through the `--ui-*` variables. A skin also restyles component geometry and states,
only in its own variant, except under forced colours (see "Overriding a skinned part"); the `default`, `ink`,
`shadcn` and `zen` skins cover the 18 Tier 1 components.
The skins' `--_ods-nx-*` variables are private to the skin layer, not a consumer API: they may change in any release.

ODS owns colour mode. Turn off Nuxt UI's (do not install `@nuxtjs/color-mode`), put the bootstrap in the head and
install the Vue plugin with the same options:

```ts
// nuxt.config.ts
import { themeBootstrapSource } from '@osmova/design-system'

const ODS_OPTIONS = { darkClass: 'dark' } // Nuxt UI's `dark:` variant reads `.dark` on <html>

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/main.css'],
  ui: { colorMode: false },
  app: {
    head: { script: [{ key: 'ods-bootstrap', innerHTML: themeBootstrapSource(ODS_OPTIONS), tagPriority: 'critical' }] },
  },
})
```

```ts
// app/plugins/ods.ts: universal, so server and client render the same theme until hydration ends
import { createDesignSystem } from '@osmova/design-system/vue'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createDesignSystem({ darkClass: 'dark' }))
})
```

Import order matters: the bridge must come after Nuxt UI.

```css
/* app/assets/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "@osmova/design-system/css";
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/nuxt-ui/theme.css";
```

To ship only some variants, replace the `css` line as described in [Tokens](#tokens).

`./tailwind` is optional; it adds the `ods`-namespaced utilities. If you use them in Nuxt UI's `ui` props or
`app/app.config.ts`, register them with Nuxt UI's class merge so `text-ods-caption` is not taken for a colour:

```ts
// app/app.config.ts
import { mergeSkins } from '@osmova/design-system/nuxt-ui'

export default defineAppConfig({ ui: mergeSkins([], { /* your own ui config */ }) })
```

To skin a variant, merge its skin and import its CSS (each skin you merge needs its CSS):

```ts
// app/app.config.ts
import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'

export default defineAppConfig({ ui: mergeSkins([defaultSkin], { /* your own ui config */ }) })
```

```css
/* app/assets/main.css, after the lines above */
@import "@osmova/design-system/nuxt-ui/skins/default.css";
```

The `ink` skin draws with a pen: frames, field lines, checks and washes are SVG drawings held in `skins/ink.css`, used as
border images and masks. It also covers SelectMenu, InputMenu, InputNumber, ContextMenu, Popover, Slideover, Toast, Slider,
Listbox, CommandPalette, NavigationMenu and Pagination. Things to know:

- Its font is Literata, which the package does not bundle: load it in your app, or the text falls back to a system serif.
- Every role but `error` shares one ink. `success`, `info`, `warning` and `error` get a drawn sign or a pattern, and a part with
  its own icon shows that icon instead of the sign.
- A solid `error` button is paper with a red frame and red text, not a red fill.
- An open or chosen button has a grey wash on a bold base line; a pressed one has no such line. The states are `aria-expanded`,
  `aria-pressed` or `aria-selected` `="true"`, `aria-current="page"` (no other value), `data-state` `on`, `checked` or `open`, and
  `data-selected="true"`.
- A focused field has a bold line and no outline; the outline comes back under more contrast and forced colours.
- Buttons of a FieldGroup keep a small gap, since drawn frames cannot be joined.
- A border utility does not remove a drawn frame: use `[border-image-source:none]!`. It is important because hover, open and
  disabled have a frame of their own, and names the source because Lightning CSS, which minifies a Nuxt build, drops
  `border-image: none`.

Overriding a skinned part: change the ODS tokens (`--ods-*`), which the skins read, or pass ordinary utilities in
`class`, `:ui` or your `ui` config. A skin class is unprefixed, so your utility for the same property replaces it
through the class merge, in every variant. The skins scope their styles to their own variants and use at
most 2 variant-prefixed classes per component (the `default`, `ink`, `shadcn` and `zen` skins use none).
A button at any depth inside a field (InputNumber's, or one in a `leading` or `trailing` slot) takes its size from its
padding and content, as in Nuxt UI, not from the skin's control height; an ordinary utility (`class="h-6"`) resizes it.
The content of a popup opened from such a slot keeps the skin's sizes, also with `:portal="false"`.
Under forced colours only, a merged skin also acts on the variants it does not style: its `forced-colors:` classes redraw
the edges, fills, marks and icons that the mode drops, so `win`, for example, gets a bar on the current page of a
Pagination and a filled Progress. An ordinary utility does not override these: use a `forced-colors:` one, important
(`forced-colors:bg-[Mark]!`) for the fills of Progress, Slider, Checkbox, RadioGroup and Tabs.
The `ink` and `zen` skins draw the whole track of a Slider with a fine 3:1 line. A Progress keeps a pale track, under 3:1:
write its value beside it, or give the track the same line with `:ui="{ base: 'inset-ring inset-ring-ods-stroke-strong' }"`.
Nuxt UI has no Spinner component: the loading glyph is Nuxt UI's `loadingIcon`, sized and coloured by its host.

### Native checkboxes

For rendered Markdown or other HTML where you cannot use `UCheckbox`, add `ods-native-checkbox` to the input.
Import `nuxt-ui/theme.css` and the CSS of the skin you want to use. The class uses the active variant’s paint;
inputs without the class are untouched. It starts at `1em` square: set both dimensions to resize it.

```html
<label><input type="checkbox" class="ods-native-checkbox" style="width: 20px; height: 20px" checked> Draft reviewed</label>
```

Set the input’s `indeterminate` DOM property for a mixed state. Forced colours and print use the browser’s widget.
If you use a Content Security Policy, allow `data:` in `img-src` for the SVG masks used by the marks.

### Zen: relief, states and palettes

What you press is raised, what you fill in is sunken, what floats is higher, and what is pressed, ticked or chosen has gone
down. Cards, buttons and fields have no line at rest. Checkboxes, radios and switches keep an edge of 3:1 or more, and
increased contrast restores stronger control edges. Forced colours restore outlines on fields, checkboxes and radios, but not every
component has an edge. Hover lifts a raised part and lightens it, or gives a row a quiet grey; it never takes the warning colour.
For a card of your own that can be pressed, use `bg-ods-bg-card hover:bg-ods-bg-card-hover` (`--ods-bg-card-hover`):
`bg-elevated` is darker than the card, so it would look sunken. A chosen part uses powder rose. Only the rose and the inset shadow mark some selected buttons
in dark mode at ordinary contrast. On that rose, muted text takes the main text colour, because muted would fall under 4.5:1 in dark.

The colours are a palette, apart from the design: `zenPalette` in the options (`calm`, the only one today), stored with the
rest and written as `data-ods-zen-palette` on zen only. Shapes, relief and states do not change with it.

`--ods-kind-blue-*`, `--ods-kind-lilac-*` and `--ods-kind-rose-*` give an app three pastels for its own categories: a `soft`
fill and an `ink` readable on it (4.5:1 or more), in light and dark, in every variant. They carry no status: pair them with an icon or a word.

Under a strict CSP, allow the bootstrap by its hash. It is the same string for the same options and package
version, so compute the hash in `nuxt.config.ts` and it follows upgrades. Do not hard-code it: it can change with any
release, as in `1.0.0-alpha.2`, where the script became minified.

```ts
import { createHash } from 'node:crypto'

const ODS_BOOTSTRAP = themeBootstrapSource(ODS_OPTIONS)
const ODS_BOOTSTRAP_HASH = `'sha256-${createHash('sha256').update(ODS_BOOTSTRAP).digest('base64')}'`
// script-src: your nonce or hashes for Nuxt's own scripts, ODS_BOOTSTRAP_HASH, then 'strict-dynamic'
```

Nuxt's own inline scripts need their own nonce or hashes; that is not part of ODS. The hash path is tested with
`script-src 'nonce-…' 'sha256-…' 'strict-dynamic'`. Loading `@osmova/design-system/bootstrap.js` as an external
script, with the options as `data-ods-*` attributes on `<html>`, works under `script-src 'self'` in the core tests
but is not tested in a Nuxt app.

The bridge applies on `<html>` only: Nuxt UI's nested `.dark` / `.light` regions are not supported.
It gives every enabled action, outside any `aria-disabled="true"` group, a hand cursor, from `@layer base` at zero specificity: a `cursor-*` class or a rule of your
own replaces it. It leaves links out: the browser gives them the hand itself, and WebKit still reports their cursor as `auto`. A PageCard or User with only an `onClick` renders a plain `<div>` and gets none: add `cursor-pointer`.
It also draws the keyboard focus indicator of Nuxt UI parts (`[data-slot]:focus-visible`), on every variant and skin:
outline colour and ring colour `--ods-stroke-focus`, outline width `--ods-focus-ring-width`, offset
`--ods-focus-ring-offset` but at least 1px, so the outline never merges with a solid fill. A focused invalid field keeps
`--ods-stroke-error` on its edge inside the outline, also when `aria-invalid` is on its group (PinInput, RadioGroup).
Menu and listbox items (dropdown and context menus, select, select and input menus, listbox, command palette) draw the
same outline inside their edge, because their popup or list clips it, on the item that has keyboard focus or, while a
text field drives the list, on its active option. Any other highlighted item, under the pointer or in a list without
focus, draws none outside forced colours (described below). In `ink` and `zen` that holds for any item under the
pointer, also the active option of a list driven by a text field or a menu opened from the keyboard, as long as the
pointer moved last: the first key pressed brings the outline back. The Vue plugin (`createDesignSystem`) tells the two
apart with a `data-ods-pointer` attribute on `<html>`; without the plugin the outline stays under the pointer. The
first move of a pointer only tells where it is, so the outline leaves at the second; a finger, or a pen that touches
the screen, never hides it. In the other variants there is one exception: in a menu opened from the keyboard, moving
the pointer onto a disabled item leaves the outline on the previous item, because Reka UI moves focus to the menu and
keeps that item highlighted. An InputMenu whose `portal` targets an element inside another component's
`data-slot="root"`, away from its input, draws no outline
on its active option; the default portal and `:portal="false"` are fine. The rules sit in `@layer utilities` above Nuxt
UI's `focus-visible:` classes, so change the indicator through those tokens, not `ui` classes. The selector is any
`[data-slot]` element: in an ODS-themed app it also restyles the focus outline of other components that use `data-slot`,
such as shadcn-vue's.
Browser-tested at 3:1 or more, on every variant, shadcn base colour and accent, ink colour and scheme: primary and
neutral Button (solid, outline, ghost, and soft in primary), Input, Textarea, Select, Checkbox, RadioGroup, Switch and
Tabs, an invalid Input, Select, PinInput and RadioGroup, and the items of DropdownMenu, Select and SelectMenu. For the
same parts, on the `default` variant in the light scheme only, the tests also check the painted pixels at the middle of
each side, with and without forced colours. Which item shows the outline is tested on DropdownMenu, SelectMenu,
InputMenu, Listbox and CommandPalette, on `default` light. Parts that draw the focus of an element inside them (Nuxt UI's
`has-focus-visible:` and `has-[…:focus-visible]:` classes) get the same outline on that wrapper, tested the same way:
InputTags, InputMenu with `multiple`, InputDate, InputTime, InputRating, a filtered Listbox, a card Checkbox or RadioGroup,
ChatPrompt, a card ChatTool, and a linked User, PageFeature, PageCard, BlogPost, prose Card and prose Callout. A linked
Banner draws it inside its edge, in the page colour, because it is a solid fill. A Listbox and a card therefore show the
outline in addition to that of the item or box inside them. A focus colour class on such a wrapper (for example
`has-focus-visible:ring-red-500`) no longer applies, as on simple fields; `has-focus-visible:outline-none` does. Other
parts are not tested, and those that draw focus on a pseudo-element (such as NavigationMenu and Tree) keep Nuxt UI's own
indicator.

Without a skin, on `zen` the edges of input and select fields, unchecked checkboxes and radios, and the track of a switch that is off, read
`--ods-stroke-strong` (4.03:1 against the page in light, 4.24:1 in dark), because zen's `--ods-field-border` and
`--ods-surface-3` are under 3:1. The bridge rebinds `--ui-border-accented` and `--ui-bg-accented` on those controls, and
resets the first on what they contain: neutral buttons, badges and tags, inside a field or not, and progress tracks keep
the mapped colours. A button that an app gives `aria-haspopup="listbox"` counts as a select and gets the strong edge.

On `zen` and `ink`, whose dividers are pale, the edges of FileUpload, Listbox, ChatPrompt (`outline` and `subtle`) and a
radio or checkbox card or table with `indicator="hidden"` read `--ods-stroke-strong` too: 3:1 or more on zen and 9.4:1 or
more on ink, on `--ods-surface-0` to `--ods-surface-3`, in both schemes and every ink colour. The bridge rebinds
`--ui-border` on those controls, with `--ui-border-accented` for a card's hover edge, and resets both on what they contain.
Dividers, cards, tables and cards that show their indicator keep the pale `--ods-border`; the `ink` skin draws the edge of
those choice cards at 3:1 or more. A disabled control keeps the strong
edge at Nuxt UI's reduced opacity, and a checked card Nuxt UI's half-strength role colour,
which in primary computes to about 2.2:1 in light on `zen` and 2.7:1 on charcoal and navy `ink`; `highlight` gives it the full colour. On the
other variants these edges stay `--ods-border`. Nuxt UI blurs what is behind a ChatPrompt, its own edge included, so the
stronger edge leaves a faint halo inside its rounded corners.

Under forced colours, which drop the shadow that draws an edge, an outline replaces it on fields, checkboxes and radios in
`default`, `ink`, `shadcn` and `zen` (thicker when invalid, grey when disabled), and on Listbox and ChatPrompt in zen and ink.
The highlighted item of a menu or listbox and the trigger of an open submenu draw one too in those four variants.

These variables are set on the control itself, so a value set on `<html>` or on any container no longer reaches it, nor
does one set through `class` where Nuxt UI puts `class` on a wrapper (Input, Textarea, Checkbox, Switch…). The tags,
buttons and badges inside a field, and what a control above contains, ignore a container's value too. To change the
edge everywhere, set `--ods-stroke-strong`; for one control, use its base slot:
`<UInput :ui="{ base: '[--ui-border-accented:red]' }" />`, or a `ring-*` class there. FileUpload takes `--ui-border` on
its `base` slot; Listbox, ChatPrompt and Checkbox cards on `root`, and RadioGroup cards on `item`.
The hover edge of a card is `--ui-border-accented`, on the same slot.

`--ui-text-dimmed` reads `--ods-field-placeholder`, which equals `--ods-text-muted` in every shipped variant, so dimmed
and muted text look the same: intended, because ODS has no text grade below muted that keeps 4.5:1 against the page.
On `zen` the bridge separates them the other way: `--ui-text-muted` is halfway between `--ods-text` and
`--ods-text-muted` (about 7.5:1 against the page in light, 9.5:1 in dark), so there it is stronger than `--ods-text-muted`.
To go back, set `--ui-text-muted: var(--ods-text-muted)` in an unlayered `html[data-ods-variant=zen]` rule.
A variant that sets a lighter placeholder changes dimmed text with it. `--ui-text-toned` equals `--ui-text` the same way.
On the `ink` variant every role but `error` uses its single ink, so Nuxt UI colour props do not tell them apart. Its
dividers are pencil-light (about 2.1:1 in light, 2.5:1 in dark). For full-ink dividers, set
`--ods-border: var(--ods-stroke-strong)` in an unlayered `html[data-ods-variant=ink]` rule.

The page of a Nuxt UI app is plain: the bridge does not paint `--ods-backdrop`, the page background of the variant. It is one flat colour
on `zen`, where cards and shadows do the work. To paint it, add to your unlayered CSS:

```css
body {
  background: var(--ods-backdrop);
  background-attachment: fixed;
}
```

A variant that wants a light behind the page sets its own backdrop, for instance:

```css
[data-ods-variant=zen] {
  --ods-backdrop: radial-gradient(circle at 100% -4rem, var(--ods-kind-blue-soft), transparent 29rem) var(--ods-surface-1);
}
```

## Sass

`@osmova/design-system/scss` forwards the token value maps and the variant registry. The other `./scss/<module>`
exports are adapter-internal: they serve the Quasar adapter's Sass, are not a stable API, and may change in any
release.

## License

MIT
