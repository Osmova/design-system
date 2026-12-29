# Changelog

All notable changes to `@osmova/design-system` will be documented in this file. Changes up to 1.0.0-alpha.2 are in the
[changelog of the Quasar package](https://github.com/Osmova/design-system/blob/develop/packages/quasar/CHANGELOG.md).

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- **Several variants without repeating the base** — import `@osmova/design-system/css/base` once, then
  `css/variant-only/<name>` for each variant you use, in any order. Every token resolves as with `css`. Do not combine
  two `css/variants/*` files: each carries the base, and the second overrides tokens of the first.
- **Ink skin for Nuxt UI** — merge `@osmova/design-system/nuxt-ui/skins/ink` and import `skins/ink.css` for the pen-drawn
  notebook look: fine drawn frames, ruled fields, brush washes and hatched sheets, in the charcoal, black and navy inks. It covers
  the 18 Tier 1 components and the select menus, popups, lists and navigation of a notes app. It is opt-in and can be merged with
  the other skins. An open or chosen button takes a grey wash on a bold base line.

### Changed

- The Nuxt UI Zen skin adds role-tinted hover and pressed states, marks open and selected actions, and extends its styling to navigation, linked cards, slideovers and toasts.
- The Nuxt UI Zen skin gives a linked card a light wash and a deeper shadow under the pointer, centres the text of menu items,
  pads options like menu items, and draws disabled fields, checks and items paler. In dark, popups are lighter than the card
  under them, with a soft edge.
- In dark, the Nuxt UI Zen skin draws no light rim, line or halo on buttons, tabs, checks, cards, navigation and progress bars:
  an active part is a lighter surface with a dark shadow. Increased contrast keeps the strong edges.
- A short accent bar marks the active pill tab of the Nuxt UI Zen skin, in place of a line along the tab. The skin now covers the
  items of the command palette.
- In `ink` and `zen`, `nuxt-ui/theme.css` draws no focus frame on a menu or listbox item under the pointer while the pointer
  moved last. The first key pressed brings it back: the Vue plugin sets `data-ods-pointer` on `<html>` to tell the two apart.
  The Zen skin rounds the frame that the keyboard shows.
- The Ink and Zen skins draw the whole track of a Slider with a fine line of 3:1 or more.

### Fixed

- **`compoundSlots` in the app's `ui`** — `mergeSkins` refused this Nuxt UI option on a component that a skin covers.
- **Shadows of the Nuxt UI skins** — the `default`, `shadcn` and `zen` shadows now replace Nuxt UI's own on dialogs, menus,
  switch thumbs and pill tab thumbs, and zen's on tooltips, option lists, slideovers and toasts. Nuxt UI's used to win.
- **Zen and ink skins merged in one app** — each looks as it does alone, in either merge order, and changing the variant at run
  time needs no reload.
- **Slideover in the Nuxt UI Zen skin** — the page behind it now takes zen's veil, as behind a dialog.
- **Pointer cursor on Nuxt UI** — `nuxt-ui/theme.css` gives every enabled action (buttons, menu items, options, tabs, checks
  and their labels, calendar days, slider thumbs, selectable table rows) a hand, in every variant. Disabled and read-only
  parts, anything in an `aria-disabled` group, Nuxt UI's own cursors, text fields and `cursor-*` classes keep theirs.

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
