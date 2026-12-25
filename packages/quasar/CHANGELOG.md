# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- **Quasar with Tailwind or UnoCSS** — `configureDesignSystem()` now also writes the variant, scheme and palette
  attributes and `color-scheme` on `<html>`, where these adapters read them, so `dark:` utilities follow the Quasar controller.
  The daisyUI, shadcn/ui and Nuxt UI bridges are not supported next to the Quasar package yet.
  `destroy()` restores what was there. A custom `target` does not touch `<html>`; it gets `data-ods-scheme` itself.
- **One controller API** — the Quasar controller has `scheme` and `set(patch)` like the core one, and accepts `allowedVariants`,
  `storageFallbacks` and `darkClass`. `resolvedMode` and the `setX` methods still work.

### Changed

- **The Quasar package saves the preference under `ods.theme`**, the same key as `@osmova/design-system`. Preferences under
  `osmova.ds.theme` and the 0.x key are still read when `ods.theme` has none, and are never deleted. To keep an app
  separate from other ODS apps on its origin, set `storageKey` and `storageFallbacks: false`.
- An unreadable stored preference is ignored instead of deleted, and no longer hides an older valid one.
- With the Quasar package in dark mode, the page scrollbar and an empty page are dark too, because `<html>` carries `color-scheme`.
- Field error text reads `--ods-field-error-size`. It has the same value as `--ods-field-hint-size` unless you override it.
- With reduced motion, a theme change is instant: text colours no longer reach nested elements one frame at a time. Transitions there
  last 0s, not 0.01ms, so they fire no `transitionend` event.
- The Quasar package's `ODS_TOKENS` is now the list from `@osmova/design-system`: same names, in alphabetical order.

### Deprecated

- `data-ods-resolved` and `data-ods-mode` on the body: read `data-ods-scheme`, or `mode` on the controller.

## [1.0.0-alpha.3] — 2026-12-25

From 0.14.0. Changes to `@osmova/design-system` are now in [its own changelog](https://github.com/Osmova/design-system/blob/develop/packages/core/CHANGELOG.md). Here, **shadcn** is the ODS variant, not
the shadcn/ui library.

Field labels get their own space, and stay readable on coloured surfaces.

### Breaking

Field labels move and some fields grow by about 24px. To keep the look of alpha.2 in `default`, `one`, `term`,
`glass`, `zen` or `ink`, add `ods-fields--label-inside` to the `<body>` (or to a form). Leave it out in `win` and `shadcn`:
their labels stay above the control. Details are under **Changed**. Also check these if you use them:

- `--ods-field-size-labeled`, `--ods-field-size-dense-labeled` and `--ods-field-value-inset-block-*` now apply only to
  labels inside the control (except in `shadcn`), and `--ods-field-float-top` no longer applies to labels in `default`, `one`, `term`, `glass`, `zen` and `ink`.
- An `outlined` field with your own fill needs `--ods-field-bg` set to that colour, or the label shows a strip of the
  old one. Role colours (`bg-color="primary"`) need nothing, and `glass` does not use it.
- A button in a `.row` that must stretch needs `self-stretch` or the `stretch` prop.
- A `QBtnToggle` that must stay on one line needs `flex-wrap: nowrap`.

### Added

- **Field label positions in every variant** — `ods-field--label-top`, `--label-border` and `--label-inside` on a field,
  `ods-fields--label-*` on a form or the body. `--label-static` and `--label-animated` turn the label motion off or on.
  `ods-field--float` and `ods-field--stacked-animated`, which only worked in `win`, now work everywhere.

### Changed

- **Field labels no longer sit squeezed inside the control by default** (`default`, `one`, `term`, `glass`, `zen`, `ink`).
  `outlined` fields carry the label across the top border, or above the control when they sit on a role-coloured surface
  or have a role `bg-color`; other styles, and all `ink` fields, have it above the control
  and are about 24px taller. Labelled controls now have the height of unlabelled ones, give or take a few pixels for
  dense fields and chips. Add `ods-fields--label-inside` to the body to keep the old position. `--ods-field-float-top`
  no longer moves these labels.
- **A `QBtn` or button group directly in a `.row` keeps its own height** instead of stretching to the tallest item, and sits in the middle
  of the row. An `items-*` class on the row or a `self-*` class or the `stretch` prop on the button still wins. If your own CSS aligns the row,
  use one of those classes instead.
- **`QBtnToggle` wraps** and never exceeds its container, except in a `QTable`. Set `flex-wrap: nowrap` on it to keep one line.
- On touch, dense selection controls, tree checkboxes, field icons, small buttons in a field and
  breadcrumb links are at least 24px.

### Fixed

- **shadcn**: the label of a disabled field lines up with the other labels.
- A field label, in error or not, is readable on a `bg-primary` or other role-coloured surface, and inside a field with a
  role `bg-color`. On such a surface an error shows on the edge and the icon, not in the colour of the label or message. This covers surfaces
  inside the themed root; in `win`, a role colour on the root itself keeps its earlier text colours.
- **ink**: an app class whose name only starts like a palette colour, such as `bg-light-panel`, no longer turns its text over.
- A field label above its control is also readable on Quasar palette colours such as `bg-white` in dark mode, `bg-red` or `bg-blue-10`.
- Hints and error messages are readable on a role-coloured surface. So are the value, icons and placeholder of a field without a fill of its own
  there, such as `standard`, and of a field with a role `bg-color`. An error icon from an icon font stays red.
- A focused `standout` field is readable in dark mode (`one`, `term`, `shadcn`); it was near-white text on white.
- **Forced colours**: the field edge no longer runs through a label across it.
- **shadcn**: `shadow-text` starts with the value.
- **glass**: a `standard` field keeps its text off the edge of its fill.
- Large `QBreadcrumbs` text no longer overlaps when it wraps.
- **zen**: a `ods-field--dropzone` keeps its prompt next to its label.
- `size` on `QCheckbox`, `QRadio` and `QToggle` now changes the drawn control.
- The label of a field in error uses the error colour in `default`, `one`, `term`, `glass` and `zen`.
- `rounded` fields are pills in every variant, and a `borderless` field in error no longer draws lines across its width.
- **default**: unchecked checkboxes and radios have a visible outline, and `standard` fields keep a straight underline.
- **ink**: `ods-uploader--bordered` draws its frame.
- `QDate` day numbers, `QVirtualScroll` separators and floating badges on neighbouring buttons no longer
  look out of place.
- **Small screens**: `QDate` fits its 290px width on touch, `QMarkupTable` scrolls in `zen` and `glass`, and a chip's
  remove icon keeps its size on touch.

## [1.0.0-alpha.2] — 2026-12-23

A new look for `zen` and `ink` in both packages, from 0.13.0 and with its 0.12.2 fixes: the entries below use the 0.x names
(`qds`), which are `ods` here. The rest of this entry is about `@osmova/design-system`: its zen and ink tokens, its Nuxt UI
bridge (`nuxt-ui/theme.css`) and its head bootstrap.

### Added

- **Icon sets** — `@osmova/quasar-design-system/icons/zen-icon-set` (`odsZenIconSet`) and `icons/ink-icon-set`
  (`odsInkIconSet`). Both are optional; `odsIconSet` stays the default.
- **Tailwind utilities** — the hover and pressed role colours (`bg-ods-accent-hover`, `bg-ods-info-pressed`…) and
  `ods-surface-secondary-soft` are in `tailwind/theme.css`, because every variant now defines them.
- **Zen edges in forced colours, on Nuxt UI** — fields, checkboxes and radios draw an outline there, because forced colours
  drop the shadow that draws their edge.

### Fixed

- **Zen control edges** — the edges of input and select fields, unchecked checkboxes and radios, and the track of a switch
  that is off now use `--ods-stroke-strong`: 4.83:1 against the page in light and 5.05:1 in dark, instead of 1.24:1 to
  1.48:1. Other accented parts (neutral buttons, badges, tags, progress tracks) and the other variants keep their colours.
  FileUpload, Listbox, ChatPrompt and cards with a hidden indicator are not covered.
- **Focus on wrapping parts** — tags, multiple input menu, date and time fields, rating, filtered listbox, card checkbox
  and radio, chat prompt and tool card, linked user, page feature, page card, blog post, banner, and prose card and
  callout show an ODS focus outline of at least 3:1, on every variant.

### Changed

- **Zen and ink tokens** — every app on these variants changes colours, also with Tailwind, daisyUI or Nuxt UI. Zen is warm
  ivory and charcoal with a charcoal primary; ink sheets (`--ods-surface-0`) are one tone lighter than the page (`--ods-surface-1`),
  with pencil-light dividers (`--ods-border`) and full-ink field edges. On Nuxt UI, ink FileUpload, Listbox, ChatPrompt and
  cards with a hidden indicator take the divider colour, under 3:1; the README of `@osmova/design-system` shows how to restore it. On Nuxt UI, zen fields keep the strong edge described above; on Quasar they
  are softer at rest.
- **Zen and ink fonts** — zen's `--ods-font-family` starts with Albert Sans instead of Figtree, and ink's with Literata
  instead of Atkinson Hyperlegible Next. The Quasar package ships them in `fonts/zen.css` and `fonts/ink.css`, with Mrs Saint
  Delafield for large ink titles. `@osmova/design-system` ships no font files: provide them yourself (for zen, `@fontsource-variable/albert-sans`), or the
  text falls back to the next family.
- **`--ods-backdrop` in zen is now a gradient**, no longer a plain colour. Use it with `background`, not
  `background-color`. The Quasar package paints it on the page; elsewhere your app decides. Set it to
  `var(--ods-surface-1)` for a plain page.
- **The bootstrap's CSP hash changes, for every app.** The script from `themeBootstrapSource()`, `themeBootstrap()` and
  `bootstrap.js` is now minified: about 7.2 kB instead of 15.2 kB (2.4 kB gzipped instead of 3.7 kB). It behaves the same.
  If your CSP allows it by a hard-coded `'sha256-…'`, or you load `bootstrap.js` with an `integrity` attribute, update
  that value with this upgrade, or the browser blocks the script and the first paint has no theme. An app that computes
  the hash at build time, as in the README, or uses a nonce has nothing to do, but must serve the HTML and the CSP header
  of the same build.
- **Darker muted text in zen** — `--ui-text-muted` is now halfway between body and dimmed text: about 8.4:1 against the page
  in light and 9.1:1 in dark, instead of 6.12:1 and 6.94:1. Muted and dimmed text were the same colour before; dimmed
  text keeps `--ods-text-muted`.
- **Your own edge colour in zen** — `--ui-border-accented` or `--ui-bg-accented` set on a container, or through the `class`
  of a control that puts it on a wrapper, no longer reaches these controls, nor the tags, buttons and badges inside a
  field. Use `:ui="{ base: '…' }"`, or set `--ods-stroke-strong`.
- **Your own focus colour on wrapping parts** — on every variant, a class such as `has-focus-visible:ring-red-500` is now
  overridden by the ODS focus colour, as on simple fields. `has-focus-visible:outline-none` still applies.

## [1.0.0-alpha.1] — 2026-12-22

First 1.0 version meant for npm: `1.0.0-alpha.0` was never published, so its changes below apply too. Rendering is
unchanged.

### Added

- **`@osmova/design-system` is now a dependency**, at the exact same version. It holds the design tokens, their Sass and
  the framework-neutral theme controller, and serves Tailwind, daisyUI and Nuxt UI apps too. It installs with this
  package, whose own imports stay the same.

### Changed

- **Theme controller** — `configureDesignSystem()` and `useDesignSystem()` keep their API and now run on the core
  controller.
- **Stored preference** — a 0.x preference (`bastvi.quasar-design-system.theme`) is now read when no newer one is
  stored, and never deleted. This replaces the alpha.0 note that earlier preferences are not migrated.

## [1.0.0-alpha.0] — Unreleased

First pre-release of the Osmova Design System 1.0 line. Rendering is unchanged: the built CSS equals 0.12.1 with
the rename map applied.

### Changed

- **New home** — the package keeps its name and is now published from `packages/quasar` in the
  `Osmova/design-system` repository. 0.x stays maintained on `master`.
- **`qds` prefix renamed to `ods` (breaking)** — every public name, driven by `scripts/rename-map.json`:
  - custom properties `--qds-*` → `--ods-*` (private `--_qds-*` → `--_ods-*`);
  - classes `.qds-*` → `.ods-*`, including `ods-ui`, `ods-variant-*`, `ods-theme-*`, `ods-tonal`, `ods-solid`,
    `ods-floating`, `ods-media-color*` and the `ods-window` blocks;
  - attributes `data-qds-*` → `data-ods-*` (`dataset.qds*` → `dataset.ods*`);
  - cascade layers `qds.*` and `qds-important` → `ods.*` and `ods-important`
    (declare `@layer ods-important, quasar, ods;`);
  - Sass names (`$qds-*`, `qds-*` mixins) and TypeScript exports: `QDS_TOKENS` → `ODS_TOKENS`,
    `qdsIconSet` → `odsIconSet`, `qdsLucideIconSet` → `odsLucideIconSet`, `QdsWindow` → `OdsWindow` and its
    `Qds*` types → `Ods*`, and the `./layout` exports `QdsDrawer`, `QdsHeader`, `QdsFooter` → `OdsDrawer`,
    `OdsHeader`, `OdsFooter`;
  - the `OdsWindow` titlebar icon group `$q.iconSet.qds` → `$q.iconSet.ods`, also in `odsLucideIconSet`;
  - stored preference key `bastvi.quasar-design-system.theme` → `osmova.ds.theme` (earlier preferences are not
    migrated; pass `storageKey` to keep the old one).

## [0.13.0] — 2026-12-23

A new look for the `zen` and `ink` variants. The other variants change only through the 0.12.2 fixes below: 0.12.2 was
not published on its own and ships in this version.

### Added

- **Zen icon set** — `@osmova/quasar-design-system/icons/zen-icon-set` (`qdsZenIconSet`): the default glyphs in Phosphor
  Light; the three stepper marks stay bold. Optional; `qdsIconSet` stays the default.
- **Ink icon set** — `@osmova/quasar-design-system/icons/ink-icon-set` (`qdsInkIconSet`): Phosphor Light glyphs redrawn
  with a slight pen waver. Optional; `qdsIconSet` stays the default.

### Changed

- **Zen is warmer and raised** — ivory and sand surfaces with neutral dark shadows, a charcoal primary button (cream in
  dark), a slate-blue focus ring, and coral on switches, sliders and small badges only. A slider without a `color` fills
  from honey to coral; increased contrast and forced colours use one flat colour.
- **Zen page light** — `--qds-backdrop` carries a faint honey light in the top corner of the window. It is plain under
  increased contrast, forced colours and `.qds-reading`; set the token to `var(--qds-surface-1)` to remove it.
- **Zen switches and sliders follow `--qds-color-accent`** instead of `--qds-color-primary` when they have no `color`.
  In light, that colour is drawn slightly lighter where it carries no text.
- **Zen tabs and segmented controls** are sunken tracks whose active item is a raised key instead of an underline or dash
  (an icon-only item keeps the mark), and buttons are rounded rectangles instead of pills. Selected table rows are soft sand blocks.
- **Zen `QLinearProgress` without a `color`** takes the text colour of a role-filled card or toolbar, so its value stays visible there.
- **Zen menus and floating toolbars are frosted**, and opaque without `backdrop-filter`, under reduced transparency,
  increased contrast, forced colours and `.qds-reading`. Muted and role text is darker on them (lighter in dark), so it
  stays at least 4.5:1 over any backdrop.
- **Zen field edges are softer at rest** (about 1.4:1 against the page) and at least 3:1 under increased contrast and forced colours.
- **Zen reads in Albert Sans** instead of Figtree. `fonts/zen.css` loads it; an app that provides its own font files must
  replace Figtree with Albert Sans, or the text falls back to Inter. The Figtree files stay in the package for direct use.
- **Ink redrawn as a paper notebook** — controls have a pen line that swells and thins, fields sit on a ruled line (a
  red wave on error), selection is a wash or a circled mark instead of an inverted block, and menus and dialogs carry a
  hatched pencil shadow. Sheets are now one tone lighter than the page. Dividers and cards are pencil-light;
  `prefers-contrast: more` and forced colours restore solid edges.
- **Ink fonts** — `fonts/ink.css` now ships Literata for reading and UI, and Mrs Saint Delafield for `text-h1`/`text-h2`.
  Atkinson Hyperlegible Next is no longer declared there; its files stay in the package for direct use. `qds-display`,
  `text-h3` and `em` are no longer handwritten; Caveat stays available through `qds-hand`.
- **Ink on filled areas** — flat, outlined and default controls inside a `bg-primary` header, toolbar or banner now draw in
  paper on ink, in light and dark. On Quasar palette fills, content without a colour of its own takes the ink that reads
  better: dark on white and light shades, light on deep ones. Mid shades can stay under 4.5:1. A role fill keeps its own
  text colour over `text-white`; on any other fill Quasar's text utilities stay as written, including the white label
  Quasar gives a filled `QBtn`.
- **Ink drawings are `data:` images** — a strict Content-Security-Policy needs `img-src data:`. Without them labels stay
  readable, but checkbox, radio and switch marks, field lines and tab underlines disappear.
- **Ink tables** — `separator="none"` and `"vertical"` no longer draw row lines, and wide `QMarkupTable`s scroll again.
- **Ink button sizes** — the `size` prop works again: Small, Medium and Large no longer share one height.
- **Ink progress and editor** — `QLinearProgress` follows `size` and shows its indeterminate movement again, circular
  progress is a pen line over a hairline, and `QEditor flat` has no frame.
- **Ink disabled marks** — disabled checkboxes, radios, switches and their labels stay at 3:1 after Quasar's fade.
- **Ink forced colours** — the selected toggle segment, the current page and the chosen day use the system highlight.

### Fixed

- **Zen `.qds-reading` removes every decorative shadow**, including bars, switch thumbs and picker tabs, and keeps slider thumbs on their value.
- **Zen forced colours**: radio rings and `QLinearProgress` use system colours on every surface.
- **Zen tables in a role-filled card** keep an opaque sheet, so header and cell text stays at least 4.5:1.

## [0.12.2] — 2026-12-19

### Fixed

- **shadcn dark error text with an accent on Zinc or Stone.** With `shadcnAccent: 'blue'` on the Zinc or Stone palette in dark, `--qds-fg-negative` (and the error edge `--qds-stroke-error`, which follows it) resolved to the light destructive red (`#d70000`, 3.7:1 on the page, 2.8:1 on muted). The dark accent rule now re-emits every token its light twin sets, so the dark value (`#ff6467`) applies and reaches 4.5:1 on every palette surface.
- **`--qds-button-elevated-shadow-hover` is a valid shadow outside Win.** The shared button tokens called the shadow helper without its module namespace, so every bundle shipped the literal `qds-shadow(4)` (`qds-shadow(4, dark)` in dark), which is invalid at computed-value time. It now resolves to the Fluent 4 shadow (Ink, Term and shadcn keep `none`). No built-in rule reads this token, so only consumer styles that use it change.
- **Role state tokens resolve in every variant.** `QDS_TOKENS` lists `--qds-color-<role>-hover` and `--qds-color-<role>-pressed` for every role, `--qds-text-on-<role>-pressed-mix` and `--qds-surface-secondary-soft`, but outside shadcn only the primary hover and pressed pair had a root value. `themes/fallbacks` now derives the hover and pressed pairs for secondary, accent, positive, negative, warning and info from each role colour and the variant's fill-state mix, points the seven `--qds-text-on-<role>-pressed-mix` aliases at `--qds-text-on-fill-pressed-mix`, and sets `--qds-surface-secondary-soft` to a 10% secondary tint. shadcn keeps its tuned values.

### Changed

- **Osmova tertiary selection marks.** Checkbox, radio, toggle and slider marks with `color="tertiary"` use the 3:1 green foreground in light, like `secondary` (new since 0.12.1).

### Gallery

- **The catalog page lists the whole Quasar catalog.** Every core component and visual plugin, grouped by family, with a filter, a pinned family bar, a link to its live sample on the page and a link to its Storybook playground. The samples that were missing are added.
- The variant lab follows the `DESIGN_SYSTEM_VARIANTS` order instead of its own list, so Shadcn now comes before Zen.

### Storybook

- Introduction, Getting started, Theming and Accessibility guides.
- A docs page for every component, with a one-line summary and a link to its Quasar API page.
- New stories: `QPageScroller`, `QPage`, `QPageContainer`, `QToolbarTitle`, the Overlays overview, all 23 spinners, a QTable `CustomRows` story (header and body slots) and a QUploader `CustomHeader` story (header slot). A `Components/<Family>/<QName>` story now counts as catalog coverage.
- The accessibility addon, Osmova Design System branding, and labelled toolbar menus.

## [0.12.1] — 2026-12-06

### Changed

- **Osmova comes first.** `DESIGN_SYSTEM_VARIANTS` now starts with `default`, so `Object.values(DESIGN_SYSTEM_VARIANTS)[0]` is Osmova. Pick `.win` or `.default` explicitly if you relied on the first entry.
- **Osmova uses its three brand colours as Quasar roles.** `secondary` is green (`#03dc97`, `#44dfa3` dark) instead of `#111` ink; `accent` stays gold. Green and gold fills carry the dark ink, and `--qds-fg-secondary` is a 4.5:1 green (`#006644` light). Uncoloured avatars follow `secondary`.
- **Osmova dark is a lighter neutral anthracite.** Surfaces move from blue-black (`#0b0d12`/`#151821`) to `#1c1c1f`/`#242428`/`#2b2b30`/`#3a3a40`, with neutral text, borders and field fills.

### Gallery

- The navigation drawer follows the variant's floating default (Osmova, shadcn, Glass) and its items carry duotone icons; the header is unchanged.

## [0.12.0] — 2026-12-04

### Breaking

- **Osmova is the default.** Without a `variant` option, the runtime now applies `default` (Osmova), and `./css` and `./css/layered` ship the base plus Osmova. `css/variants/default.css` (and its layered twin) is an identical alias. To keep Win, pass `variant: 'win'` and import `@osmova/quasar-design-system/css/variants/win` (`css/layered/variants/win` for layered setups), or `css/all` if you switch variants. Variants saved in `localStorage` are kept, including the old `fluent`, `studio` and `air` names, which still mean Win.

### Added

- **Public tokens for the shadcn anatomy.**
  - `--qds-chip-fill-rest`: an unset consumer hook for the chip rest fill. Set it on `:root` or an ancestor; the variant default applies while it is unset.
  - `--qds-motion-duration-moderate`: a 200ms step between `base` (150ms) and `slow` (250ms).
  - `--qds-motion-duration-sheet-open` (500ms), `--qds-motion-duration-sheet-close` (300ms) and `--qds-motion-ease-sheet` (`cubic-bezier(0.4, 0, 0.2, 1)`) for the shadcn Sheet. The older `--qds-motion-sheet` is unchanged: it is the drawer and bottom-sheet curve, not an alias of these.
  - `--qds-font-size-lg` and `--qds-line-height-lg`: the 18/28 `text-lg` step. No weight token comes with it.
- **A rounded indicator bar on the active tab and the active navigation item.** The shared base draws a pill bar on the active tab (bottom edge, inline-start edge for vertical tabs) and on the active `q-item` of a list or drawer (inline-start edge, collapsed parents included; menus keep the fill alone). New tokens: `--qds-indicator-thickness` (`0.1875rem`), `--qds-indicator-radius` (`--qds-radius-full`) and `--qds-indicator-inset` (`0.5rem`, the minimum edge clearance); the colour is `--qds-tab-active-rail`. Variants that draw their own selection (Win, Zen, Ink, One, Glass, shadcn) keep it; shadcn paints no bar.
- **Touch-size tokens that keep Win at its 0.11.0 size under coarse pointers.** `--qds-chip-touch-min-height` (default: `--qds-control-size-sm`), `--qds-date-touch-item-padding` (default `0`) and `--qds-date-touch-day-width` (default `100%`). Other variants leave them at their defaults.
- **`--qds-color-tertiary`, an optional third brand colour.** With `--qds-color-tertiary-rgb`, `--qds-text-on-tertiary` and `--qds-fg-tertiary`. Osmova sets it to the site green (`#03dc97`; foreground `#017953`, dark `#44dfa3`/`#71edb8`, dark site ink on the fill in light). Every other variant points it at its own accent, so nothing changes there. It has no Quasar brand colour.
- **Root fallbacks for the touch-size tokens.** `--qds-chip-touch-min-height`, `--qds-date-touch-item-padding` and `--qds-date-touch-day-width` are declared `initial` in `themes/fallbacks`, like the other theme-seeded hooks, so each read keeps its own default. No paint change.

### Changed

- **Osmova palette follows osmova.com.** The accent is the site gold `#ffca43` instead of violet `#6646ff`, with `#111` ink on it (12.4:1); `--qds-fg-accent` is a darker gold, `#876b24` (5.05:1 on white, 4.72:1 on `surface-1`). In dark the accent is `#ffca43` with `#ffda79` as its foreground (was `#b5a1ff`/`#c3b3ff`). Secondary and strong text are the site ink `#111` (were `#1f2937`), negative is the site error red `#dc2626` (was `#ce274b`; its text and edge foreground stays `#b41d3e`), `surface-1` is `#f7f7f8` (was `#f9fafb`) and borders are `#e8e8ec` (were `#e5e7eb`). Body text stays `#4b5563`, and muted text stays `#626b79`: the site grey `#6b7280` falls under 4.5:1 on `surface-2`. The base fallback palette keeps its 0.11 slate secondary and violet accent.
- **Osmova field sizes.** Small, regular and large fields are now 36, 46 and 54px (`2.25rem`, `2.875rem`, `3.375rem`); 0.11.0 drew them at 40, 48 and 56px. Buttons keep their sizes, and coarse pointers do not enlarge Osmova fields (as in 0.11.0).
- **Win readable and opaque cards.** `.qds-card--readable`, `--contrast`, `--opaque` and `--solid` cards now paint their own readable/opaque fill in win too, instead of the translucent card fill; this is a deliberate 0.12 exception to the 0.11.0 Win freeze.
- **shadcn field and outline-button rest edge.** 0.11.0 calibrated it to 3:1 at rest; 0.12 uses the exact upstream input colour and restores the 3:1 edge only under `prefers-contrast: more` and forced colours.
- **Option cards outside win.** 0.11.0 selected them by fill and an accent label only; 0.12 follows the upstream choice card, with the focus edge and a 5% primary tint. Win keeps the 0.11.0 card.
- **Colour-picker inputs outside win and glass.** 0.11.0 made them fill-only on the control radius; 0.12 keeps them bordered on the field radius, like other fields. Win keeps the 0.11.0 inputs; glass stays fill-only.
- **shadcn dialog and expansion motion.** The dialog now enters and leaves in 200ms (was 250ms in, 150ms out), and the expansion chevron rotates in 200ms with the standard ease (was 300ms).
- **Flush tab panels.** 0.11.0 padded every `QTabPanel` by `md`; 0.12 panels are flush (`--qds-tab-panel-padding: 0`), and the panel clip has an `overflow-clip-margin` so focus rings and card edges are not cut. Browsers without `overflow-clip-margin` (Safari, iOS) pad the panel 0.5rem on every side in every variant except win; subpage tabs keep their `lg` top gap. Win keeps the 0.11.0 `md` padding; elsewhere, subpage tabs keep their `lg`/`xs` inset. Outside shadcn, set `--qds-tab-panel-padding` to pad panels again (Safari and iOS keep 0.5rem).
- **shadcn tab panels.** 0.11.0 padded them `md` on the block axis and `xs` inline; 0.12 follows upstream `TabsContent` with no padding, so content sits flush under the tab list.
- **One component catalog.** Storybook is a single tree for design review: `Foundations` read from the tokens, `Components/<Family>/<Component>` with a `Playground` (Controls on a bare Quasar component) and a `States` matrix for every skinned component and plugin, `Patterns` (apps, forms, scenes, QWindow, Compare) and `Conformance` (native anatomy and the shared-catalog proof cases), with toolbar switches for variant, mode, shadcn palette and ink colour. A coverage test fails when a skinned component has no entry. Histoire is removed; the old `/histoire/` address forwards to `/storybook/`.
- **Documented choices.**
  - `.qds-sidebar`, `.qds-sidebar__header`, `.qds-sidebar__footer` and `.qds-sidebar__title` are shadcn-only; other variants leave them unstyled.
  - One keeps `--qds-shadow-xs`, so its fields and buttons keep a faint rest shadow; term and ink set it to `none`.
  - Option cards and colour-picker inputs outside win keep the 0.12 grammar described above.
  - One, term and Osmova each keep their own rebind of the positive and warning field tone to the readable tone foreground, rather than a shared loop.
  - `--_qds-field-edge` and `--_qds-field-edge-active` stay private; they are not public slots.
  - Glass floats the drawer and the header by default, docked drawers included: a 6px gap, the `lg` radius and the large shadow. Add `qds-floating-off` to keep one flush.
  - shadcn selected choice cards use a 5% primary tint in dark as in light; upstream uses 10% in dark.
  - In Safari and iOS, win subpage tab panels keep the 0.11.0 inset with a 4px side and bottom, so a focus ring can still clip there; win stays frozen.
  - In Safari and iOS, the 0.5rem tab-panel inset is a plain padding that overrides a consumer `--qds-tab-panel-padding`, including a larger one.

### Fixed

- **QField clear button keyboard ring.** Every variant except win, zen and shadcn, which draw their own, now shows a 3px role-coloured ring on the focused clear action; the shared rule no longer excludes elements under a variant class. Osmova keeps the soft halo and check radius. Win keeps its 0.11.0 ring.
- **Term pressed negative button.** The term pressed fill is mixed at 83% (was 82%), so the pressed negative label keeps 4.5:1 in light mode; other term pressed fills lighten by one percent.
- **Osmova outlined dropzone.** It draws the dashed tile edge, as in other variants, instead of a solid 2px edge.
- **In-field labels keep their own line** in every variant except win and shadcn, which stack the label above the control:
  - a labelled field that shows its placeholder raises the label to its floated place instead of drawing it over the placeholder;
  - labelled selects and files start their value, chips included, on the value line under the label; chips keep the end inset, and more chips grow the field;
  - from 45rem, `.qds-field--start` labels keep their beside-the-control place and size with a placeholder shown, and a start select or file keeps its one-line height;
  - a labelled dropzone stacks its icon, label and prompt in one centred column;
  - glass labelled textareas keep the value inset under the label.
- **Osmova light field modes read apart at rest.** Outlined is white with the site's 2px (`0.125rem`) `#e8e8ec` edge, as on osmova.com; filled rests on the site grey `#d1d5db` (1.47:1 against white, 1.38:1 against the card) and standout on `surface-2` with its 1px field edge. Field labels and placeholders use `#525b68` so they keep 4.5:1 on the filled grey. Dark is unchanged.
- **Osmova half rating.** The Osmova star restyle no longer catches the Phosphor half-star glyph, which shares the outline's path prefix, so a half value draws half a star instead of a full one.
- **`fonts/open-sans.css` now matches the font stacks.** The face is declared as `'Open Sans'`, the name the QDS stacks use, so the imported file takes effect where a stack reaches it (Inter unavailable) or when `--qds-font-family` names it. `'Open Sans Variable'` stays declared on the same files for stacks written against 0.11. `fonts/zen.css` keeps Fraunces Variable italic as an opt-in display face; no stack names it, so set `--qds-font-family-display` to use it.

## [0.11.0] — 2026-11-30

### Added

- **Osmova variant.** A new selectable variant, `default` (label Osmova), with its own stylesheet at `css/variants/default` and `css/layered/variants/default`:
  - electric blue actions on white and midnight surfaces;
  - soft card edges, neutral navigation with a leading accent rail, and pill filters and segments;
  - fields are 40, 48 and 56px for small, regular and large.

  `fonts/default.css` is optional and adds Osmova Sans for headings and Inter for body text.
- **`--qds-media-scrim-fg`.** Text colour for media captions and parallax content on the black media scrim. It stays light in every scheme.

### Changed

- **Zen is redrawn.** Cool mist and slate surfaces replace the linen paper, with restrained sage and sunset accents and 24 and 32px block radii.
  - Control edges are soft at rest. Increased contrast and forced colours bring strong edges back on buttons, chips, list items and tabs.
  - Selected rows, tabs and menu items read through a soft brand fill, brand label and semibold weight.
  - Headings are upright in the UI face. The italic serif display voice is gone.
  - Foreground, focus rings and selection cues resolve against the surface they sit on, including author-painted cards and toolbars, footer docks, colour pickers, readonly and joined fields, and action icons.
  - `.qds-reading` still removes decorative depth and motion.
- **Glass gets layered materials.**
  - Bars, toolbars, button groups, segmented controls, FABs and menus share thin, regular and thick glass materials with a soft sheen and edge highlight.
  - Header and footer toolbars paint one glass surface. Add `qds-glass-bar` to a `QToolbar` to float it as a capsule.
  - `QBar` is glass instead of a flat grey fill.
  - Dark blocks inside a light page, including drawers, bars and select dialogs, keep their own glass and ink.
  - Without `backdrop-filter`, and under reduced transparency, forced colours and increased contrast, every material still resolves to an opaque surface.
- **CSS size.** The all-variants bundle (`css/all`) is about 86 KB gzipped (layered about 87 KB), up from about 72 KB, mostly the Osmova variant and the Zen and Glass reworks. The default `css` bundle grows by about 0.3 KB gzipped, and the single-variant cap is unchanged.
- **Documented choices.** The glass slider knob stays white on light cards; the rail and fill carry the state at 3:1 or more. Term keeps one amber accent, so `primary` and `accent` are the same colour.

### Fixed

- **Table controls.** `QTable` selection marks and pagination icons take the muted ink, with the check glyph in the table surface colour, and stay at 3:1 or more in every variant.
- **Toasts.** Notify actions coloured white take the default ink on the repainted toast. Glass treats role toasts as surfaces, not fills.
- **Header and footer toolbars** inherit the author's ink from the chrome, in the shared layer and in ink.
- **QRange.** The drag-only track gets the same focus ring as the slider thumb.
- **Glass contrast.**
  - Labels, selection marks and focus rings follow the nearest painted role surface, in controls and bars.
  - Cards, tables, steppers, banners, carousels, trees, ratings and knobs reset to a neutral ink inside role fills.
  - Soft banners, transparent surfaces and focusable surfaces stay legible in role fills.
  - The selected pagination page draws its increased-contrast edge in its own foreground.
- **Osmova accessibility.**
  - Focused readonly fields show the 2px focus stroke.
  - Resting fields use a fill distinct from the page and card surfaces.
  - Positive and warning selection graphics keep 3:1 in light.
  - Disabled controls have their own foreground in light and dark.
  - Dark surfaces repaint when the variant sits below the theme root.
- **Shadcn outlined fields and outline buttons.** The resting stroke no longer matches the focus ring colour. Fields and outline buttons share a calibrated 3:1 edge per palette, light and dark, with a strong edge under increased contrast.
- **Dense native date labels** now use the static QDS label in every variant instead of a floating transform.
- **Media.** Image captions and parallax text stay light on the scrim in every variant, including before the image loads.
- **Pickers.** Active colour-picker tabs and AM/PM segments are readable in Osmova and ink, light and dark, and keep a visible focus ring, also in forced colours.
- **Forms.** PIN fields fit their digits in every variant. Picker inputs follow the field grammar. Selected option cards keep a 3:1 edge under increased contrast. Date month and year grids space their rows evenly.
- **Navigation and data.** Tab scroll arrows use the control icon size and only reserve space when they sit outside the tabs. The editor toolbar wraps on narrow screens. Badges in button groups, dark bars, tree selection (with a forced-colours outline in One and glass), loading overlays, virtual rows, pagination and window titles are aligned and readable.
- **Glass.** The bordered drawer no longer shows an unblurred strip. `QBar` is one edgeless material. Drop zones match the field rhythm with a dashed edge, and dense buttons stay capsules.
- **Zen and ink polish.** The Zen rating mark, colour-picker header tabs and field padding are cleaned up. Ink adds a gap between stacked cards in an expansion list, and a steady gap under stepper captions.

### Migration

- `CanonicalDesignSystemVariantName` and `DESIGN_SYSTEM_VARIANTS` gain `default`. Exhaustive switches over the variant name need a new case; stored `default` values are accepted by the runtime.
- Zen colours, radii and heading style change. Apps that pinned the old linen palette or relied on italic headings should override those tokens on the variant scope.

## [0.10.2] — 2026-11-25

### Fixed

- **Win pill edges.** Chips and rounded/round buttons draw one stroke instead of per-side elevation colours, which met on the end-cap arcs in visible seams. Rectangular buttons keep the WinUI top/bottom edge; other variants are unchanged.

## [0.10.1] — 2026-11-23

### Changed

- **Contrast contract.** It replaces the 0.10.0 rule that every control keeps a 3:1 boundary:
  - text stays at 4.5:1 or more;
  - focus rings stay at 3:1 or more;
  - state indicators stay at 3:1 or more: the switch off-track, checkbox and radio boxes, slider rails and errors;
  - decorative control edges are soft or absent;
  - under `prefers-contrast: more` and forced colours, every control gets a 3:1 edge back.

  Disabled controls are exempt, as WCAG 1.4.3 allows. Ink and term keep their strokes, because strokes are part of their identity.
- **Glass Apple pass.**
  - Neutral buttons and fields drop their resting edge and sit on a soft tinted fill.
  - Outline buttons keep a 45% label-colour edge.
  - Selected rows, tabs and segments read through fill, accent label and semibold weight.
  - Switch tracks, slider rails, checkbox and radio boxes, and errors keep strong state contrast.
  - Read-only filled and standout fields draw a dashed edge in the field-label colour.
  - Captions and side text on selected rows and expanded headers stay at 4.5:1.
  - Under increased contrast and forced colours, cards, fields, buttons, rows and tinted clickable chips get 3:1 or system-colour edges back. Bar items get a `ButtonText` border under forced colours.
- **Win states and fidelity.**
  - Held filled buttons, and keyboard-activated ones, paint the WinUI pressed fill and drop the darker bottom edge.
  - Neutral outline buttons use the soft control edge.
  - Keyboard focus on select options, clear actions and focusable cards uses the Win focus ring, which stays readable inside local-dark surfaces.
  - Under increased contrast and forced colours, edges come back for every control: segmented controls, pagination, chips, progress, fields and nested cards. Forced colours paint checked boxes, the active tab and selected tree nodes with system colours.
- **Per-variant accent aliases.** `--qds-banner-accent(-rgb)`, `--qds-notify-accent(-rgb)` and `--qds-pagination-active-border` now resolve against each variant and scheme scope, light and dark alike. Before, the themed body kept the light `:root` values.

### Fixed

- **Mobile select dialog:** below 600px it gets equal whole-pixel side margins.
- **Pagination:**
  - Page buttons stay square at full size and no longer shrink. Size `max-pages` to the viewport.
  - The jump-to input keeps its authored width.
  - The QDS active treatment applies only to the default active page. Outline, push and unelevated designs keep their own look.
- **Disabled list rows:** they keep Quasar's dimming and stay at 4.5:1 or more in every variant and scheme.
- **Colour picker:** the value field is opaque, and the alpha ramp draws only the token checker.

### Added

- Gallery: a Compare A/B page that shows any two variants side by side in embedded frames. The address keeps the page and, for each side, the variant, mode, ink colour and shadcn palette.

## [0.10.0] — 2026-11-19

### Changed

- **Opt-in variant bundles (breaking)** — `@osmova/quasar-design-system/css` (and `css/layered`) now ships the
  shared grammar plus the default `win` variant, built to `dist/css` (about 25 KB gzipped, against about 70 KB for every variant together).
  Every other variant is its own complete stylesheet, `css/variants/<name>` and `css/layered/variants/<name>`
  (`ink`, `one`, `term`, `shadcn`, `zen`, `glass`; 26–43 KB gzipped), imported **instead of** `./css`. Each file keeps
  the original rule order minus the other variants' rules, so rendering is identical to the single bundle.
  Apps that used a non-default variant must switch to that variant's file; `css/all` and `css/all/layered`
  keep the previous everything-in-one SCSS entries. The CSS budget now applies to the core and to each variant.
- **`fluent` is now `win`** — the default variant follows Windows 11 / WinUI 3 rather than Fluent 2. The
  body class is `qds-variant-win`; `fluent` (like `air` and `studio`) stays accepted as a legacy input
  and normalizes to `win`, so stored preferences and `?variant=fluent` links keep working. Selectors that
  targeted `.qds-variant-fluent` must move to `.qds-variant-win`.
- **`glass` no longer aliases `fluent` (breaking).** A configured or persisted `variant: 'glass'` now
  selects the new glass variant instead of resolving to the default; import `css/variants/glass` for it. To keep
  the previous look, use `variant: 'win'`; a stored `glass` record is not migrated. `air` and `studio` still
  resolve to `win`.
- **Win WinUI 3 fidelity** (win variant only; every other variant keeps its paint). Values follow WinUI's
  `Common_themeresources_any.xaml` and are emitted on `.qds-variant-win`, so they apply wherever the runtime sets
  the win variant:
  - Role-filled buttons (`color` standard/unelevated) draw a softer bottom edge: light
    `--qds-control-stroke-on-accent-bottom` `rgba(0,0,0,.4)` -> `rgba(0,0,0,.2)` (dark unchanged at `.14`).
  - Button glyphs render at full opacity (`--qds-control-icon-opacity` / `-active` `.72`/`.88` -> `1`; chip icons
    follow, while the dropdown chevron stays a `.72` secondary hint), and dense buttons keep a 16px glyph
    (`--qds-button-dense-icon-size` 14px -> 16px).
  - Button labels use Regular 400 instead of Semibold 600.
  - Checkbox and radio are 20px (was 16px) with a 12px check glyph; the radio dot is 12px at rest, 14px on hover
    and 10px pressed. Dense controls stay 16px.
  - The slider thumb's accent dot is 12px at rest (was 10.8px), 14px on hover and 10px pressed.
  - Light `--qds-fg-disabled` `#bdbdbd` -> `rgba(0,0,0,.361)` (TextFillColorDisabled). Disabled role-filled
    standard/unelevated buttons (not QBtnToggle segments) use AccentFillColorDisabled with
    TextOnAccentFillColorDisabled and no edge, instead of the neutral disabled fill.
  - Subtle hover/pressed fills follow SubtleFillColorSecondary/Tertiary, so pressed is lighter than hover:
    light `.04`/`.08` -> `.035`/`.024`, dark `.06`/`.10` -> `.059`/`.039`.
  - Dialogs follow ContentDialog instead of thick acrylic: a LayerFillColorAlt top layer (light `#fff`, dark
    `rgba(255,255,255,.051)`) over the `--qds-surface-1` base, a SurfaceStrokeColorDefault border
    (`rgba(0,0,0,.06)` / `rgba(255,255,255,.12)` -> `rgba(117,117,117,.4)`), and a last `QCardActions` row drawn as a
    base-coloured footer band with a `--qds-card-stroke` top divider and 24px padding (was 16/24/24px); the body
    section above it pads 24px (was 8px). Menus, tooltips and QBottomSheet keep acrylic. Dialogs open from a 105%
    scale (was 96%), like ContentDialog; reduced motion still collapses it.
  - `--qds-bg-overlay` follows SmokeFillColorDefault: light `rgba(0,0,0,.4)` / dark `.5` -> `rgba(0,0,0,.302)`.
  - Tabs follow SelectorBar/NavigationView: the active indicator is a centred 16 x 3px pill (was the label width)
    and the vertical indicator 3 x 16px (was 8px inset); idle labels use `--qds-fg-default` (was `--qds-fg-muted`),
    hover dims to `--qds-fg-muted`, and hover no longer previews a grey indicator.
  - QBtnToggle follows the Toolkit Segmented: idle labels use `--qds-fg-default` (was `--qds-fg-muted`) and the
    selected segment carries a centred 16 x 3px accent pill.
  - The toggle knob is 12px at rest (was 14px), 14px on hover and 17 x 14px pressed. Dense toggles are unchanged.
  - `--qds-stroke-divider` follows DividerStrokeColorDefault: light `#e0e0e0` -> `rgba(0,0,0,.058)`, dark `#525252`
    -> `rgba(255,255,255,.082)`; table rules use it too (was `--qds-stroke-subtle`).
  - Dark `--qds-text-muted` follows TextFillColorSecondary: `#adadad` -> `#cccccc`.
  - Keyboard focus follows the WinUI focus visual: a 2px FocusStrokeColorOuter ring (light `rgba(0,0,0,.894)`, dark
    `#fff`; was the `--qds-stroke-focus` accent) with a 1px gap (`--qds-focus-ring-offset` 2px -> 1px) that reads as
    the inner ring. Inset rings on filled joined-group segments keep the on-fill ink; forced colours keep `Highlight`.
  - Flyouts sit at WinUI elevation 32: `--qds-menu-shadow`, `--qds-notification-shadow` and `--qds-elevation-flyout`
    `--qds-shadow-16` -> `--qds-shadow-28`. The flyout stroke follows SurfaceStrokeColorFlyout
    (`--qds-material-stroke` light `rgba(0,0,0,.06)` -> `.058`, dark `rgba(255,255,255,.12)` -> `rgba(0,0,0,.2)`).
  - The Mica backdrop tints with the brand only: the accent top-right wash becomes a bottom-right brand wash.
    Opaque and reduced-transparency fallbacks stay flat `--qds-surface-1`.
  - `--qds-font-family` / `--qds-font-family-display` lead with Segoe UI Variable Text / Display, then Segoe UI, then
    the existing stack; nothing is bundled, so other platforms render as before.
- **Win uses the Windows 11 accent and status palette** (win variant only). Primary follows the default accent ramp:
  light `#005FB8` with `#003E92` link text, dark `#60CDFF` with black labels and `#99EBFF` link text. Positive,
  negative and warning follow Success `#0F7B0F`/`#6CCB5F`, Critical `#C42B1C`/`#FF99A4` and Caution (light
  `#925600`, one step darker than `#9D5D00` so the pressed fill keeps 4.5:1; dark `#FCE100`), with InfoBar tonal
  washes. Info follows the Attention accent instead of grey. Secondary and accent are unchanged. The dark Mica wash
  is fainter (0.18 → 0.07). Because these values live on `.qds-variant-win`, apps that rebrand win override
  `--qds-color-*` on the body (or `.qds-variant-win`), as for zen and glass.
- **Ink redesigned as a single-ink e-ink interface (breaking for ink).** One ink on flat paper: charcoal by default,
  or black or navy through the new `inkColor` option (`setInkColor()`, `INK_COLORS`, `InkColor`) or `data-qds-ink`.
  Dark is the same ink inverted. Colour roles render as solid ink, outline, double stroke or fill patterns (hatching,
  dots, ruled lines), selection and active states invert, depth is a hard offset sheet, and motion is near-instant.
  One red per scheme marks negative, error and destructive states (negative fills keep their cross-hatch). Media
  renders greyscale; `qds-media-color`, `qds-media-color-hover` and `qds-media-color-reveal` opt back into colour.
  Type is Atkinson Hyperlegible Next, with handwriting (Caveat) only on display titles, `<em>`/`<i>` and the opt-in
  `.qds-hand` / `.text-hand` classes; load them with `@osmova/quasar-design-system/fonts/ink.css`. Same `ink` id;
  `feather` still maps to `ink`. Apps that relied on ink's pastel role colours should move to `zen`.
- **Zen rebuilt as a soft tactile grammar** (zen only): warm depth model, sage palette, Figtree UI and Fraunces
  display faces (load them with `@osmova/quasar-design-system/fonts/zen.css`), and all zen rules in one partial.
- **Zen follows component props** (zen only): `unelevated`, `push`, `square`, `outline`, `standout`, fab, group,
  pagination and skeleton props render as zen variants of themselves; ghost and borderless fields drop the well and keep
  a thin line; italic display type is limited to h1–h3 and display titles; QWindow gets a zen sheet.

### Fixed

- Toolbars and segmented controls inside a dark card now flip with the card.
- The runtime now also removes a stale `qds-variant-fluent` class (server-rendered or hand-written) from its target.

### Added

- **Missing-stylesheet warning** — in development, the runtime warns once per variant when the active
  variant's stylesheet is not loaded (for example `variant: 'zen'` with only `./css` imported). It reads a
  `--_qds-variant` sentinel each variant scope defines, and stays silent in production, SSR and on errors.
- **`glass` variant** — inspired by Apple's design language, and the seventh canonical variant.
  Controls and navigation float on a translucent functional layer above opaque content: the header
  and footer carry no fill or rule of their own, and a uniform glass bar with a hairline divider appears once
  content scrolls under them, related bar buttons share one glass capsule (toolbars inside content stay plain, or opt in with
  `.qds-glass-bar`), a docked sidebar runs edge to edge on glass while an overlay sidebar floats inset, dialogs and
  bottom sheets float inset with a large radius, alerts and partial sheets are regular glass, content tabs are a
  recessed segmented control while bar tabs float on glass, and menus open with a short spring.
  Prominent controls (buttons, tab bars, segmented controls, switches) are capsules, as are switch and slider knobs; dense controls and
  fields are rounded rectangles; nested shapes are concentric — a nested block, menu row, sidebar row or
  dialog field takes its container's radius minus the padding between them. Tint is reserved for role
  fills and selection, titles are bolder, and safe-area insets reach the header, footer, sidebar and
  bottom sheets. It uses the native system font stack and ships no Apple font, symbol or artwork.
  Translucency is decoration only: `@supports not (backdrop-filter)`, `prefers-reduced-transparency`,
  forced colours and `prefers-contrast: more` all resolve to opaque surfaces, and increased contrast
  also deepens the accent and restores a 3:1 edge on every control. Every role fill clears WCAG AA
  against its label in both modes. Fields, checkboxes, radios, switch and slider tracks, outline buttons
  and the selected tab or segment keep a 3:1 boundary; labelled buttons, chips and bars use a hairline,
  and disabled buttons drop to the plain border. Under forced colours the selected tab and segment
  take a system outline.

## [0.9.2] — 2026-11-18

### Fixed

- **Bare heading styles no longer override app heading classes** — `body.qds-ui :where(h3)` had specificity
  (0,1,1), so an app's `.card__title` on an `h3` rendered at the h3 type step. Headings now use
  `:where(body.qds-ui) h3` (element specificity): they still replace Quasar's bare `h1`–`h6` sizes and lose to any class.

## [0.9.1] — 2026-11-05

### Changed

- **Zen borders in two tiers** (zen only): blocks, dividers and separators (cards, tables, bordered
  lists, drawer/header/footer, settings cards, steppers, uploaders, editors, badges, menu and sheet
  separators) take the quiet `--qds-stroke-default` line (about 1.6:1) instead of `--qds-stroke-strong`
  (5.5:1 light / 5.35:1 dark). Controls and floating overlays keep `--qds-stroke-strong`, retuned to
  `#7b756b` light and `#8b8881` dark: the softest edge that still clears 3:1 against every surface
  step and role wash (worst pairing 3.11).

### Fixed

- **Shadcn switch** (shadcn only): `QToggle` follows the shadcn v4 Switch. The on track now fills with
  the primary (it stayed grey), the off track is a borderless input fill (80% in dark), and the off thumb
  is the foreground in dark and, in light, the background ringed in `--qds-text-muted` (at least 4.19:1 on
  the track), so on and off read apart in both schemes. The on thumb uses the role's on-fill colour; the
  focus halo still shows on `:focus-visible` only.

## [0.9.0] — 2026-11-04

### Added

- **Shadcn brand accent** (`shadcnAccent`, default `'none'`): an optional accent layered over any of the
  five shadcn base palettes. It repaints only primary, ring and sidebar-primary (fill, on-fill pair,
  calibrated hover/pressed states, readable `--qds-fg-primary`), light and dark, including local-dark
  boundaries. First accent: **blue** (`#2563eb` / on-fill white). CSS-only usage:
  `data-qds-shadcn-accent="blue"` on the shadcn scope. Runtime: option, persisted state,
  `shadcnAccent` computed and `setShadcnAccent()`; exports `SHADCN_ACCENT_COLORS`,
  `ShadcnAccentColor`, `isShadcnAccentColor`. With `'none'` (default) the CSS output for existing
  consumers is unchanged. T184 parity now admits `data-qds-shadcn-accent` rules as an added profile.

## [0.8.1] — 2026-11-03

### Fixed

- **QWindow body scrolling**: `.qds-window__body` used `min-height: 100%` inside QWindow's wrapping
  `.row` body, so content taller than the window grew its flex line past it and was clipped with no
  scroll. It now takes `height: 100%` of the definite-height native body, so it scrolls.

## [0.8.0] — 2026-10-20

Stable release of the 0.8.0 line: everything from `0.8.0-rc.1` (the reference-driven Fluent 2
rebuild), `0.8.0-rc.2` (materials) and `0.8.0-rc.3` (the shadcn variant), plus the Windows 11
control layer, the form and app compositions and the Ink / Term / One variant reworks below.

### Breaking changes

- **Variant IDs**: `mobile` is now `one` and `terminal` is now `term` (labels **One** and **Term**).
  The runtime writes `qds-variant-one` / `qds-variant-term` and `data-qds-variant="one|term"`. `mobile` and
  `terminal` are still accepted as legacy aliases (options, `setVariant`, persisted state), but the
  `.qds-variant-mobile` / `.qds-variant-terminal` classes are no longer emitted or styled; update any consumer
  selectors that target them. The `$variants` map in `./tokens/default` is keyed `one` / `term` as well.
- **Pressed primary**: `--qds-color-primary-pressed` is now derived from the fill-state tokens (a lighter
  Fluent press) instead of the fixed dark `#0c3b5e`, and the `primary-pressed` key is removed from the `$palette` /
  `$dark-palette` maps in `./tokens/default`. Consumers that read either should use `--qds-color-primary-dark` for
  a darker primary.
- **One (One UI 8 neutral)**: One palette, surface, text, border, role-wash, focus-block and shadow token
  values changed. Light page `#f2f2f2` with white blocks, dark true-black page with `#1a1a1a` blocks; the lavender
  focus-block cast, Mica tint and card tints are gone. Calm blue accent (`#1b5fcf`, dark fill `#2f6fdc` with
  light-blue `--qds-fg-brand`) and desaturated role fills with white text, ≥ 4.5:1 at rest and hover in both modes
  (hover and press darken). Muted text, placeholders (including hovered fields), brand text and the focus ring meet
  contrast on every One surface (fixes the 4.05 dark placeholder and 4.18 muted-on-focus-block gaps).

### Added

- **`zen` variant** — a soft reading surface and the sixth canonical variant. Warm linen paper
  (`#faf8f3` through `#ddd4c4`) with a muted sage primary (`#4f6245`), Figtree for UI and Literata
  for reading, 12px control
  and 20px block radii, and gentle diffuse depth. Its governing rule is that **boundary is essential
  and depth is decorative**: every control and block carries a real 1px edge, so nothing is legible
  by shadow alone. Hover steps the face up a surface and pressed steps it down into an inset, so
  depth never grows on press; nested blocks step by tone rather than stacking a second drop. Role
  fills drop the stroke and carry their own on-fill foreground. The opt-in `.qds-reading` class
  removes decorative depth and motion while every boundary survives.

- **Fields**: a Windows 11 (WinUI 3) finish, with a layer fill, an elevation border and a strong bottom stroke.
  On focus the field switches to the input-active fill and shows the accent bar. Fields have no halo by default.
  Quasar `color`, forced colours and reduced motion are respected.
- Field anatomy:
  - A required mark on labels of `required` / `aria-required` controls, or with `.qds-field--required`.
  - `.qds-field__hint` for the QInput `#label` slot.
  - A `.qds-form-field` wrapper for any control: header, label, hint, description, help and error, with
    `--required` and `--horizontal` modifiers.
- Field variants: `.qds-field--ghost` and the `.qds-field--positive` / `--warning` validation tints.
- Form compositions:
  - `.qds-field-group` joins inputs, selects and buttons.
  - `kbd` / `.qds-kbd` keycaps.
  - `.qds-field--stepper` number fields.
  - `.qds-field--dropzone` file tiles.
  - `.qds-pin` code rows.
  - `.qds-option-group--card` option tiles.
- Settings cards: `.qds-settings-group` / `.qds-settings-card` rows with icon, header, description and action,
  plus an expander variant on `QExpansionItem`.
- App compositions:
  - `.qds-menu-row` rich menu items with `__icon`, `__title`, `__caption` and `__description`; multi-line rows
    align to the title line.
  - `.qds-subpage-tabs`: left-aligned 36px underline tabs over a hairline divider, with padded panels below.
  - `.qds-table-segmented`: a 24px `QBtnToggle` inside a 32px dense table row.
  - `.qds-tile-grid` / `.qds-tile` dashboard tiles with `__icon`, `__label`, `__value`, `__meta` and a `__spark`
    sparkline; `--alert` / `--warning` / `--positive` tint the icon, meta and sparkline and add a tone ring that
    stays visible in cards, Ink and forced colours.
  - `.qds-sr-only` visually hidden text.
  - Tokens `--qds-tile-min-width` (9rem) and `--qds-tile-spark-height` (2rem).
- Gallery: a new **Forms** tab covering:
  - anatomy, variants × sizes and states;
  - compositions;
  - Store-style category pills;
  - a Windows 11 Settings-style page.
- Gallery: a new **Apps** tab with consumer-app compositions on the Mica backdrop:
  - a split button with rich menu rows;
  - an expanded and mini NavigationView with nested destinations;
  - a four-tab settings subpage;
  - a dense table with segmented controls and expandable incident rows;
  - Dashboard, List-detail and Dialog flow screens with a responsive tile grid.

### Changed

- **Fluent**: filled-role labels no longer dissolve into their own fill on hover and press.
  `--qds-text-on-fill-pressed-mix` moves from `90%` to `100%`, matching Windows 11 / Fluent 2, where the
  on-brand foreground is constant across rest, hover and pressed and only the fill moves along the
  brand ramp. Worst measured label contrast rises from 3.766 to 4.298 in light and 3.844 to 4.233 in
  dark. No other variant is affected: each already re-declared `100%`.
- **Fluent**: the field clear/password action now has a visible focus ring. It carries Quasar's
  `no-outline` utility (`outline: 0 !important`), which silently defeated the previous rule, so the ring
  is routed through the same importance channel QBtn already uses.


- **Windows 11 control layer**: new tokens `--qds-control-fill-input-active`,
  `--qds-control-stroke-default|secondary|strong|top|bottom|on-accent-top|on-accent-bottom`, `--qds-card-fill`,
  `--qds-card-stroke` and `--qds-control-halo`. `--qds-control-fill-*` are now translucent layer values instead of
  aliases of `--qds-surface-*`, so surface overrides no longer flow into them; override the control tokens directly.
  Ink, Term, reduced transparency, forced colours and browsers without `backdrop-filter` use opaque layers and
  no halo.
- **Buttons**: neutral filled buttons use the layer fill with an elevation border; accent buttons gain a light top
  and dark bottom edge (not on date picker selections); pressed neutral text is muted.
- **Chips**: layer fill with an elevation border; clickable and selected chips show the halo.
- **Cards**: a flat translucent layer with a hairline `--qds-card-stroke`; `--qds-card-shadow` defaults to `none`.
  Nested cards stay strokeless; maximized dialog cards stay opaque.
- **Lists**: the active item is a subtle pill with an accent indicator bar.
- `.qds-field--required` is visual only; pair it with `required` or `aria-required` for assistive technology.
- **Fluent geometry (Windows 11)**: `--qds-radius-control` is 4px and `--qds-radius-lg` (cards, dialogs, tables,
  bordered lists) is 8px; list and navigation rows (`--qds-row-radius`) use the 4px control radius at 36px. Ink,
  One and Term keep their own radii. Quasar's compile-time Sass radii (`$generic-border-radius` and friends) come
  from `$radius control` and are global to every variant, so QTable cards, `.rounded-borders` and default-shape
  QSkeletons now read the runtime radius tokens instead.
- **Fluent light surfaces**: a Mica-like base — `--qds-surface-1` `#f3f3f3`, `--qds-surface-2` `#eeeeee`,
  `--qds-surface-3` `#e8e8e8` — so layers separate from the page. Dark surfaces are unchanged.
- **Solid role buttons**: in Fluent, hover and press lighten toward the layer (95% / 90% of the role fill) and the
  pressed label uses the 90% on-fill text, keeping ≥ 4.5:1 at rest and hover and ≥ 3:1 pressed for every role in
  light and dark. New tokens `--qds-color-primary-hover`, `--qds-fill-hover-mix`, `--qds-fill-pressed-mix`,
  `--qds-fill-state-base` and `--qds-text-on-fill-pressed-mix`. Checked checkbox, radio and toggle hovers use
  `--qds-color-primary-hover` too. Ink, One and Term keep their darker states.
- **Touch**: coarse pointers use a 32 / 40 / 48px control ramp (`--qds-control-size-lg` is now 48px) so dense,
  default and large controls stay distinct; toggles, which size from it, grow to 48 × 24px. Dense toolbars read
  the new `--qds-toolbar-dense-min-height` (40px; One 48px).
- **Fields**: filled and standout hover fills mix 8% of the foreground instead of 12%, keeping placeholder and
  affix text ≥ 4.5:1 in Fluent.
- **Tabs**: a floating badge inside a tab stays within the tab strip instead of being clipped.
- **Field groups**: below 30rem, groups of three or more unlabelled children wrap — the first child takes its own
  row and the joined corners follow the wrap. Pairs and groups with labelled fields stay on one row.
- **Navigation**: in a `q-drawer` or `nav`, a collapsed `QExpansionItem` (or any expansion in a mini drawer) with
  an active child shows the 3px indicator on its header; other collapsed expansions do not.
- **Expansion items**: hovering, focusing or pressing an expanded header now adds a state layer.
- **Split buttons**: the chevron segment is narrower (8px side padding, 34px wide at 32px height).
- **Mini drawer**: 4px list padding, so items are 40px wide at `:mini-width="48"`.
- **Forced colours**: navigation indicator rails and the selected `.qds-table-segmented` segment use `Highlight`.
- **Ink (paper)**: a warm paper palette — light page `#f1ece4`, sheets `#fbf9f5` (never white), charcoal `#2e2c28`
  ink; dark page `#1f1e1b`, sheets `#282622`, paper-tone text. Light role fills are muted pigments with paper text,
  dark ones pastels with charcoal text, so every solid role button is ≥ 4.5:1 at rest, hover and press (fixes the
  accent, warning and info hover gaps). Role washes are desaturated pastels.
- **Ink surfaces**: cards are paper sheets with a hairline instead of a lavender wash; nested cards and tiles are
  page-tone wells with a hairline. Menus, tooltips, dialogs, bottom sheets and toasts take a crisp
  `--qds-stroke-strong` rule; the dialog scrim is a warm ink tint. Drop shadows (including `--qds-elevation-*`),
  card tints and the inner-loading blur are off. Buttons use one hairline instead of the Win11 two-tone edge; fields
  keep their `--qds-stroke-strong` bottom edge (≥ 3:1 on page, sheet and well).
- **Ink selection and states**: checked checkboxes, radios and toggles fill with the charcoal (dark: paper) primary
  and an on-fill glyph; pressed primary mixes toward the sheet so hover and press differ; `--qds-fg-on-brand` and
  `--qds-text-on-solid` use the paper on-fill.
- **Ink rows**: the 40 / 36px list and menu rows apply to fine pointers only, so coarse pointers get the 44px touch rows.
- **Term (crisp)**: opaque warm-cream light panes (`#f8f6f0` on `#eeebe2`) and warm near-black dark panes (`#141412`
  on `#0c0c0b`), charcoal / paper text, and no glow, drop shadows (including `--qds-elevation-*`), card tints or Win11
  two-tone edges. Thin and thick materials (tooltips, dialogs, bottom sheets) and the header are solid; regular
  acrylic stays on menus and opt-in `.qds-material` surfaces, with a crisp hairline. Muted text is ≥ 4.5:1 on every
  surface (fixes the 4.13 placeholder and inactive `QBtnToggle` segment); the light negative fill is `#e86a6a` and
  role presses mix 82% so every solid role button is ≥ 4.5:1 at rest and hover and ≥ 4.4:1 pressed.
- **Term strokes**: controls, fields, outline buttons and overlays use `--qds-border` (≥ 3:1 on every surface; outline
  role buttons are ruled in their role text colour); cards, nested cards, tiles, tables and steppers use the subtler
  decorative `--qds-card-stroke`. Error, positive and warning field strokes use the role text colours (≥ 3:1). Cards
  stay opaque Term panes even inside another variant's scope.
- **Term amber**: amber stays a fill with dark ink. Solid role buttons (including the selected `QDate` day), checked
  checkboxes, radios, toggles, slider thumbs and the slider selection carry a rule in their on-fill ink so they stay
  bounded on cream; focus rings, tab rails and brand text use `--qds-fg-brand` (≥ 5.9:1); rating stars deepen to
  ≥ 3:1. Neutral buttons drop the amber tint; the active `QBtnToggle` segment takes the control hairline.
- **Term rows**: the 38 / 32px list and menu rows and 38px expansion headers apply to fine pointers only, so coarse
  pointers get the 44px touch rows.
- **One surfaces**: cards and blocks separate by tone and roundness (24px radius, no stroke); nested cards, tiles,
  carousels and settings cards take the grey `--qds-surface-focus-block`; dialogs (28px), floating bottom sheets
  (all corners rounded, inset from the edges) and windows sit on `--qds-surface-transient`, and controls, cards and
  fields inside them step one tone up from the overlay. Card headers drop the brand wash; carousels sit on a block
  tone; explicit bordered steppers, framed media, bordered tables and bordered uploaders keep their stroke. The mini
  drawer rail is one block. Menus keep their acrylic.
- **One controls**: pill buttons, pill segmented tracks and tabs (the dark selected segment is a lighter step);
  fields fill with the nested grey (filled and standout too, and flip inside nested blocks) behind a 1px perimeter
  that is ≥ 3:1 on blocks and nested blocks; focus and validation states draw a 2px perimeter in the brand or role
  colour instead of the focus bar. Neutral controls keep one subtle hairline (no Win11 two-tone edge). Field-group
  buttons follow the field radius. Pressed primary is one step darker than hover. Active list and navigation rows
  take the brand wash with brand text, so they stand out from their block. `QDate` fits narrow containers (flexible
  day cells, compact navigation arrows).
- **One rows**: 48 / 40px list and menu rows and 48px expansion headers on fine pointers; coarse pointers keep the
  56 / 48 / 52px One UI touch rows.
- **Term dense buttons** follow `--qds-control-size-sm` like dense fields (24px fine / 32px coarse; was a fixed
  28px), so dense controls in one row share a height.

### Fixed

- Shadcn QWindow close-action focus uses the system Highlight color in forced-colors mode without
  adding important declarations or changing the other variants' window surfaces.
- One and Term QWindow close-action focus rings use contrasting role foregrounds on library-controlled
  surfaces while preserving their resting and hover paint.

- QBtn `no-caps` is respected in variants that uppercase controls (Term).
- Quasar `text-weight-*` / `text-bold` utilities win over the QDS type scale on headings and `text-*` steps again,
  and `text-lowercase` / `text-capitalize` win over the uppercase overline.
- Plain prose links inside `.qds-ui` take `--qds-fg-brand` (visited too), a soft underline that firms on hover and
  the QDS focus ring; links with any `q-` class (Quasar components, spacing utilities) keep their own styling.
- Custom `[role="button"]` / `[role="link"]` elements with a `tabindex` (and no `q-` class) get an inset QDS focus
  ring instead of the browser one (zero specificity, so components keep theirs).
- QChip `color="grey"` takes the neutral layer, as role chips take their tonal fill, instead of default text on the
  palette grey.
- Joined QBtnGroup / split-button segments draw their focus ring inside their own edge (in the on-fill ink on role
  fills), so it no longer squares off against the next segment or overlaps nearby rows.

### Migration notes

- Replace `mobile` with `one` and `terminal` with `term` in `configureDesignSystem` options,
  `setVariant` calls and any CSS that targets `.qds-variant-mobile` / `.qds-variant-terminal`.
  The old IDs still resolve, but those two classes are no longer emitted or styled.
- Stop reading `--qds-color-primary-pressed` as a fixed dark value, and stop reading the
  `primary-pressed` key from the `$palette` / `$dark-palette` maps in `./tokens/default`; use
  `--qds-color-primary-dark` where you need a darker primary.
- Re-check any layout tuned against the previous One palette and surfaces: blocks, focus blocks
  and role fills all moved, and the lavender cast and card tints are gone.

### Verification

- `pnpm verify:publish` (`css:budget`, `build`, `typecheck`, `test:runtime`, `pack:dry`) green;
  `test:runtime` 40/40; `typecheck` 0 errors.
- CSS budgets under their reviewed caps on both the default and layered entries.
- Playwright gallery gate 804/804, and the pinned screenshot job 84/84 on two consecutive
  non-update runs; shared catalog contracts and the Storybook proof green.
- The packed tarball was installed into a scratch consumer: all four Sass entries compile and the
  runtime loads under SSR with no DOM.

## [@osmova/quasar-design-system 0.8.0-rc.3] — 2026-10-14

### Changed

- Publish the design system under the `@osmova/quasar-design-system` npm scope on `next`.
  Update package imports and installation examples without changing the exported API or visual styling.
  Existing `@bastvi/quasar-design-system` releases remain available; their versions and release tags are unchanged.
- Move the repository to `Osmova/quasar-design-system` and the live gallery and component catalog to
  `https://qds.osmova.com` and `https://qds.osmova.com/histoire/`.

## [0.8.0-rc.3] — 2026-10-14

### Added

- **Shadcn variant**: opaque New York-inspired native Quasar styling with Neutral (default), Gray, Zinc,
  Stone, and Slate palettes; `shadcnBaseColor`, `setShadcnBaseColor()`, `SHADCN_BASE_COLORS`, and the
  `ShadcnBaseColor` type. Palette selection persists with mode/variant and survives variant switching;
  invalid values normalize to Neutral and older storage records retain configured defaults.
- CSS-only same-element palette/mode scopes, local-dark rebinding, observable explicit-light boundaries,
  SSR/teardown checks, and an isolated MIT-pinned shadcn-vue reference with Inter/Phosphor normalization.
  No mandatory Tailwind/Reka dependencies; shadcn requires Quasar >=2.35 without narrowing the existing peer range.
- Mandatory runtime checks in `verify:publish`, finite compressed/gzip budgets for both CSS exports,
  separate optional-extension allowances, and pinned gallery/reference screenshot-pair CI gates.
- Gallery regression coverage for variant-card bounds and pagination, multiline font geometry, and
  table fullscreen across all five variants in light/dark and desktop/mobile, plus Fluent dark scene contrast.
  Legacy variant aliases remain covered by the theme tests.

### Changed

- Shadcn's shared prose, typography, custom focus, and semantic role grammar are scoped to the new
  variant; existing Fluent/Ink/One/Term styling is retained. Ordinary filled shadcn buttons use primary,
  while native contextual controls and literal palette colors retain their own grammar. Semantic on-fill
  text takes precedence over normal author color; inline important color remains authoritative.
- Shadcn text/focus and hover/pressed fills are calibrated for contrast after sRGB quantization; official
  legacy Gray/Slate sidebar gaps are explicit aliases, not invented upstream values. Custom targets cover
  descendants only; body targeting is required for full portal/plugin styling.

### Fixed

- Gallery variant cards and pagination stay within their mobile bounds without overlapping controls.
- Gallery font samples use readable multiline line spacing without overlapping glyphs.
- Gallery tables remove their demo margin in fullscreen so the table covers the full viewport and restores
  its original spacing on exit.
- The Fluent dark gallery scene uses an opaque reading surface with AA text contrast over its wallpaper.

## [0.8.0-rc.2] — 2026-09-29

### Added

- **Materials**: Windows 11 / SwiftUI-style acrylic on overlays — menus, popups, pickers, and notifications
  (regular), dialogs and the bottom sheet (thick), tooltips (thin) — with a hairline stroke and an inner top edge
  highlight.
  New tokens `--qds-material-*`, `--qds-mica-alt`, `--qds-backdrop`; opt-in `.qds-material` (`--thin`, `--thick`)
  for cards and other elements. Solid fallbacks without `backdrop-filter`, under
  `prefers-reduced-transparency: reduce`, and in forced-colors mode; `ink` stays solid.
- Menus fade and scale in from 98%; dialogs scale from 96% with a fade. Quasar `transition-duration` values
  shorter than the token still apply; longer ones are capped.
- `pnpm css:budget` (`scripts/css-budget.mjs`) caps `!important`, doubled Quasar class selectors, and component
  stylesheet lines; `verify:publish` runs it first.
- Icon-size ramp `--qds-icon-size-xs|sm|md|lg` (12/14/16/20px); `--qds-control-icon-size-*` alias it.
- The gallery gate lints sub-elements across the atlas families: no Material ligature icons, chat bubble tails,
  tree L-connectors, play-triangle carets, or raw white/black fills, and the icon-size tokens resolve.

### Changed

- The page shows the Mica backdrop (`--qds-backdrop`, a `background` value) on a fixed `body::before` layer tied
  to the window; header, footer, drawer, and toolbars use the opaque `--qds-mica-alt` tint (`--qds-toolbar-bg`).
- The bottom sheet is full-bleed below 600px and respects the bottom safe area.
- `--qds-menu-bg` now resolves to the translucent regular material; dialogs, menus, and tooltips carry the material
  stroke and edge highlight.
- Chat messages drop the bubble tail and use 32px circular avatars aligned to the bubble bottom.
- Stepper connectors pass through the dot centres; dot icons are 14px.
- QTree uses a single indent guide and the Phosphor caret (`tree.icon` in `qdsIconSet`) instead of the play triangle.
- QColor header and footer tabs are segmented controls; the swatch grid uses hairline gaps.
- Dark brand foreground (`--qds-fg-brand`) is lighter (≈ `#63acf6`) so brand text keeps 4.5:1 on hover layers.
- Dark thin material is 85% opaque (was 80%) so muted captions keep 4.5:1 over white content.
- Floating badges anchor 8px inside the host's top-end corner and grow outward instead of centring on it.
- Every `backdrop-filter` is emitted through one internal materials mixin; QInnerLoading now also carries the
  `-webkit-` prefix.
- Sass: `$control` no longer carries `icon-size-sm|md|lg`; read the new `$icon-size` map from `./tokens/default`
  instead (the `--qds-control-icon-size-*` custom properties remain).

### Fixed

- Multiline badges no longer break mid-word.
- Floating badges inside a QBtnGroup keep their counter width and paint above the next button.
- A coloured QBtnToggle keeps unselected segments unfilled with muted text; disabled segments stay unfilled.
- A floating badge no longer covers the last letter of an outline button label.
- Below 600px, banner actions stay on one end-aligned row.
- Breadcrumb icon separators no longer end a wrapped line.
- Gallery QRating row labels align with their card titles.
- README and the gallery Fonts tab describe Selawik as an optional display face; the display stack follows Inter.

## [0.8.0-rc.1] — 2026-09-28

Reference-driven Fluent 2 rebuild. Default controls are neutral-first; colour is
reserved for the primary action and status. The previous tonal look remains
available through opt-in classes.

### Breaking changes

- **Palette and neutral grammar reset** from the Fluent 2 web tokens: neutral
  grey surfaces, text, and strokes replace the warm cream neutrals and slate
  text; secondary is a charcoal neutral, info a neutral grey, accent marigold.
- **Control scale 36 → 32px**: buttons and fields use 24/32/40px
  (`--qds-control-size-sm|md|lg`); `dense` uses the 24px step.
- **Buttons are solid by default**: `color` + `unelevated` renders a solid role
  fill (was a tonal wash). No `color` renders the neutral button (surface fill,
  1px stroke). Badges with `color` are solid pills.
- **Fields place the label above the control** by default (32px control, 24px
  dense); the floating label moved to the opt-in `qds-field--float` (48px).
- **Radii**: controls 6px, cards and dialogs 12px.
- **Cards** lift with a layered shadow and no longer draw a stroke.
- **Dialogs** use a plain scrim without backdrop blur.
- **Lists and menus** use 32px desktop rows (36px comfortable) as rounded inset
  rows.
- **Removed** the `.qds-field--stacked` behaviour (label-above is now the
  default) and the `.qds-plugin-inner-loading` hook.
- **Selawik left the display stack**: `--qds-font-family-display` follows the
  body stack (Inter) unless an app sets it.
- `.qds-solid` is now meaningful only on chips; on buttons and badges it has no
  effect because `color` is already solid.

### Deprecated

- No-op tokens kept for compatibility and slated for removal:
  `--qds-tab-hover-bg`, `--qds-progress-stripe`, `--qds-media-frame-shadow`,
  and `--qds-card-border-mix`.

### Added

- `.qds-tonal` opt-in for the previous tonal wash on buttons and badges.
- Gallery Compare page placing Fluent 2 web components beside QDS defaults.

### Migration notes

- Keep the old tonal buttons or badges: add `class="qds-tonal"` next to `color`.
- Remove `class="qds-solid"` from buttons; `unelevated color="…"` is already
  solid. Keep it on chips that need a solid fill.
- Keep floating labels: add `class="qds-field--float"` to the field. Remove
  `qds-field--stacked`; the default already stacks the label above.
- Layouts sized around 36px buttons or 48px fields: re-check toolbars, table
  actions, and form rows against the 32px controls.
- Replace `.qds-plugin-inner-loading` with your own class on `QInnerLoading`
  if you relied on its blurred veil.
- Want Selawik for headings: import `fonts/selawik.css` and set
  `--qds-font-family-display: 'Selawik', var(--qds-font-family)` on `:root`.
- Stop reading or setting the deprecated tokens above; they no longer change
  the rendered output.

## [0.7.0] — 2026-09-16

Stable release of the Fluent 2 overhaul validated through the complete gallery,
accessibility, package, live-browser, and comparative visual gates. This release
contains all changes from `0.7.0-rc.1` through `0.7.0-rc.3` plus the final
post-RC accessibility corrections.

### Added

- Public field-label variants and responsive form-label utilities.
- Semantic geometry, row, state, typography, elevation, and progress tokens.
- Safe-area utility classes for One/mobile layouts.

### Changed

- Rebuilt Fluent field anatomy, selection controls, command surfaces, cards,
  lists, menus, tabs, sliders, and dark surface hierarchy around semantic tokens.
- Canonical variants are Fluent, Ink, One (`mobile`), and Terminal; legacy Air,
  Glass, Studio, and Feather inputs continue to normalize to supported variants.
- Unified Fluent radii and reduced Material-style chrome while preserving One
  touch geometry and the distinct Ink and Terminal systems.

### Fixed

- Ensured muted text meets WCAG 4.5:1 across Fluent and Ink light surfaces,
  including tinted role washes.
- Added accessible names to variant progress bars and retained clean axe and
  Lighthouse evidence.
- Corrected toggle thumb centering/travel, radio-dot scale, nested dark surfaces,
  media assets, responsive tabs, RTL geometry, and theme-transition test races.

### Verification

- Typecheck and package build pass.
- Playwright gallery gate: 168/168 desktop and mobile tests.
- Production Lighthouse: Accessibility, Best Practices, SEO, and Agentic
  Browsing all score 100 on desktop and mobile.
- Independent browser and comparative visual review returned GO.

## [0.7.0-rc.3] — 2026-08-27

Fluent 2 anatomy alignment + Material-tell removal, validated by comparative
vision-agent review against Fluent 2 official, Apple HIG, and Samsung One UI.

### Changed

- **Toggle/switch geometry rebuilt**: thumb 12px vertically centered in a 16px
  track (was off by 2px hanging below), symmetric travel (37.5% off, 75% on —
  was 20-62.5% with thumb buried in the track). Dense: 11px, 36%/80%. Mobile:
  44×24 track with mirrored travel. Radio dot scaled ×1.36 → 59.5% of the ring
  (was 44%). All offsets are `--qds-toggle-*` custom properties.
- **Quiet command surfaces**: QBtnGroup/QBtnToggle and the gallery mode/variant
  switcher no longer use a Material capsule shell (outer border + padding +
  filled rail). Transparent group with 1px hairline separators and quiet tonal
  selected/hover states — Fluent 2 command-surface anatomy.
- **Dark surface hierarchy repaired**: `surface-1` was darker than `surface-0`
  (inverted), causing nested panels to disappear. New order: canvas `#1a1d22`
  → raised `#21252b` → `#282d34` → `#31373f`. Expansion content is now opaque
  raised surface + hairline instead of an alpha-blended tint.
- **Radius unification (Fluent 2)**: cards 8px (was 12), controls/menus 4px
  (was 8/12). Ink/mobile/terminal keep their distinctive variant radii.
- **Slider/range thinned**: track 2px (was 6), thumb 16px (was 18), 1px stroke
  (was 3px), shadow removed.
- **Tab indicator**: 2px underline (was 3px rail).
- **One UI mobile**: list separators now inset-aligned with content (was
  full-width). Added `.qds-safe-bottom` / `.qds-safe-top` utility classes for
  `env(safe-area-inset-*)` rhythm.

### Fixed

- Stale gallery copy updated: "3px accent rail" → "2px accent underline".

## [0.7.0-rc.2] — 2026-08-25

Alignment republish: the npm tarball now matches the production site exactly.

### Changed

- Fluent light muted text darkened a further step `#5a6a80` → `#556579`, clearing
  WCAG 4.5:1 also on soft role washes (≥ 4.84:1 on info-tinted surfaces, ~5.0–7.1:1
  on standard surfaces).
- Linear-progress stripe gradient consumes the new `--qds-progress-stripe` token
  (added to `QDS_TOKENS` and the public token inventory test).
- List item caption/overline labels are themed via `--qds-fg-muted` instead of
  Quasar's raw `rgba(0, 0, 0, …)` defaults.
- Gallery shell: added meta description; `favicon.ico` shipped alongside
  `favicon.svg`. Test stabilization: 150ms settle after theme/variant switches in
  the catalog forms suite.

## [0.7.0-rc.1] — 2026-08-25

First public prerelease of the Fluent 2 overhaul (an intentional visual break).
Note: `0.6.4` was published to npm without a changelog entry; the committed `0.6.5`
was never published and is folded into this release track.

### Added

- Field label variant class contract: `qds-field--float` (animated center-to-border,
  the Fluent default), `qds-field--stacked-animated`, `qds-field--stacked`,
  `qds-field--start`, plus the `qds-form--label-start|--sm|--md|--lg` parent
  utilities. Start labels collapse to stacked below `45rem`.
- Semantic field geometry tokens: `--qds-field-size-sm/md/lg`,
  `--qds-field-label-size-rest/float`, `--qds-field-label-gap`,
  `--qds-field-label-column`, `--qds-field-value-inset-block-start/end`,
  `--qds-field-transition`.
- Shared row tokens `--qds-row-gap`, `--qds-row-radius`, `--qds-row-inset`, now
  consumed by menu, list, drawer, tree, option-group, markup-table, and editor
  toolbar styling instead of duplicated raw geometry.

### Changed

- **Semantic token migration** across all component families (`--qds-text` →
  `--qds-fg-default`, etc.). Old `--qds-text*` names remain defined as aliases in
  `src/themes/fallbacks.scss`, so existing CSS consumers keep working.
- Reworked field anatomy: 48px normal / 40px dense outlined and filled controls,
  vertically centered rest labels, animated border-float labels when
  focused/filled, protected value band, no label/value overlap.
- Tightened Fluent surface hierarchy (quieter cards with intentional hairlines),
  compact desktop selection-control geometry, lighter transient surfaces, and
  semantic table hover/selected state layers.
- Removed dead `.qds-variant-feather` selectors (~211 lines); the runtime already
  normalized `feather` → `ink`.

### Fixed

- Fluent light muted text darkened `#64748b` → `#556579`; token-name labels,
  list captions/overlines, and all small muted text now meet WCAG 4.5:1 on
  every light surface including soft role washes (≥ 4.8:1 on info-tinted
  surfaces, 4.93–7.1:1 elsewhere).

## [0.6.3] — 2026-08-06

### Added

- Expanded gallery and Histoire proof coverage across canonical variants, official Quasar states, stable public modes, responsive layouts, accessibility, RTL, and reduced motion.
- Added deterministic browser contracts for Fluent foundations, control geometry, low-chrome composition, semantic dark contrast, public token parity, and the optional QWindow extension.

### Changed

- **Variant convergence.** The visible variant set is now `fluent`, `ink`, `mobile` (One), and `terminal`. The Air visual system is removed; its low-border/selective-material behavior is absorbed by Fluent. Feather is renamed to Ink and is now a colored, flat, paper-neutral editorial surface with charcoal anchors and coordinated pastel role washes (no longer monochrome).
- Fluent inherits the legacy Air translucency behavior without the iOS palette or oversized geometry.
- Ink replaces Feather as the paper-neutral variant, now with deliberate pastel role surfaces across cards, tables, progress, badges, and selection.
- One (mobile) gains its own focus blocks and touch rhythm treatment distinct from Fluent.
- Gallery and Histoire variant switchers, scenes, and story controls enumerate the four canonical variants only. The Air showcase and Feather showcase are removed as public surfaces.
- Gallery mobile header layout repaired at 390px: single accessible horizontally scrollable tab strip with visible but non-obstructive overflow; compact control layout avoids competing clipped scrollers.
- Reworked Fluent buttons, fields, chips, icons, lists, ratings, cards, and QWindow chrome around a shared control scale, explicit framing, and measurable optical alignment.
- Separated normal chips, dense chips, and badges into a 30px / 26px / 22px hierarchy, and tuned Fluent dark semantic fills and soft surfaces independently from light mode.
- Replaced QWindow text glyph actions with Phosphor SVG icons while preserving the optional module and native QWindow behavior.

### Fixed

- Kept outlined labels, values, marginal icons, multiple chips, and validation messages aligned and contained across normal, dense, standalone, and mobile fields.
- Removed redundant card frames and separators while retaining explicit readable, bordered, transient, One, and Terminal boundaries.
- Prevented mobile tab arrows from covering neighboring labels and kept deep-linked active tabs inside dedicated arrow lanes.
- Removed fixture-created scene/comparison overflow, raw icon ligatures, undersized QWindow glyphs, and an extraneous QWindow attribute warning.
- Reconciled all 251 public token names with exact fallback/default token-layer emissions without narrowing the existing TypeScript token union.

### Compatibility

- Runtime legacy aliases preserved: `air`, `glass`, and `studio` inputs resolve to `fluent`; `feather` resolves to `ink`. Persisted state and body classes remain compatible.
- The `qds-variant-air`, `qds-variant-glass`, and `qds-variant-feather` body classes are no longer emitted for new sessions; legacy classes are cleared on variant change.
- Public TypeScript types expose `CanonicalDesignSystemVariantName` (`fluent` | `ink` | `mobile` | `terminal`) and `LegacyDesignSystemVariantName` (`studio` | `air` | `glass` | `feather`) for migration.

## [0.6.2] — 2026-07-29

### Fixed

- Removed duplicate borders, rounded corners, and shadows when a table is used as flush direct content inside a card, while retaining section separators and standalone table frames.

## [0.6.1] — 2026-07-08

### Changed

- Added reusable readable/opaque card surface and header classes for image-backed layouts, and updated the Scenes gallery to use them for stronger live contrast.
- Lightened Air typography weights and control icon opacity/stroke treatment so the variant reads thinner without losing contrast.

## [0.6.0] — 2026-07-07

### Added

- Added an optional `@bastvi/quasar-design-system/qwindow` module with `QdsWindow`, QWindow type re-exports, and opt-in QWindow extension styles at `./css/extensions/qwindow` and `./css/extensions/qwindow/layered`.
- Added gallery and Histoire QWindow proofs that import native QWindow CSS separately from the default QDS bundle.

## [0.5.6] — 2026-07-07

### Changed

- Deepened native-pattern styling and proof coverage for complex controls: `QStepper`, `QCarousel`, `QEditor`, and `QUploader` now expose richer active/done/error/navigation, thumbnail/control, toolbar/dropdown/focus, and upload-state treatments.
- Expanded picker coverage for `QSelect` multiple chips/menu states, `QColor` spectrum/tune/alpha views, `QDate` disabled/month/year views, `QTime` AM/PM landscape mode, and `QPopupEdit` popup chrome.
- Updated public project guidance to reflect built `dist/` TypeScript entrypoints and the current five built-in variants.

### Fixed

- Kept the catalog a11y gate green after adding QColor tune inputs by extending the existing known Quasar picker exclusion to QColor's internal unlabeled channel inputs.

## [0.5.5] — 2026-07-07

### Changed

- Rebalanced the Air variant so it is more translucent than Fluent while preserving contrast with stronger tonal tint, border, and chrome guardrails.
- Improved `QColor` picker chrome with cleaner tabs, animated state transitions, and square palette swatches.
- Refined `QTree` row spacing, indentation, hover treatment, and RTL-safe child padding.

### Fixed

- Kept `QToggle` knobs inset inside their tracks in normal and dense branches.
- Strengthened tab/tree hover transitions without changing active tabs back into filled pills.

## [0.5.4] — 2026-07-07

### Fixed

- Fixed the deployed gallery Media section `QVideo` proof overflowing into the following Scrolling section on wide viewports by constraining the demo iframe frame.

## [0.5.3] — 2026-07-07

### Changed

- Made the deployed gallery default to `system` mode so it follows the OS light/dark preference on first load.
- Added initial `sm` / `md` / `lg` control and icon-size CSS tokens for calmer default field, button, chip, and expansion control proportions.
- Rebalanced Fluent/default card material with clearer surface and border separation while keeping Air/acrylic card chrome softer.
- Updated the gallery icon proof row to exercise Quasar icon-set-driven controls and `sm` / `md` / `lg` button sizing.

### Fixed

- Fixed `QSlider` / `QRange` always-visible labels rendering as unstyled square chips, including dark mode.
- Reduced oversized/aggressive internal control icons for fields, selects, chips, buttons, and expansion chevrons.
- Updated visual expectations so deterministic tests explicitly force light mode where they assert light-token values.

## [0.5.2] — 2026-07-06

### Changed

- Softened the default Fluent card material by reducing resting card border mix and dark elevation weight.
- Retuned Air dark surfaces toward a cooler, airier material so Air separates more clearly from dark Fluent.
- Reworked `QBtnGroup`, `QBtnToggle`, and `QPagination` into cohesive segmented controls with shared shells and internal dividers instead of per-button boxes.
- Deepened `QDate` day/month/year, selected, today, focus, and range-state styling with tokenized rounded cells and range fills.

### Fixed

- Added gallery and Histoire `QDate` range examples plus Playwright assertions so range styling is covered by the release gate.
- Updated gallery visual assertions for the new Fluent/Air token contract and stabilized variant restoration after the legacy `glass` alias check.

## [0.5.1] — 2026-07-02

### Added

- Expanded Quasar sub-element proof coverage across the release gallery and Histoire catalog:
  - Forms and pickers now expose and test QSlider, QRange, QCheckbox, QRadio, QToggle, QOptionGroup, QFile, and QInput/QSelect state surfaces.
  - Data, navigation, and layout coverage now proves QAvatar, QPagination, QDrawer, and consolidated QTabPanels treatment.
  - Media, complex, progress, and loading coverage now proves QCarousel, QEditor, deterministic QUploader queue/progress/error/uploaded states, QScrollArea, QSplitter, QTimeline, QKnob, QCircularProgress, and QSpinner.
  - Overlay/plugin coverage now proves Air QMenu material, Air/Feather/Terminal Notify treatment, and plugin-scoped QInnerLoading.

### Changed

- Deepened built-in variant structure beyond token swaps:
  - **One** (`mobile` key) now has stronger touch-first row/menu/control rhythm, grouped tabs, and bottom-nav depth.
  - **Air** now has cleaner sheet/media/nested chrome treatment with low resting noise and contextual overlay depth.
  - **Feather** now has more matte paper/document styling for cards, tables, forms, popups, loading surfaces, and media.
- Expanded the gallery Variant lab with nested chrome and table examples.

### Fixed

- Added regression coverage for One rhythm, Air nested-chrome shadowlessness, Feather matte/table behavior, and existing Terminal typography/pagination behavior.
- Added final gallery and Histoire release gates for the expanded component proof wave.
- Ensured `configureDesignSystem({ rootClass })` always keeps the required `.qds-ui` scope class and treats `rootClass` as an additional hook, matching the documented CSS-scoping contract.

### Notes

- The following interaction-heavy states remain documented manual-only exceptions rather than brittle automated gates: QPopupEdit's teleported popup, QPageScroller scroll threshold, QSlideItem and QPullToRefresh gestures, QInfiniteScroll scroll-triggered loading, and any future LoadingBar ownership relocation.

## [0.5.0] — 2026-06-26

### Added

- Added `terminal` built-in variant (`qds-variant-terminal`): dark amber developer
  UI with near-black surfaces, #fcc40d amber primary, crisp hairline cards,
  restrained glow, and tight 6px control radius.
- Added terminal scene wallpaper SVG and Playwright variant/scenes expectations.

## [0.4.0] — 2026-06-25

### Added

- Added a gallery **Scenes** tab with deterministic owned SVG wallpapers for
  comparing `fluent`, `air`, `mobile`, and `feather` materials in image-rich
  contexts.
- Added visual scene tests covering scene mount, Air material tokens, and
  Feather paper/e-ink behavior.
- Added public inline icon-gap tokens for comfortable default spacing and
  compact dense spacing across buttons, chips, badges, and select chips.

### Changed

- Retuned default `fluent` card acrylic to use a neutral explicit tint token
  instead of primary-blue resting glow.
- Retuned `air` toward a modern matte-glass material with stronger blur,
  image-friendly translucency, and tokenized acrylic tint/depth.
- Refined `feather` as a warm paper/e-ink variant with minimal glass behavior,
  muted sage/earth actions, paper borders, and low-fatigue dark mode.
- Improved default Quasar coverage with explicit `QHeader` styling and focused
  `QBtnDropdown` / `QBtnGroup` / `QBtnToggle` assertions.

### Fixed

- Consolidated duplicate LoadingBar styling so the catalog/loading-data rule is
  the single source for the public QDS loading-bar treatment.

## [0.3.0] — 2026-06-24

### Changed

- **Built TypeScript entrypoints.** Runtime TS exports (`.`, `./runtime`, `./tokens`,
  `./themes`, `./icons/quasar-icon-set`) now resolve to pre-compiled ESM JS and
  `.d.ts` files in `dist/`. Consumers no longer need to compile this package's
  TypeScript — bundlers pick up the built output directly.
- `main` and `types` fields now point at `dist/index.js` and `dist/index.d.ts`.
- Export map uses `types` + `import` conditions for all TS entrypoints.
- Added `pnpm build` (`tsc -p tsconfig.build.json`) and wired it into
  `verify:publish` / `prepublishOnly`.
- SCSS, CSS, and font exports remain source-first (`src/`) — no change for
  Sass consumers.
- Packed tarball verified: all public subpaths (JS, `.d.ts`, SCSS, fonts) resolve
  from the extracted package.

### Notes

- Visual output, token contract, and component coverage are unchanged.
- Gallery, Histoire, and Playwright gates are unaffected.

## [0.2.0] — prior

- Initial public-surface release with source-only TS entrypoints.
- Fluent 2-inspired design tokens, Quasar component overrides, runtime theme
  controller, Phosphor icon set, and optional font CSS.
