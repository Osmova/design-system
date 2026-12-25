# Guide

The details behind the [README](../README.md).

## How the styling is layered

1. **Quasar Sass variables** (`quasar-variables`) change Quasar's own defaults where Quasar allows it.
2. **Design tokens** (`--ods-*` custom properties) hold every colour, size, radius and motion value.
3. **Component rules** cover what Quasar variables can't, scoped under the `.ods-ui` class that
   `configureDesignSystem()` adds to the body.

## CSS order and layers

The default `./css` bundle is unlayered. Quasar's CSS is unlayered too, so this package wins by coming
**after** Quasar, not through `@layer`. Always import it after Quasar's CSS.

If your app deliberately puts Quasar in a cascade layer, use the layered bundle instead. Declare the order before
importing anything:

```css
/* quasar-layered.css */
@layer ods-important, quasar, ods;
@import 'quasar/dist/quasar.css' layer(quasar);
```

```ts
import './quasar-layered.css'
import '@osmova/quasar-design-system/css/layered'
// or a variant: '@osmova/quasar-design-system/css/layered/variants/zen'
```

Pick one path: don't mix the layered and unlayered bundles, and don't put unlayered Quasar CSS next to the layered
bundle (a layer can't beat unlayered rules). Important declarations reverse layer order, which is why they live in
the earliest `ods-important` layer.

## Switching variants at runtime

A variant stylesheet **replaces** `./css`; loading both applies the default rules twice. To offer several variants,
either load everything as SCSS source:

```ts
import '@osmova/quasar-design-system/css/all'
```

or keep exactly one variant stylesheet loaded and swap it before calling `setVariant` (Vite `?url` imports shown). Do
not import `./css` in this case. Load the stylesheet of the variant the runtime restored, then swap it on each change:

```ts
import defaultUrl from '@osmova/quasar-design-system/css?url'
import winUrl from '@osmova/quasar-design-system/css/variants/win?url'
import zenUrl from '@osmova/quasar-design-system/css/variants/zen?url'

const urls = { default: defaultUrl, win: winUrl, zen: zenUrl }
type Variant = keyof typeof urls

const designSystem = configureDesignSystem(app, { variant: 'default', persist: true })

async function loadVariantCss(name: Variant) {
  const previous = document.getElementById('ods-css')
  const next = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: urls[name] })
  const loaded = new Promise((resolve, reject) => { next.onload = resolve; next.onerror = reject })
  if (previous) previous.after(next)
  else document.head.append(next)
  await loaded
  previous?.remove()
  next.id = 'ods-css'
}

// One switch at a time, so quick changes never leave two stylesheets loaded.
let pending: Promise<void> = Promise.resolve()
function switchVariant(name: Variant) {
  const change = pending.then(async () => {
    await loadVariantCss(name)
    designSystem.setVariant(name)
  })
  pending = change.catch(() => {})
  return change
}

async function start() {
  // A saved choice can differ from the `variant` option.
  const saved = designSystem.variant.value
  await switchVariant(saved in urls ? saved as Variant : 'default')
  app.mount('#app')
}

start()
```

The stylesheet must come after Quasar's CSS. In development the runtime warns once if the active variant's stylesheet
is missing, including on this first load, just before the stylesheet arrives.

Old variant names still work and map to the current ones: `fluent`, `air`, `studio` → `win`; `feather` → `ink`;
`mobile` → `one`; `terminal` → `term`.

## The theme controller

`configureDesignSystem()` returns the controller, and `useDesignSystem()` gives it to components. It has the same `scheme`
and `set(patch)` as the core controller:

```ts
const theme = configureDesignSystem(app, { mode: 'system', variant: 'zen' })

theme.scheme.value // 'light' | 'dark'
theme.set({ variant: 'shadcn', shadcnBaseColor: 'zinc', mode: 'dark' })
```

`resolvedMode` is an alias of `scheme`; `setMode`, `setVariant` and the other setters are shorthands for `set()`.

| Option | Effect |
| --- | --- |
| `storageKey` | Key the choice is saved under, `ods.theme` by default. Every ODS app on the same origin shares the default; to keep one separate, also set `storageFallbacks: false`. |
| `storageFallbacks` | `false` reads `storageKey` only. By default the older `osmova.ds.theme` and 0.x keys are read when there is no newer choice. |
| `allowedVariants` | Variants the app accepts. A stored variant outside the list falls back to `variant`; `set()` ignores one. |
| `darkClass` | Class toggled on `<html>` while dark, for libraries that expect one (often `dark`). Needs the body target. |

### With Tailwind or UnoCSS

With the default body target, the controller also writes `data-ods-variant`, `data-ods-scheme`, the palette attributes and an inline
`color-scheme` on `<html>`. The Tailwind and UnoCSS adapters of `@osmova/design-system` read those, so `dark:` and `ods-zen:` utilities follow
the controller with nothing else to set up. `destroy()` puts back what the page had before.

The daisyUI, shadcn/ui and Nuxt UI bridges are not supported next to this package yet: they read the design tokens on `<html>`, while the
Quasar stylesheets set each variant's tokens on `<body>`, so their colours can come from another variant or scheme.

A custom `target` never touches `<html>`; the target itself gets `data-ods-scheme`.

Use one controller per target, and call `destroy()` before you create another. With two on `<body>`, a switch can leave `<html>` and
`<body>` in different themes. In development the runtime warns about it.

`data-ods-mode` and `data-ods-resolved` on the body are deprecated. Use `data-ods-scheme` instead of `data-ods-resolved`,
and `theme.mode` instead of `data-ods-mode`.

### Before the first paint

`themeBootstrap()` from `@osmova/design-system` can run in the `<head>` next to this package, with the same options. It sets the
`<html>` attributes and `color-scheme` before the first paint, so an empty page is already dark, and the controller takes over
from it.

It does not set the Quasar classes, and that is not supported: `ods-ui`, `ods-variant-*` and `ods-theme-*` belong on `<body>`, which
does not exist yet when a head script runs, and Quasar adds its own `body--dark` class only when it starts. A
server-rendered page therefore shows its content in the default look until the app starts.

## Buttons, badges and chips

| Component | No `color` | With `color` | Opt-in |
| --- | --- | --- | --- |
| `QBtn` | neutral | solid role fill | `.ods-tonal` soft wash |
| `QBadge` | neutral tint | solid role fill | `.ods-tonal` soft wash |
| `QChip` | neutral tint | soft role tint | `.ods-solid` solid fill |

Buttons follow a 24/32/40px scale (`size="sm"`, default, `size="lg"`); `dense` uses 24px.

## Fields

An `outlined` field carries its label across the top border; every other style, and all fields in `win`, `shadcn` and
`ink`, have it above the control. So does an `outlined` field on a role-coloured surface (`bg-primary`) or with a role
`bg-color`, where one text colour cannot be read on both sides of the edge. Change it per field, or for every field below an element (a form, a page, `<body>`):

| Position | On a field | On an ancestor |
| --- | --- | --- |
| Above the control | `ods-field--label-top` | `ods-fields--label-top` |
| Across the top border | `ods-field--label-border` | `ods-fields--label-border` |
| Inside, above the value | `ods-field--label-inside` | `ods-fields--label-inside` |
| Beside the control on wide screens | `ods-field--start` | `ods-form--label-start` sets the column |

Labels across the border or inside are animated: they rest in the middle of an empty field and move to their position on
focus or when there is a value. A field with a `placeholder` or `stack-label` keeps its label in position. Labels above
the control do not move.

| Motion | On a field | On an ancestor |
| --- | --- | --- |
| Always in position | `ods-field--label-static` | `ods-fields--label-static` |
| Rest in the field, then move | `ods-field--label-animated` | `ods-fields--label-animated` |

A class on the field wins over one on an ancestor. Do not nest two `ods-fields--label-*` positions. Reduced motion
removes the transition. The older `ods-field--float` and `ods-field--stacked-animated` still work and match
`label-border` and `label-inside` (in `win` they keep their 48px control).

A label across the border hides it with the field's own fill. If you colour an `outlined` field with anything but a role
colour, set `--ods-field-bg` to the same colour on that field (`glass` does not use it).

In a `ods-field-group`, a joined button takes the height of the control. Leave `hint`, `counter` and error messages off
the fields of a group, or show them below it.

## Fonts

Fonts are optional; without them you get a system stack. `fonts/default.css` loads the faces of the `default` variant:
Inter Light for text and Instrument Sans (as `Osmova Sans`) for titles. Other variants have their own file, such as
`fonts/zen.css` and `fonts/ink.css`. `win` uses Inter if you load it, and can use these instead:

```ts
import '@osmova/quasar-design-system/fonts/open-sans.css'
import '@osmova/quasar-design-system/fonts/selawik.css'
```

To use Selawik for display text, set the token after the package CSS:

```css
:root { --ods-font-family-display: 'Selawik', var(--ods-font-family); }
```

## Materials

In `win`, menus, popups and notifications use an acrylic material, dialogs a thicker one and tooltips a thin one.
The page sits on a Mica backdrop. Cards stay solid; add `ods-material` (or `ods-material--thin` /
`ods-material--thick`) to opt an element in.

Materials become solid without `backdrop-filter` support, with reduced transparency, and in forced-colours mode.
`ink` is always solid, `term` keeps acrylic on menus only, and `one` keeps it on menus, tooltips and popups.

## Variant options

**shadcn** needs Quasar 2.35 or newer and has five palettes: Neutral (default), Gray, Zinc, Stone and Slate.

```ts
const theme = configureDesignSystem(app, { variant: 'shadcn', shadcnBaseColor: 'zinc' })
theme.setShadcnBaseColor('stone')
```

`SHADCN_BASE_COLORS` lists the palettes for a picker. Unlike `win`, a plain filled shadcn button is a primary action.

**ink** has three ink colours: `charcoal` (default), `black` and `navy`.

```ts
const theme = configureDesignSystem(app, { variant: 'ink', inkColor: 'navy' })
theme.setInkColor('black')
```

Ink shows media in greyscale. Add `ods-media-color`, `ods-media-color-hover` or `ods-media-color-reveal` to keep
colour. `text-h1` and `text-h2` are set in a signature script; other handwriting is opt-in with `.ods-hand`. Load the
faces with `fonts/ink.css`.

Ink draws its lines, check marks and tab underlines with `data:` images. Under a Content-Security-Policy, allow them with
`img-src data:`; without it those marks disappear and only the labels remain.

A hand-drawn icon set is optional. Map it to ink and the other variants keep their own icons:

```ts
import { configureDesignSystem, odsIconSet, odsInkIconSet } from '@osmova/quasar-design-system'

configureDesignSystem(app, { variant: 'ink', iconSet: odsIconSet, iconSets: { ink: odsInkIconSet } })
```

**zen** has an opt-in `.ods-reading` class that removes decorative depth and motion. It reads in Albert Sans when
`fonts/zen.css` is loaded. A lighter icon set is optional; map it to zen and the other variants keep their own icons:

```ts
import { configureDesignSystem, odsIconSet, odsZenIconSet } from '@osmova/quasar-design-system'

configureDesignSystem(app, { variant: 'zen', iconSet: odsIconSet, iconSets: { zen: odsZenIconSet } })
```

**glass** keeps toolbars inside content plain; add `ods-glass-bar` to a `QToolbar` to float it.

## Without the runtime

You can apply a variant with classes alone:

```html
<body class="ods-ui ods-variant-shadcn ods-theme-light" data-ods-shadcn-base-color="neutral">
```

Use `ods-theme-dark` for dark mode. Without the runtime, nothing syncs Quasar's dark mode, follows the system
preference, or saves the user's choice; that's up to your app.

## Scope and limitations

- Keep the default **body** target so Quasar's dialogs, menus and notifications are styled too. A custom `target`
  only styles its own descendants.
- Put the variant, palette and mode on the **same element**.
- Separate, non-overlapping themed roots work. A themed root **nested inside** another one is not supported; use
  separate render roots or an iframe instead.
- To rebrand, override `--ods-color-*` on the body or the variant class, not only on `:root`.
- The runtime works without a DOM for SSR; it applies system preference and saved choices once on the client.

## QWindow

For layered setups use `css/extensions/qwindow/layered`, and import QWindow's own CSS into `layer(quasar)`.

QWindow 3.0.0's own minimize action throws an error, so `OdsWindow` hides it and treats `minimized` as state your
app controls (for example from a taskbar store).

## What isn't styled

Behaviour-only parts of Quasar have nothing to style and keep Quasar's defaults: `QNoSSR`, `QResponsive`, `QSpace`,
observers, non-visual plugins (Cookies, Meta, storage…) and directives. Material ripple is turned off.

A few gesture- and scroll-driven states are checked by hand rather than in the visual tests: `QPopupEdit`,
`QPageScroller`, `QSlideItem`, `QPullToRefresh` and `QInfiniteScroll` loading.

## shadcn reference

The shadcn values come from MIT-licensed
[shadcn-vue](https://github.com/unovue/shadcn-vue/tree/b251d9fd92aa496495e127137a7734704fb34a29) (New York v4).
A few text and focus colours were adjusted to meet contrast. The full notice is in
[`src/tokens/SHADCN-NOTICE.md`](../src/tokens/SHADCN-NOTICE.md).
