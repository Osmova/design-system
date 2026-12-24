# Changelog

All notable changes to `@osmova/design-system` will be documented in this file. Changes up to 1.0.0-alpha.2 are in the
[changelog of the Quasar package](https://github.com/Osmova/design-system/blob/develop/packages/quasar/CHANGELOG.md).

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- **shadcn/ui bridge** — `@osmova/design-system/shadcn/theme.css` themes unmodified shadcn/ui, shadcn-vue and shadcn-svelte
  components in all eight variants, in light and dark. It is separate from the ODS variant named `shadcn`.
- **UnoCSS preset** — `@osmova/design-system/unocss` exports `presetOds()`, which gives `presetWind4()` the utilities and
  variants of the Tailwind theme. `@unocss/preset-wind4` is an optional peer dependency.
- **Headless library examples** — `apps/sandbox-headless` styles Radix, Base UI and Reka UI parts with the ODS Tailwind
  classes only, from one shared file of class strings. They are examples to copy: there is no new package entry.

### Changed

- **daisyUI 5.8.3 or later is required**: the optional peer dependency goes from `~5.7.50` to `~5.8.3`. Upgrade daisyUI with this
  package.

### Fixed

- **Pale control edges on Nuxt UI, `ink` and `zen`** — FileUpload, Listbox, ChatPrompt and radio or checkbox cards with a hidden indicator now have an edge of 3:1 or more; dividers, cards and tables stay light.
