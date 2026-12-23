ODS Storybook
=============

The component catalog. Development only, not shipped with
`@osmova/quasar-design-system`.

One tree, built for UI/UX design review (see `Guides/Design review` in the catalog).

**Rule: demos stay single-source in the gallery** (`apps/gallery/src/sections`, `apps/gallery/src/conformance`);
stories render them with `section()`. **`Playground` and `States` stories render bare Quasar components with args**
(`stories/component.ts`, `componentStories()`), never copies of gallery markup.

- `Introduction`, then `Guides`: Getting started, Theming, Accessibility and Design review.
- `Foundations` — colour roles, spacing and radius, elevation and surfaces, motion (read from `ODS_TOKENS`), plus typography, icons, fonts, the variant overview and the gallery token reference.
- `Components/<Family>/<Component>` — one entry per skinned Quasar component, in the families Actions, Forms, Data display, Navigation, Overlays, Feedback, Media and layout, and Plugins (Notify, Dialog, BottomSheet, Loading, LoadingBar). `Feedback/Spinners` renders the whole spinner family.
  - `Docs`: the autodocs page, with a one-line description and the Quasar API link (`tags: ['autodocs']`, `parameters: docs(summary, quasarPath)`).
  - `Playground`: the component with Controls for its main visual props.
  - `States`: a static matrix (prop variants, disabled, dense, error, a programmatic focus cell, a local-dark cell). Hover and pressed states need the pointer.
  - `Components/<Family>/Overview`: the gallery section that demos the family (Overlays composes its four overlays in the story). `Components/Overview` is the core components section.
- `Patterns` — apps, forms, scenes, QWindow and Compare.
- `Conformance` — native anatomy and local light/dark schemes, plus the four shared-catalog proof cases driven by `catalog/control.json`.

Adding a Quasar component: create `stories/Components/<Family>/<Name>.stories.ts` with `componentStories()`, autodocs and
`docs()`, list it in `tests/coverage.spec.ts`, then run `pnpm catalog:generate`. The story is what marks the component
covered in `packages/quasar/catalog/native-inventory.json` (`pnpm catalog:check:complete`).

The toolbar shows each variant by its label (Osmova first). The Accessibility panel (`@storybook/addon-a11y`) runs axe
on the current canvas. The manager is branded "Osmova Design System".

The toolbar switches variant, mode, shadcn palette and ink colour through the
package runtime (`configureDesignSystem`, `persist: false`). Quasar uses the
Phosphor `odsIconSet`.

- Dev server: `pnpm catalog:storybook` (port 6006).
- Static build: `pnpm catalog:storybook:build` → `storybook-static`.
- Typecheck: `pnpm catalog:storybook:typecheck`.
- Browser checks: `pnpm catalog:browser:test` after a static build. It serves
  `storybook-static` on 127.0.0.1:6197, runs the proof cases and the
  coverage test (`tests/coverage.spec.ts`), and loads every story in each variant, light and dark, with no console or network errors.
  Install Chromium once with `pnpm -C apps/storybook exec playwright install chromium`.

Both dev and build scripts rebuild the root package first.
