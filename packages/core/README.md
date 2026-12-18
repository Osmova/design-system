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

- `@osmova/design-system/vue`: `createDesignSystem()` plugin and `useDesignSystem()` composable.
- `themeBootstrap()` returns an inline head script that applies the same choice before first paint;
  `@osmova/design-system/bootstrap.js` is the same script as a file, for a strict CSP.

## Library themes

| Export | Content |
| --- | --- |
| `./tailwind` | Tailwind v4 theme with `ods`-namespaced names (`bg-ods-primary`, `rounded-ods-field`) and `ods-<variant>:` / `ods-dark:` variants |
| `./tailwind/dark` | Opt-in: Tailwind's `dark:` follows `data-ods-scheme` |
| `./daisyui` | daisyUI 5 `ods` theme for the plugin path (`themes: false`) |
| `./daisyui/cdn.css` | The same theme for the CDN path, loaded after daisyUI's `themes.css` |

## Sass

`@osmova/design-system/scss` forwards the token value maps and the variant registry. The other `./scss/<module>`
exports are adapter-internal: they serve the Quasar adapter's Sass, are not a stable API, and may change in any
release.

## License

MIT
