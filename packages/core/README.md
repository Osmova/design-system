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
| `./nuxt-ui/theme.css` | Nuxt UI 4 `--ui-*` colours, text, backgrounds, borders and radius from the ODS tokens |
| `./nuxt-ui` | `mergeSkins()` and `odsTwMergeConfig` for Nuxt UI's `app.config.ts` |

## Nuxt UI

Step-by-step consumer contract (tarball install, `nuxt generate`, fonts, what not to do), proven by a minimal
fixture app: [`docs/nuxt-ui-consumer.md`](https://github.com/Osmova/design-system/blob/develop/packages/core/docs/nuxt-ui-consumer.md).

Tested with Nuxt 4.7.1, Nuxt UI 4.13.2 and Tailwind CSS 4.3.5, from the packed package, SSR and client-only routes.
`@nuxt/ui` is not a peer dependency: no ODS entry imports anything from Nuxt UI, they only produce CSS and config.
Every variant works at theme level: Nuxt UI components keep their own shapes and read the ODS colours, surfaces,
borders and control radius through the `--ui-*` variables. Skinned variants, which also restyle component
geometry, are not shipped yet.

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

Under a strict CSP, allow the bootstrap by its hash. It is the same string for the same options and package
version, so compute the hash in `nuxt.config.ts` and it follows upgrades:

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
On the `ink` variant every role but `error` uses its single ink, so Nuxt UI colour props do not tell them apart.

## Sass

`@osmova/design-system/scss` forwards the token value maps and the variant registry. The other `./scss/<module>`
exports are adapter-internal: they serve the Quasar adapter's Sass, are not a stable API, and may change in any
release.

## License

MIT
