QDS Storybook
=============

The component catalog. Development only, not shipped with
`@osmova/quasar-design-system`.

Stories render the gallery's own components (`examples/gallery/src/sections`,
`examples/gallery/src/conformance`), so every demo has one source:

- `Introduction` — the package README.
- `Foundations` — tokens, typography, icons, fonts, variants, scenes.
- `Components` — core components, form fields, app patterns, plugins, QWindow.
- `Catalog` — the remaining skinned Quasar families, every spinner, and table cell slots.
- `Native conformance` — native anatomy and local light/dark schemes.
- `QDS shared catalog proof` — four cases driven by `catalog/control.json` controls.

The toolbar switches variant, mode, shadcn palette and ink colour through the
package runtime (`configureDesignSystem`, `persist: false`). Quasar uses the
Phosphor `qdsIconSet`.

- Dev server: `pnpm catalog:storybook` (port 6006).
- Static build: `pnpm catalog:storybook:build` → `storybook-static`.
- Typecheck: `pnpm catalog:storybook:typecheck`.
- Browser checks: `pnpm catalog:browser:test` after a static build. It serves
  `storybook-static` on 127.0.0.1:6197, runs the proof cases, and loads every
  story in each variant, light and dark, with no console or network errors.
  Install Chromium once with `pnpm -C examples/storybook exec playwright install chromium`.

Both dev and build scripts rebuild the root package first.
