# Quasar Design System

A calm, modern look for Quasar 2 apps. It restyles Quasar's own components with design tokens, so you keep
writing plain Quasar markup. The default look is Osmova's own, and seven other variants offer different moods, from
Windows 11 to an e-ink notebook.

It is purely visual: no business logic, no extra components to learn.

[Live gallery](https://qds.osmova.com/) · [Component catalog](https://qds.osmova.com/storybook/) ·
[Guide](https://github.com/Osmova/quasar-design-system/blob/master/docs/guide.md)

## Install

```bash
pnpm add @osmova/quasar-design-system
```

Import Quasar's CSS first, then this package:

```ts
import 'quasar/src/css/index.sass'
import '@osmova/quasar-design-system/css'
```

Then set it up when your app starts:

```ts
import { configureDesignSystem } from '@osmova/quasar-design-system'

configureDesignSystem(app, { mode: 'system', variant: 'default', persist: true })
```

`./css` holds the `default` variant only. For another one, import its stylesheet instead: see [Variants](#variants).
A variant saved earlier in the browser wins over the `variant` option. If your app used another one before, load that one's
stylesheet too (see the [guide](https://github.com/Osmova/quasar-design-system/blob/master/docs/guide.md#switching-variants-at-runtime)), or set a new `storageKey` to start fresh.

This handles light, dark and system mode, keeps Quasar's dark mode in sync, and remembers the user's choice.

For deeper integration, use the Sass variables in your app's `quasar.variables.scss`:

```scss
@use '@osmova/quasar-design-system/quasar-variables' as *;
```

## Variants

| Variant | Feel |
| --- | --- |
| `default` | Osmova, the default: electric blue primary, green `secondary`, gold `accent`, flat cards, ink filter pills. Optional fonts in `fonts/default.css` (Instrument Sans display fallback, Inter Light body; licensed Basis Grotesque is first in the display stack but not bundled). |
| `win` | Windows 11: neutral greys, one blue for the main action, acrylic menus. |
| `glass` | Inspired by Apple: translucent bars and controls over opaque content, capsule buttons. |
| `one` | Inspired by Samsung One UI: rounded blocks, pill controls, true-black dark mode. |
| `zen` | Calm reading surface: warm ivory and charcoal, rare coral accents, generous radii, soft neutral depth. Optional font in `fonts/zen.css`, optional light icons in `icons/zen-icon-set`. |
| `ink` | A paper notebook on an e-reader: pen-drawn edges and patterns in one ink, no colour except red for errors. Optional fonts in `fonts/ink.css`, optional hand-drawn icons in `icons/ink-icon-set`. |
| `term` | Developer UI: amber on cream or near-black, monospace feel. |
| `shadcn` | shadcn/ui New York look, with five base palettes. Needs Quasar 2.35+. |

Each variant ships as its own stylesheet, so you only load the one you use. Import it **instead of** `./css`:

```ts
import '@osmova/quasar-design-system/css/variants/zen'
```

Switching variants at runtime is covered in the [guide](https://github.com/Osmova/quasar-design-system/blob/master/docs/guide.md#switching-variants-at-runtime).

## A few conventions

- **Buttons are neutral by default.** Add `color="primary"` for the main action. `.qds-tonal` gives a soft tinted
  button or badge, `.qds-solid` a solid chip.
- **Card and tab treatments.** `.qds-card--borderless` gives a content `QCard` a tinted surface without a border or
  shadow. `.qds-tabs--ink` gives `QTabs` a solid ink pill, `.qds-tabs--line` an underline without an active fill. They
  work across variants.
- **Field labels sit across the border of `outlined` fields and above the others.** In `win`, `shadcn` and `ink` they
  are above every field, and so are `outlined` ones on a role-coloured surface. `qds-field--label-top`, `--label-border`, `--label-inside` and `--label-static` change one field;
  `qds-fields--label-*` on a form or the body changes them all.
- **Accessibility is built in.** Visible focus, reduced motion and transparency, forced colours and increased
  contrast are all respected.

## Icons and fonts

Icons use [Phosphor](https://phosphoricons.com/) instead of Material Icons:

```ts
import { qdsIconSet } from '@osmova/quasar-design-system'

app.use(Quasar, { iconSet: qdsIconSet })
```

Fonts are optional, self-hosted, and need no CDN:

```ts
import '@osmova/quasar-design-system/fonts/inter.css'
```

Without them you get a clean system font stack.

## Optional: windows

`QdsWindow` styles [`@quasar/quasar-ui-qwindow`](https://github.com/quasarframework/quasar-ui-qwindow) to match.
Install that package, then:

```ts
import '@quasar/quasar-ui-qwindow/index.css'
import '@osmova/quasar-design-system/css/extensions/qwindow'
import { QdsWindow } from '@osmova/quasar-design-system/qwindow'
```

## Going further

The [guide](https://github.com/Osmova/quasar-design-system/blob/master/docs/guide.md) covers CSS layers,
runtime variant switching, theming scope, rebranding, the shadcn and ink options, and known limitations.

## Development

```bash
pnpm install
pnpm gallery:dev    # example gallery
pnpm gallery:test   # visual tests
```

## License

MIT. The shadcn variant adapts MIT-licensed work from shadcn-vue; see the [notice](src/tokens/SHADCN-NOTICE.md).
