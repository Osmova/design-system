# Osmova Design System

> **1.0.0-alpha.** The 1.0 line is in development; the 0.x `quasar-design-system` package stays available.

Design tokens, framework skins and a runtime theme controller with light/dark/system schemes and variants.

[Site and live examples](https://ds.osmova.com/)

| Path | Content |
|---|---|
| [`packages/core`](packages/core/README.md) | `@osmova/design-system`, the tokens, runtime and themes for Tailwind, UnoCSS, daisyUI, shadcn/ui and Nuxt UI |
| [`packages/quasar`](packages/quasar/README.md) | `@osmova/quasar-design-system`, the Quasar 2 package |
| `apps/gallery` | public site (core, adapters, Quasar examples) and Playwright visual gate (private) |
| `apps/storybook` | Storybook catalog (private) |
| `apps/sandbox-daisyui` | Tailwind and daisyUI test app (private) |
| `apps/sandbox-shadcn` | shadcn/ui, shadcn-vue and shadcn-svelte test app (private) |
| `apps/sandbox-headless` | Radix, Base UI and Reka UI examples to copy (private) |
| `apps/sandbox-nuxt` | Nuxt UI test app on the packed core, with SSR (private) |
| `apps/consumer-nuxt-zen` | Nuxt UI app that follows the [consumer guide](packages/core/docs/nuxt-ui-consumer.md) (private) |
| `examples/shadcn-reference` | pinned upstream shadcn-vue reference (private) |
| `scripts/rename-map.json` | 0.x → 1.0 rename map (`qds` → `ods`) |

```bash
pnpm install
pnpm build
pnpm gallery:test
```

Releases use [changesets](https://github.com/changesets/changesets) in `alpha` pre mode: `pnpm changeset`, then `pnpm changeset version`.

MIT licensed.
