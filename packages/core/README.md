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

Tokens live in `@layer ods.tokens` and switch on attributes of `<html>`: `data-ods-variant`, `data-ods-scheme`,
and `data-ods-shadcn-base-color`, `data-ods-shadcn-accent` or `data-ods-ink` where they apply. The runtime writes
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

## Library themes

| Export | Content |
| --- | --- |
| `./tailwind` | Tailwind v4 theme with `ods`-namespaced names (`bg-ods-primary`, `rounded-ods-field`) and `ods-<variant>:` / `ods-dark:` variants |
| `./tailwind/dark` | Opt-in: Tailwind's `dark:` follows `data-ods-scheme` |
| `./daisyui` | daisyUI 5 `ods` theme for the plugin path (`themes: false`) |
| `./daisyui/cdn.css` | The same theme for the CDN path, loaded after daisyUI's `themes.css` |
| `./nuxt-ui/theme.css` | Nuxt UI 4 `--ui-*` colours, text, backgrounds, borders and radius, and the focus indicator, from the ODS tokens |
| `./nuxt-ui` | `mergeSkins()` and `odsTwMergeConfig` for Nuxt UI's `app.config.ts` |
| `./nuxt-ui/skins/default`, `./nuxt-ui/skins/shadcn` | One variant's Nuxt UI skin (`ui` data) for `mergeSkins()`; Tier 1 components |
| `./nuxt-ui/skins/default.css`, `./nuxt-ui/skins/shadcn.css` | That skin's variables, and the Tailwind `@source` for its classes |

## Nuxt UI

Step-by-step consumer contract (install, `nuxt generate`, fonts, what not to do), proven by a minimal
fixture app: [`docs/nuxt-ui-consumer.md`](https://github.com/Osmova/design-system/blob/develop/packages/core/docs/nuxt-ui-consumer.md).

Tested with Nuxt 4.7.1, Nuxt UI 4.13.2 and Tailwind CSS 4.3.5, from the packed package, SSR and client-only routes.
`@nuxt/ui` is not a peer dependency: no ODS entry imports anything from Nuxt UI, they only produce CSS and config.
Every variant works at theme level: Nuxt UI components keep their own shapes and read the ODS colours, surfaces,
borders and control radius through the `--ui-*` variables. A skin also restyles component geometry and states,
only in its own variant; the `default` and `shadcn` skins cover the 18 Tier 1 components.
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

`./tailwind` is optional; it adds the `ods`-namespaced utilities. If you use them in Nuxt UI's `ui` props or
`app.config.ts`, register them with Nuxt UI's class merge so `text-ods-caption` is not taken for a colour:

```ts
// app.config.ts
import { mergeSkins } from '@osmova/design-system/nuxt-ui'

export default defineAppConfig({ ui: mergeSkins([], { /* your own ui config */ }) })
```

To skin a variant, merge its skin and import its CSS (each skin you merge needs its CSS):

```ts
// app.config.ts
import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'

export default defineAppConfig({ ui: mergeSkins([defaultSkin], { /* your own ui config */ }) })
```

```css
/* app/assets/main.css, after the lines above */
@import "@osmova/design-system/nuxt-ui/skins/default.css";
```

Overriding a skinned part: change the ODS tokens (`--ods-*`), which the skins read, or pass ordinary utilities in
`class`, `:ui` or your `ui` config. A skin class is unprefixed, so your utility for the same property replaces it
through the class merge, in every variant. The skins add no CSS rules outside their classes and variables, and use at
most 2 variant-prefixed classes per component (the `default` and `shadcn` skins use none).
Nuxt UI has no Spinner component: the loading glyph is Nuxt UI's `loadingIcon`, sized and coloured by its host.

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
It also draws the keyboard focus indicator of Nuxt UI parts (`[data-slot]:focus-visible`), on every variant and skin:
outline colour and ring colour `--ods-stroke-focus`, outline width `--ods-focus-ring-width`, offset
`--ods-focus-ring-offset` but at least 1px, so the outline never merges with a solid fill. A focused invalid field keeps
`--ods-stroke-error` on its edge inside the outline, also when `aria-invalid` is on its group (PinInput, RadioGroup).
Menu and listbox items (dropdown and context menus, select, select and input menus, listbox, command palette) draw the
same outline inside their edge, because their popup or list clips it, on the item that has keyboard focus or, while a
text field drives the list, on its active option. Any other highlighted item, under the pointer or in a list without
focus, draws none, with one exception: in a menu opened from the keyboard, moving the pointer onto a disabled item
leaves the outline on the previous item, because Reka UI moves focus to the menu and keeps that item highlighted. An
InputMenu whose `portal` targets an element inside another component's `data-slot="root"`, away from its input, draws no
outline on its active option; the default portal and `:portal="false"` are fine. The rules sit in `@layer utilities`
above Nuxt UI's `focus-visible:` classes, so change the indicator through those tokens, not `ui` classes. The selector
is any `[data-slot]` element: in an ODS-themed app it also restyles the focus outline of other components that use
`data-slot`, such as shadcn-vue's.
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

On `zen` the edges of input and select fields, unchecked checkboxes and radios, and the track of a switch that is off, read
`--ods-stroke-strong` (4.83:1 against the page in light, 5.05:1 in dark), because zen's `--ods-field-border` and
`--ods-surface-3` are under 3:1. The bridge rebinds `--ui-border-accented` and `--ui-bg-accented` on those controls, and
resets the first on what they contain: neutral buttons, badges and tags, inside a field or not, and progress tracks keep
the mapped colours. A button that an app gives `aria-haspopup="listbox"` counts as a select and gets the strong edge.
FileUpload, Listbox, ChatPrompt and a radio or checkbox card with `indicator="hidden"` read `--ui-border`, which stays
under 3:1. Under forced colours, which drop the shadow these edges are drawn with, zen fields, checkboxes and radios draw
an outline instead.

These two variables are set on the control itself, so a value set on `<html>` or on any container no longer reaches it, nor
does one set through `class` where Nuxt UI puts `class` on a wrapper (Input, Textarea, Checkbox, Switch…). The tags,
buttons and badges inside a field ignore a container's `--ui-border-accented` too. To change the
edge everywhere, set `--ods-stroke-strong`; for one control, use its base slot:
`<UInput :ui="{ base: '[--ui-border-accented:red]' }" />`, or a `ring-*` class there.

`--ui-text-dimmed` reads `--ods-field-placeholder`, which equals `--ods-text-muted` in every shipped variant, so dimmed
and muted text look the same: intended, because ODS has no text grade below muted that keeps 4.5:1 against the page.
On `zen` the bridge separates them the other way: `--ui-text-muted` is halfway between `--ods-text` and
`--ods-text-muted` (about 8.4:1 against the page in light, 9.1:1 in dark), so there it is stronger than `--ods-text-muted`.
To go back, set `--ui-text-muted: var(--ods-text-muted)` in an unlayered `html[data-ods-variant=zen]` rule.
A variant that sets a lighter placeholder changes dimmed text with it. `--ui-text-toned` equals `--ui-text` the same way.
On the `ink` variant every role but `error` uses its single ink, so Nuxt UI colour props do not tell them apart. Its
dividers are pencil-light, so FileUpload, Listbox, ChatPrompt and cards with `indicator="hidden"`, which read `--ui-border`,
have an edge under 3:1 (about 2.1:1 in light, 2.5:1 in dark). For full-ink edges and dividers, set
`--ui-border: var(--ods-stroke-strong)` in an unlayered `html[data-ods-variant=ink]` rule.

## Sass

`@osmova/design-system/scss` forwards the token value maps and the variant registry. The other `./scss/<module>`
exports are adapter-internal: they serve the Quasar adapter's Sass, are not a stable API, and may change in any
release.

## License

MIT
