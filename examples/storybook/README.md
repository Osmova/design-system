QDS Storybook
=============

The component catalog. Development only, not shipped with
`@osmova/quasar-design-system`.

One tree, built for UI/UX design review (see `Guides/Design review` in the catalog).

**Rule: demos stay single-source in the gallery** (`examples/gallery/src/sections`, `examples/gallery/src/conformance`);
stories render them with `section()`. **`Playground` and `States` stories render bare Quasar components with args**
(`stories/component.ts`, `componentStories()`), never copies of gallery markup.

- `Introduction` and `Guides/Design review`.
- `Foundations` — colour roles, spacing and radius, elevation and surfaces, motion (read from `QDS_TOKENS`), plus typography, icons, fonts, the variant overview and the gallery token reference.
- `Components/<Family>/<Component>` — one entry per skinned Quasar component, in the families Actions, Forms, Data display, Navigation, Overlays, Feedback, Media and layout, and Plugins (Notify, Dialog, BottomSheet, Loading, LoadingBar).
  - `Playground`: the component with Controls for its main visual props.
  - `States`: a static matrix (prop variants, disabled, dense, error, a programmatic focus cell, a local-dark cell). Hover and pressed states need the pointer.
  - `Components/<Family>/Overview`: the gallery section that demos the family. `Components/Overview` is the core components section.
- `Patterns` — apps, forms, scenes, QWindow and Compare.
- `Conformance` — native anatomy and local light/dark schemes, plus the four shared-catalog proof cases driven by `catalog/control.json`.

Adding a Quasar component: create `stories/Components/<Family>/<Name>.stories.ts` with `componentStories()` and list it in
`tests/coverage.spec.ts`; that test fails when a component the gallery renders or the authoritative list names has no entry.

The toolbar switches variant, mode, shadcn palette and ink colour through the
package runtime (`configureDesignSystem`, `persist: false`). Quasar uses the
Phosphor `qdsIconSet`.

- Dev server: `pnpm catalog:storybook` (port 6006).
- Static build: `pnpm catalog:storybook:build` → `storybook-static`.
- Typecheck: `pnpm catalog:storybook:typecheck`.
- Browser checks: `pnpm catalog:browser:test` after a static build. It serves
  `storybook-static` on 127.0.0.1:6197, runs the proof cases and the
  coverage test (`tests/coverage.spec.ts`), and loads every story in each variant, light and dark, with no console or network errors.
  Install Chromium once with `pnpm -C examples/storybook exec playwright install chromium`.

Both dev and build scripts rebuild the root package first.
