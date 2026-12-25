# Changelog

All notable changes to `@osmova/design-system` will be documented in this file. Changes up to 1.0.0-alpha.2 are in the
[changelog of the Quasar package](https://github.com/Osmova/design-system/blob/develop/packages/quasar/CHANGELOG.md).

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- **Token status** — each token in `tokens.json` is marked `stable`, `component` or `internal` in `$extensions.ods.status`.
- **Explicit stylesheet paths** — `./tailwind/theme.css`, `./tailwind/dark.css` and `./daisyui/theme.css`, like the shadcn/ui and
  Nuxt UI themes. Every adapter stylesheet now has a path ending in `.css`.

### Deprecated

- `./tailwind`, `./tailwind/dark` and `./daisyui` still work: use the `.css` paths above.
- `./scss/themes/*` and `./scss/tokens/*` still work. They were always internal to the Quasar package, which now reads
  `./internal/scss/*`. `./scss` is unchanged.

## [1.0.0-alpha.3] — 2026-12-25

### Added

- **shadcn/ui bridge** — `@osmova/design-system/shadcn/theme.css` themes unmodified shadcn/ui, shadcn-vue and shadcn-svelte
  components in all eight variants, in light and dark. It is separate from the ODS variant named `shadcn`.
- **UnoCSS preset** — `@osmova/design-system/unocss` exports `presetOds()`, which gives `presetWind4()` the utilities and
  variants of the Tailwind theme. `@unocss/preset-wind4` is an optional peer dependency.
- **Headless library examples** — `apps/sandbox-headless` styles Radix, Base UI and Reka UI parts with the ODS Tailwind
  classes only, from one shared file of class strings. They are examples to copy: there is no new package entry.
- **Zen skin for Nuxt UI** — merge `@osmova/design-system/nuxt-ui/skins/zen` and import `skins/zen.css` to give the 18 Tier 1
  components zen's raised buttons, sunken fields and soft cards. It is opt-in: without it nothing changes.

### Changed

- **daisyUI 5.8.3 or later is required**: the optional peer dependency goes from `~5.7.50` to `~5.8.3`. Upgrade daisyUI with this
  package.

### Fixed

- **Pale control edges on Nuxt UI, `ink` and `zen`** — FileUpload, Listbox, ChatPrompt and radio or checkbox cards with a hidden indicator now have an edge of 3:1 or more; dividers, cards and tables stay light.
- **Nuxt UI skins in forced colours** (`default`, `shadcn`, `zen`) — buttons, cards, alerts, badges, menus, tooltips and dialogs
  have a visible edge, and the icons of buttons, fields, selects, menus, alerts and badges show.
- **Icon-only buttons are square in the Nuxt UI skins** — in `default` and `shadcn` they were narrower than tall (28 × 40px and
  28 × 36px at the default size), pagination arrows included. They are now as wide as they are tall, so rows of them take more room.
