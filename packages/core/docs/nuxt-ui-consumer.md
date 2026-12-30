# Nuxt UI consumer contract

How a Nuxt 4 + Nuxt UI 4 app uses `@osmova/design-system` today: install from npm or a packed tarball, one variant
(`zen` in the examples), light and dark, static generation (`nuxt generate`) or SSR.

Every step below is what [`apps/consumer-nuxt-zen`](../../../apps/consumer-nuxt-zen) does, file for file. That fixture
installs only the packed core tarball next to the pinned Nuxt stack, runs `nuxt generate`, serves the static output and
runs [`tests/zen.spec.ts`](../../../apps/consumer-nuxt-zen/tests/zen.spec.ts). SSR, the client-only route, the strict CSP
path and variant switching are covered by [`apps/sandbox-nuxt`](../../../apps/sandbox-nuxt) instead; each section says
which fixture covers it.

```bash
node apps/consumer-nuxt-zen/scripts/run-packed.mjs     # this contract, zen x light/dark, nuxt generate
node apps/consumer-nuxt-zen/scripts/run-packed.mjs --controls   # plus the negative controls (section 8)
pnpm sandbox-nuxt:test                                 # SSR, 8 variants, CSP, hydration under <Suspense>
```

Tested with: `nuxt` 4.7.1, `@nuxt/ui` 4.13.2, `tailwindcss` 4.3.5, `vue` 3.5.47, `@fontsource-variable/albert-sans` 5.3.1,
Node 24, pnpm 10.28.1, Chromium (Playwright 1.61.0).

## 1. Install

The package is on npm, as a prerelease under the `alpha` tag:

```bash
pnpm add @osmova/design-system@alpha
pnpm add @fontsource-variable/albert-sans    # the zen font files, see section 4
```

If pnpm answers `ERR_PNPM_NO_MATCHING_VERSION` just after a release, the app probably sets `minimumReleaseAge`: wait it
out, or list `@osmova/design-system` under `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.

To test an unpublished commit, build the tarball from a checkout of this repository (`prepack` runs the build):

```bash
pnpm install
pnpm -C packages/core pack --pack-destination ../../.artifacts
# -> .artifacts/osmova-design-system-1.0.0-alpha.3.tgz
```

In the app, keep the file in the repository and add it by path (the fixture installs it from the same
`vendor/` path):

```bash
mkdir -p vendor && cp <path>/osmova-design-system-1.0.0-alpha.3.tgz vendor/
pnpm add ./vendor/osmova-design-system-1.0.0-alpha.3.tgz
# package.json: "@osmova/design-system": "file:vendor/osmova-design-system-1.0.0-alpha.3.tgz"
```

Only pnpm is tested; the `file:` specifier is standard, but npm, yarn and bun were not run.

The package has no dependencies. Its peers are all optional: `vue` (for `/vue`), `tailwindcss` (for `./tailwind`), and
`daisyui` and `@unocss/preset-wind4` (both unused here); a Nuxt UI app has the first two already. `@nuxt/ui` is not a peer: nothing in the package imports Nuxt UI.

**Updating the tarball.** Every build between two releases carries the same version. If you overwrite the file under the
same name, `pnpm install --frozen-lockfile` answers "Already up to date" and keeps the old content in `node_modules`;
a plain `pnpm install` reads the new file and rewrites the lockfile integrity. Prefer a new file name per build (for
example with the commit: `osmova-design-system-1.0.0-alpha.3-<sha>.tgz`) and `pnpm add` it again, so the change shows
in `package.json` and the lockfile.

## 2. The four files

### `app/ods.config.ts`: one options object

The head bootstrap and the Vue plugin must get the same options, so that the plugin adopts what the bootstrap
painted. Keep them in one module:

```ts
import type { DesignOptions } from '@osmova/design-system'

export const ODS_OPTIONS: DesignOptions = {
  variant: 'zen', darkClass: 'dark', storageKey: 'my-app.theme',
  allowedVariants: ['zen'],
  storageFallbacks: false,
}
```

- `variant: 'zen'` is the default when no choice is stored. A stored choice wins, within `allowedVariants`.
- `darkClass: 'dark'`: Nuxt UI's `dark:` utilities read the `.dark` class on `<html>`; the runtime toggles it.
- `mode` defaults to `'system'` (follows `prefers-color-scheme` until the user picks light or dark).
- `storageKey`: the only key the runtime writes. Without it, the app writes `ods.theme`, which every ODS app on the same
  origin shares.
- `allowedVariants`: the variants the app accepts (at most 64 are read). A stored variant outside the list resolves to
  `variant` (or to the first entry if `variant` is not listed), and the rest of the stored record (`mode`…) still
  applies. `set()` with a variant outside the list keeps the current variant and applies the rest of the patch.
- `storageFallbacks: false`: read `storageKey` only, never the fallback keys below. It isolates the app only together
  with a custom `storageKey`: without one, the app's own key is `ods.theme`, the shared key itself, so the app still
  reads other apps' records there and overwrites them on `set()`. The controller warns about that in development.

**Stored choices from other ODS apps.** By default the bootstrap and the runtime read `storageKey` first, then the
fallback keys `ods.theme`, `osmova.ds.theme` and `bastvi.quasar-design-system.theme` (`STORAGE_KEYS`), take the first
valid record, and accept any stored variant. On a shared origin (`localhost:3000` during development, or a domain
hosting another ODS app), a record left by another app, for example `ods.theme = {"variant":"shadcn","mode":"dark"}`,
would make a zen-only app paint `data-ods-variant="shadcn"`, which with only the zen CSS loaded is the `:root` fallback
tokens, not zen. A custom `storageKey` alone does not prevent it while the app's own key is empty.

The options above close it, and they apply in the inline bootstrap, so the first frame is already right: with its
own `storageKey`, `storageFallbacks: false` never reads the other app's record (it stays untouched, and nothing is written until the user
changes something), and `allowedVariants: ['zen']` rejects any other variant that reaches the app's own key. The fixture
asserts both on the first frame, and its negative controls fail when either option is removed. An app that used to
write `ods.theme` itself loses that saved choice once when it moves to its own key with `storageFallbacks: false`.

Both options need inline options: the options-free `@osmova/design-system/bootstrap.js` (options as `data-ods-*`
attributes on `<html>`) does not read them. Left unset, they add nothing to the bootstrap (about 7.2 kB, 2.4 kB gzipped).
Set, they add the policy function (about 1.1 kB, 0.4 kB gzipped).

### `nuxt.config.ts`

```ts
import { themeBootstrapSource } from '@osmova/design-system'
import { ODS_OPTIONS } from './app/ods.config'

export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/main.css'],
  // ODS owns colour mode (no @nuxtjs/color-mode); the app ships its own font files.
  ui: { colorMode: false, fonts: false },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      script: [{ key: 'ods-bootstrap', innerHTML: themeBootstrapSource(ODS_OPTIONS), tagPriority: 'critical' }],
    },
  },
})
```

The fixture's `nuxt.config.ts` adds only test switches to this (hydration mismatch details in production,
`telemetry`, `devtools`, `compatibilityDate`).

The bootstrap is an inline head script. In the generated HTML it comes before the stylesheet `<link>` (asserted by the
fixture), so the first frame already has the stored or system scheme.

### `app/plugins/ods.ts`

```ts
import { createDesignSystem } from '@osmova/design-system/vue'
import { ODS_OPTIONS } from '../ods.config'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createDesignSystem(ODS_OPTIONS))
})
```

A universal plugin (no `.client` suffix): the server, or `nuxt generate`, renders the option defaults, and the client
renders that same state until hydration ends, then the live one. That is why there is no hydration mismatch when the
stored scheme differs from the prerendered one.

### `app/assets/main.css`

```css
@import "tailwindcss";
@import "@nuxt/ui";
@import "@osmova/design-system/css/variants/zen";
@import "@osmova/design-system/tailwind";
@import "@osmova/design-system/nuxt-ui/theme.css";
@import "@fontsource-variable/albert-sans";
```

- Order: Tailwind, then Nuxt UI, then the ODS files. The bridge (`nuxt-ui/theme.css`) must come after `@nuxt/ui`.
- `css/variants/zen` holds the `:root` fallbacks plus the zen tokens, scoped to `[data-ods-variant=zen]` (about 87 KB).
  To let users switch to other variants, import `@osmova/design-system/css` (all eight, 300 KB) instead.
  With only the zen file, any other variant renders with the `:root` fallbacks.
- `./tailwind` adds the `ods`-namespaced utilities and sets Tailwind's default font family to `var(--ods-font-family)`.
  Without it the page keeps Nuxt UI's default sans-serif stack (checked by a negative control).
- The font import is the app's own choice; see section 4.

### Optional: `app/app.config.ts`

Only if you use `ods` utilities (`text-ods-caption`, `rounded-ods-field`...) in Nuxt UI `ui` props or `app.config.ts`,
register them with Nuxt UI's class merge so they are not taken for colours:

```ts
import { mergeSkins } from '@osmova/design-system/nuxt-ui'

export default defineAppConfig({ ui: mergeSkins([], { /* your own ui config */ }) })
```

The fixture does not need it and does not have it; `apps/sandbox-nuxt` tests it.

## 3. What the runtime writes on `<html>`

Nothing is set by hand and nothing is in the generated HTML: the `<html>` tag of the `nuxt generate` output carries
only the app's `lang="en"` (asserted). Before first paint the bootstrap adds, for zen dark (observed in the fixture):

```html
<html lang="en" data-ods-variant="zen" data-ods-scheme="dark" class="dark" style="color-scheme: dark;" data-ods-boot="…">
```

| Marker | Meaning |
| --- | --- |
| `data-ods-variant` | active variant; the token CSS and the `--ui-*` bridge (`html[data-ods-variant]`) apply only with it |
| `data-ods-scheme` | `light` or `dark`, the resolved scheme. This is the scheme attribute ODS reads; there is no Nuxt colour-mode `dataValue` |
| `class="dark"` | from `darkClass`, for Nuxt UI's `dark:` variant; removed in light |
| `style="color-scheme: …"` | native form controls and scrollbars follow the scheme |
| `data-ods-boot` | the bootstrap's record of what it wrote, read by the runtime when it takes over |

`data-ods-shadcn-base-color`, `data-ods-shadcn-accent`, `data-ods-ink` and `data-ods-zen-palette` appear only on those variants.

## 4. Fonts

The package declares the font stack and ships no font files: zen sets `--ods-font-family` to
`"Albert Sans Variable", "Albert Sans", "Inter Variable", Inter, "Segoe UI", system-ui, sans-serif`, and the package contains no
`@font-face`. Provide Albert Sans yourself. The fixture imports `@fontsource-variable/albert-sans` (OFL-1.1, family
`Albert Sans Variable`, weights 100 to 900) in `main.css`; the spec checks that the computed `font-family` of a Nuxt UI
button is that stack and that `Albert Sans Variable` is loaded (it fails without the import).

`ui.fonts: false` keeps Nuxt UI from installing `@nuxt/fonts` (Nuxt UI 4.13.2 `module.mjs` adds it unless `fonts` is
`false`). Using `@nuxt/fonts` to resolve Albert Sans instead is not tested.

## 5. Do not

- **Do not use Nuxt's colour mode.** Keep `ui.colorMode: false` and do not install `@nuxtjs/color-mode`. With it off,
  Nuxt UI registers no `UColorMode*` component and its `useColorMode()` returns `{ forced: true }` (no `value`, no
  `preference`). Read and change the scheme with `useDesignSystem()` (section 7).
- **Do not set `data-ods-*`, `.dark` or `color-scheme` on `<html>` yourself** (not through `app.head.htmlAttrs` or
  `useHead({ htmlAttrs })` either): the runtime owns them. Other attributes are fine: the fixture sets `lang` through
  `app.head.htmlAttrs`, and the markers and `.dark` stay intact through hydration. The runtime writes only the
  attributes of section 3, so `lang` and `dir` from `@nuxtjs/i18n`'s `useLocaleHead()` do not collide with it (that
  module itself is not in the fixture).
- **Do not inject the bootstrap from a plugin** (`useHead` in a plugin): it belongs in `nuxt.config.ts` `app.head`,
  first in `<head>`, so it runs before the stylesheet and its string, hence its CSP hash, is known at build time.
- **Do not pass different options** to `themeBootstrapSource()` and `createDesignSystem()`.
- **Do not import Nuxt UI from the package or expect it to**: no ODS entry imports `@nuxt/ui`; it only provides CSS
  and plain config objects.
- **Do not nest `.dark` / `.light` regions**: the bridge applies on `<html>` only.
- **Do not keep a hand-written `--ui-*` mapping** next to the bridge (see section 9).

## 6. Strict CSP

The bootstrap string depends only on the options and the package version, so its hash can be computed in
`nuxt.config.ts`. Do not hard-code it: it can change with any release. It changed for every app in `1.0.0-alpha.2`
when the script became minified, and again in `1.0.0-alpha.4` with `zenPalette`. The core tests pin it so changes are caught.

```ts
import { createHash } from 'node:crypto'

const ODS_BOOTSTRAP = themeBootstrapSource(ODS_OPTIONS)
const ODS_BOOTSTRAP_HASH = `'sha256-${createHash('sha256').update(ODS_BOOTSTRAP).digest('base64')}'`
// script-src: a nonce or hashes for Nuxt's own scripts, ODS_BOOTSTRAP_HASH, then 'strict-dynamic'
```

Tested on SSR in `apps/sandbox-nuxt` (`tests/csp.spec.ts`): `script-src 'nonce-…' 'sha256-…' 'strict-dynamic'`, the
app hydrates with no violation, and a wrong hash blocks the bootstrap (the first frame then has no ODS markers;
the plugin applies the stored choice when it mounts). Not tested on a static host: `nuxt generate` output also has an inline import map and an
inline Nuxt config script, which a hash-only policy would have to allow too. That part is Nuxt's, not ODS's.

## 7. Switching mode and variant at runtime

```vue
<script setup lang="ts">
import { useDesignSystem } from '@osmova/design-system/vue'

const ds = useDesignSystem()
// ds.mode / ds.scheme / ds.isDark / ds.variant are computed refs; ds.set() changes and persists.
</script>

<template>
  <UButton @click="ds.set({ mode: ds.isDark.value ? 'light' : 'dark' })">{{ ds.scheme.value }}</UButton>
  <UButton @click="ds.set({ mode: 'system' })">System</UButton>
</template>
```

- `set({ mode })` accepts `light`, `dark` or `system`; `set({ variant })` any variant whose CSS is loaded.
- The change applies at once, without a reload, and is saved to `localStorage[storageKey]` (`{ mode, variant, … }`).
- **SSG (`nuxt generate`)**: the pages are prerendered with the option defaults (zen, light). On load the bootstrap
  paints the stored or system choice; components using `useDesignSystem()` render the prerendered state until
  hydration ends, then the live one. The fixture checks this for zen × light/dark, from the system preference and from
  a stored choice that contradicts the OS, with zero console warnings or errors (hydration mismatch details are
  enabled in its production build), and switches light → dark → light without a reload.
- **SSR**: same mechanism, request-time instead of build-time. `apps/sandbox-nuxt` checks five stored/system cases
  on three routes (one with nested async `<Suspense>`) and a client-only route (`ssr: false`), with zero hydration
  warnings, and switches all eight variants × light/dark without a reload.

## 8. What the spec asserts (zen × light/dark)

For each scheme, Nuxt UI parts are compared to the ODS token each `--ui-*` maps to, resolved on a probe in the same
document; the tokens are anchored to the literal zen values in the tarball's `tokens/variants/zen.tokens.json`
(`surface-0`, `text-strong`, `border`, `radius-control`).

| Part | Property | Expected |
| --- | --- | --- |
| `<body>` | background, colour | `--ods-surface-0`, `--ods-text` |
| `UButton` (solid primary) | background, colour, radius | `--ods-fg-primary`, `--ods-surface-0`, `--ods-radius-control` |
| `UInput` (outline) | background, colour, ring, placeholder, radius | `--ods-surface-0`, `--ods-text-strong`, `--ods-stroke-strong`, `--ods-field-placeholder`, `--ods-radius-control` |
| `UCard` (outline) | background, ring, divider | `--ods-surface-0`, `--ods-border`, `--ods-border` |

The spec also asserts: the prerendered HTML holds the light state (`zen/light`) and `lang="en"`; the first-frame
`--ods-surface-0` equals the zen literal; a record left by another ODS app under `ods.theme` and a stale variant under
the app key both paint zen on the first frame (section 2); the
token override order (section 12); and, on `--ods-surface-0` to `--ods-surface-3`, at least 3:1 for the edges of fields,
unchecked checkboxes and radios and for switch tracks, and 4.5:1 for `text-muted` and `text-dimmed`,
with a contrast of at least 1.25 between those two. Under forced colours the fields, checkboxes and radios draw an outline.

Negative controls (`run-packed.mjs --controls`) rebuild the app without one line at a time and require the spec to
fail on the matching assertion: without the bridge, `--ui-bg bridged on the first frame`; without the font import,
`Albert Sans Variable loaded`; without `./tailwind`, `font-family stack`; without `allowedVariants`, and separately without
`storageFallbacks: false`, `the first frame is zen`. The output of a run is in
[`apps/consumer-nuxt-zen/evidence/controls-run.txt`](../../../apps/consumer-nuxt-zen/evidence/controls-run.txt).

## 9. The `--ui-*` variables the bridge sets

`@osmova/design-system/nuxt-ui/theme.css`, in `@layer theme` on `html[data-ods-variant]` (weight 0,1,1, so it beats
Nuxt UI's injected `:root` / `.dark` colour rules wherever they load):

| Nuxt UI | ODS | | Nuxt UI | ODS |
| --- | --- | --- | --- | --- |
| `--ui-primary` | `--ods-fg-primary` | | `--ui-text-inverted` | `--ods-surface-0` |
| `--ui-secondary` | `--ods-fg-secondary` | | `--ui-bg` | `--ods-surface-0` |
| `--ui-success` | `--ods-fg-positive` | | `--ui-bg-muted` | `--ods-surface-1` |
| `--ui-info` | `--ods-fg-info` | | `--ui-bg-elevated` | `--ods-surface-2` |
| `--ui-warning` | `--ods-fg-warning` | | `--ui-bg-accented` | `--ods-surface-3` |
| `--ui-error` | `--ods-fg-negative` | | `--ui-bg-inverted` | `--ods-text-strong` |
| `--ui-text-dimmed` | `--ods-field-placeholder` | | `--ui-border` | `--ods-border` |
| `--ui-text-muted` | `--ods-text-muted` | | `--ui-border-muted` | `--ods-border-subtle` |
| `--ui-text-toned` | `--ods-text` | | `--ui-border-accented` | `--ods-field-border` |
| `--ui-text` | `--ods-text` | | `--ui-border-inverted` | `--ods-text-strong` |
| `--ui-text-highlighted` | `--ods-text-strong` | | `--ui-radius` | `calc(var(--ods-radius-control) / 1.5)` |

In zen, `--ui-text-muted` is halfway between `--ods-text` and `--ods-text-muted`, so muted and dimmed text can be told apart.
The root `--ui-border-accented` mixes `--ods-border` 40% towards `--ods-stroke-strong`, making it distinct from `--ui-border`.
Zen fields, checkboxes and radios read `--ui-border-accented`, and a switch that is off reads
`--ui-bg-accented`, as `--ods-stroke-strong`, set on those controls only, so that their edges reach 3:1; forced
colours, which drop that shadow, draw an outline instead. FileUpload, Listbox, ChatPrompt and radio or checkbox cards with a
hidden indicator read `--ui-border` and `--ui-border-accented` as `--ods-stroke-strong` too, in zen and in ink. The zen skin replaces
those edges at rest by a sunken surface, except on checkboxes, radios and switches; increased contrast draws them again.

Not bridged: the numbered palettes `--ui-color-<colour>-50` … `-950`. In zen dark, `--ui-color-primary-500` is still
Nuxt UI's green (observed), so utilities such as `text-primary-500` do not follow ODS. Use the role utilities
(`text-primary`, `bg-elevated`, `border-default`…).

## 10. Moving an app off a hand-copied theme

An app that copied the zen token CSS and mapped `--ui-*` by hand:

1. Add the package (section 1) and the four files (section 2), with an app-specific `storageKey`, and
   `allowedVariants` / `storageFallbacks: false` if the app offers only zen.
2. Delete the copied token CSS and the hand-written `--ui-*` mapping, and their imports.
3. Remove `@nuxtjs/color-mode` and any `useColorMode()`, `UColorModeButton` / `UColorModeSelect` use; replace them
   with `useDesignSystem()`.
4. Remove any `htmlAttrs` / class code that set the variant or `.dark` on `<html>`.
5. Remove the app's own `--ods-*` overrides unless they are intended; the package now owns those values.

## 11. Not possible yet

- **Zen geometry on every component.** Without a skin, zen is theme level on Nuxt UI: colours, surfaces, borders and the
  control radius follow ODS, while sizes, paddings and shapes stay Nuxt UI's. The optional zen skin (`nuxt-ui/skins/zen`
  and its `.css`, see the package README) restyles the 18 Tier 1 components; the others stay theme level. The fixture's
  `skinned/` files show the setup, and its last run checks it.
- **Numbered palette shades** (section 9) and **nested light/dark regions** (section 5).
- **Nuxt UI colour-mode components** (`UColorModeButton`…): not offered; ODS owns the mode.
- **Installing from npm in CI**: the fixture installs the packed tarball. The npm copy of `1.0.0-alpha.1` passed the same
  spec and negative controls once, by hand, on 2026-12-22.
- **`@osmova/design-system/bootstrap.js` as an external script** (for a `script-src 'self'` policy) works in the core
  tests but is not tested in a Nuxt app.
- On `ink`, every role but `error` shares one ink, so Nuxt UI colour props do not tell them apart.

## 12. Known limits for a statically generated app with a service worker and i18n

- **Service worker and cached HTML.** The bootstrap is inline in each HTML page. A service worker that serves cached
  HTML runs the bootstrap of the build that produced it, with the scripts and headers it serves next to it. After an
  update that changes the options or the package version, the cached page and the new build can disagree; if the CSP
  header carries the new bootstrap hash, the old inline bootstrap is blocked and the first frame has no ODS markers
  until the plugin mounts (section 6). Keep the HTML and its CSP from the same build (for example, network-first for
  navigations). Not tested; it follows from the inline bootstrap.
- **PWA `theme-color`.** The runtime writes only the `<html>` attributes of section 3. It does not touch
  `<meta name="theme-color">` or the web manifest, so the browser chrome does not follow a stored dark choice. Update
  the meta from the app (for example in a `watch` on `useDesignSystem().scheme`). Not tested.
- **Content driven by `ds.isDark` / `ds.scheme`.** Pages are prerendered in the option defaults (zen, light; the
  fixture asserts `zen/light` in the generated HTML), and components render that state until hydration ends. Text,
  icons or images chosen in script from `ds.isDark` therefore show the light version first and switch after
  hydration for a dark user. Styling through `dark:` utilities or `[data-ods-scheme=dark]` CSS is right from the first
  frame, because the bootstrap sets `.dark` and the markers before paint (asserted).
- **`ui.fonts: false` applies to every font.** It removes `@nuxt/fonts` altogether, not only for Albert Sans. Fonts the
  app took from `@nuxt/fonts` must then be provided another way (for example fontsource packages).
- **Token overrides must be unlayered or inline.** The zen file declares its tokens in `@layer ods.tokens`, imported
  after Tailwind's `theme, base, components, utilities` layers, so it outranks them all: an override of
  `--ods-surface-0` inside `@layer base` or `@layer utilities` loses. Put overrides in unlayered CSS or an inline
  `style`: unlayered rules beat every layer whatever their specificity. Scope them, for example
  `html[data-ods-variant=zen] { … }` and `html[data-ods-variant=zen][data-ods-scheme=dark] { … }` for dark values.
  The spec asserts both outcomes.
