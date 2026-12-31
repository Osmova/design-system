# Changelog

All notable changes to `@osmova/design-system` will be documented in this file. Changes up to 1.0.0-alpha.2 are in the
[changelog of the Quasar package](https://github.com/Osmova/design-system/blob/develop/packages/quasar/CHANGELOG.md).

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [1.0.0-alpha.4] — 2026-12-31

### Added

- **Several variants without repeating the base** — import `@osmova/design-system/css/base` once, then
  `css/variant-only/<name>` for each variant you use, in any order. Every token resolves as with `css`. Do not combine
  two `css/variants/*` files: each carries the base, and the second overrides tokens of the first.
- **Ink skin for Nuxt UI** — merge `@osmova/design-system/nuxt-ui/skins/ink` and import `skins/ink.css` for the pen-drawn
  notebook look: fine drawn frames, ruled fields, brush washes and hatched sheets, in the charcoal, black and navy inks. It covers
  the 18 Tier 1 components and the select menus, popups, lists and navigation of a notes app. It is opt-in and can be merged with
  the other skins. An open or chosen button takes a grey wash on a bold base line.
- **Zen palettes** — the colours of zen are apart from its design. `zenPalette` in the options, the stored choice, `ZEN_PALETTES` and
  `data-ods-zen-palette` select one; there is one for now, `calm`.
- **Colours for your own categories** — `--ods-kind-blue-soft`, `--ods-kind-blue-ink` and the same for `lilac` and `rose`, in light and dark, in every variant.
- **Native checkboxes in the Nuxt UI adapter** — add `class="ods-native-checkbox"` to an `<input type="checkbox">` to give it the
  active skin's checkbox styling, including Ink's drawn box and tick. Checkboxes without the class keep their browser styling.

### Changed

- **Zen has a new look**, in Quasar and Nuxt UI: raised, sunken and floating shapes with soft shadows, light at rest and clearly stronger under the pointer, on a warm light grey or a dark graphite
  without yellow, green or brown. The main colour is a slate blue, flat; controls have a radius of 15px and cards 20px. Nothing has a line at
  rest but checkboxes, radios and switches. Increased contrast and forced colours restore outlines to fields and other controls that rely on shadows.
  The coral marks, honey washes, satin of the main button and gradient behind the page are gone.
- **States of zen** — hover lifts a raised part and gives a row a quiet grey, never the warning colour. A chosen button, tab, row, option, page or
  choice card goes down into one powder rose. Some also show a tick, heavier text or an edge. Muted text takes the main text colour there.
- The existing `--ods-bg-card-hover` token (`bg-ods-bg-card-hover` in Tailwind and UnoCSS) is now lighter than the card in zen, in light and dark.
- The radii, colours, shadows and `--ods-backdrop` of `zen` changed.
- In `ink` and `zen`, `nuxt-ui/theme.css` draws no focus frame on a menu or listbox item under the pointer while the pointer
  moved last. The first key pressed brings it back: the Vue plugin sets `data-ods-pointer` on `<html>` to tell the two apart.
  The Zen skin rounds the frame that the keyboard shows.
- The Ink and Zen skins draw the whole track of a Slider with a fine line of 3:1 or more.
- Zen checkboxes in Nuxt UI have rounder corners (one third of the box size). The checked fill follows the new shape, and the hover shadow stays inside the edge.

### Breaking changes

- If your app already uses the Nuxt UI Zen skin, keep its existing skin merge and CSS imports, including `css/variants/zen`.
  The new look applies on upgrade. The skin also styles select menus, input menus, number, tag, date, time and PIN fields, choice cards,
  listboxes, navigation, linked cards, slideovers, toasts and the command palette. Review custom styles for those components.
  The active pill tab no longer has a marker bar, and linked or button-style `UCard`s no longer clip overflowing content by default.
- The Zen Sass key `edge` was removed, `sage` was renamed to `focus`, and light and dark colours moved under `$palettes`.
- The inline bootstrap changed with the addition of `zenPalette`. Recompute any hard-coded CSP hash.

### Fixed

- **`compoundSlots` in the app's `ui`** — `mergeSkins` refused this Nuxt UI option on a component that a skin covers.
- **Shadows of the Nuxt UI skins** — the `default`, `shadcn` and `zen` shadows now replace Nuxt UI's own on dialogs, menus,
  switch thumbs and pill tab thumbs, and zen's on tooltips, option lists, slideovers and toasts. Nuxt UI's used to win.
- **Zen and ink skins merged in one app** — each looks as it does alone, in either merge order, and changing the variant at run
  time needs no reload.
- **One-row text areas in the Zen and Ink skins of Nuxt UI** — a `UTextarea` with `:rows="1"` is as high as the button of its size, with a
  mouse and on touch, and grows by whole lines with `autoresize`. An autoresizing one that starts with more rows takes the same padding.
- **Field heights in the Zen and Ink skins of Nuxt UI** — an input, select, menu, number or tag field is as high as the button of its size in `lg`
  (48px with a mouse instead of 56px) and `xl` (56px instead of 40px). `xs`, `sm` and `md` do not move, nor do date, time and pin fields.
- **Tag fields, close buttons and menu rows in the Zen and Ink skins of Nuxt UI** — `UInputTags` has the frame and the height of the other
  fields. One line of tags, there and in a multiple `UInputMenu`, keeps that height: the empty input stays beside them, and a second line makes the
  field grow. The close button of a dialog, slideover, toast or alert is level with the title, and a one-line toast or alert is 52px high again.
  Ink keeps the words of a menu or list row in its middle, and no longer cuts the tails of the letters in a select or a small button.
- **`--ui-border-accented` in zen** is a step darker than `--ui-border` (lighter in dark): they were the same colour, so `hover:border-accented` did not show.
- **Linked and button-style cards in the Nuxt UI Zen skin** — the card lifts without moving its clickable edges. Nested links and controls
  remain clickable.
- **Slideover in the Nuxt UI Zen skin** — the page behind it now takes zen's veil, as behind a dialog.
- **Pointer cursor on Nuxt UI** — `nuxt-ui/theme.css` gives every enabled action (buttons, menu items, options, tabs, checks
  and their labels, calendar days, slider thumbs, selectable table rows) a hand, in every variant. Disabled and read-only
  parts, anything in an `aria-disabled` group, Nuxt UI's own cursors, text fields and `cursor-*` classes keep theirs.

### Known Nuxt UI issues to revisit for alpha.5

- Ink navigation links and solid alert close buttons/actions can show low-contrast focus rings. Under forced colours, linked cards can lack an edge,
  navigation can lack a distinct current-page mark or submenu arrow, and active CommandPalette rows can lack a mark in Ink.
- Zen buttons can miss clicks at their top edge in Firefox, and fixed-height Zen and Ink buttons can clip wrapped labels.
- Ink choice cards can have a weaker edge when selected, and selected table rows can be hard to distinguish. Zen checkbox and radio tables style
  selection differently.
- Horizontal text padding differs between some fields of the same size. In Firefox with Literata, some Ink XS fields are taller than XS buttons,
  including without the Ink skin.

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
