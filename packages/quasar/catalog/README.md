# ODS shared catalog — bounded proof (development only)

This directory is **development-only tooling** for the Storybook catalog proof.
It is **not part of the published package**: `package.json#files` and `#exports` deliberately do not
reference `catalog/`, and `npm pack` never ships it.

## Layout

- `manifest.json` — the four proof cases (`actions/button`, `forms/field`, `navigation/tabs`,
  `overlays/menu`), their demo files, native export mapping and host-ID map. Case list is separate
  from the native export inventory.
- `schema.json` — manifest schema reference; `validation.mjs` checks the bounded contract,
  compiler-derived bindings, adapter render structures and deterministic generated data.
- `control.json` — single source of control rows (key/kind/default/options/subelement). Storybook builds
  its controls from it; demos intentionally carry **no prop defaults**.
- `demos/` — shared Vue demo components (plain Quasar + `--ods-*` tokens; no Storybook APIs).
- `preview/` — shared preview helper: `useCatalogPreviewController()` reads the **injected**
  controller directly (module-global fallback is never used in the proof path), and
  `OdsPreviewScaffold.vue` renders the shell + lifecycle readout.
- `fixtures/` — generated fixture JSON (fresh state/fixtured defaults + assertion lists per case).
- `native-inventory.json` — machine-generated native Quasar inventory: every `node_modules/quasar/src/components.js`
  export with an explicit disjoint disposition (`mixin`, `helper`, `composite-child`, `spinner`, `core`),
  the five visual plugins and optional QWindow as separate rows, plus machine-verified reference counts.
- `proof-status.json` — generated case-coverage rollup shown by `catalog:check`.
- `parts-inventory.json` — part-level candidates (`catalog:parts`, drift-checked by `catalog:parts:check`): every
  `.q-*` class in Quasar's `dist/quasar.css` and every class named in its component render functions, with its BEM
  block, sources and owning components. All are `planned` on every variant until rendered evidence classifies them.

Coverage requires a named export rendered in an implemented demo or in a Storybook story
(`apps/storybook/stories`). The generator reads the stories' template strings, the `tag` factory option,
`$q.<plugin>` calls and the templates of directly imported SFCs:

- a core export counts when `Components/<Family>/<Name>` renders it;
- a composite child counts when its own story or its parent's story renders it (QItemLabel needs QList, not QItem);
- a spinner counts when its own story or `Components/Feedback/Spinners` renders it;
- a visual plugin counts when `Components/Plugins/<Name>` calls it; QWindow when `Patterns/Window` renders `OdsWindow`.

Rows record the rendering story titles in `stories` and the status `covered-story`. A parent's presence never
covers an unrendered child. QResponsive, QSpace, QIntersection and the other helpers stay `helper-no-op`.
Unknown native names (including new spinner names) fail classification explicitly.

## Commands

- `pnpm catalog:generate` — regenerate `native-inventory.json`, `fixtures/*.fixture.json` and `proof-status.json` (deterministic; no timestamps).
- `pnpm catalog:check` — proof-mode check (the four cases + every inventory entry explicit).
- `pnpm catalog:check:complete` — full-catalog gate: **fails** while any export, plugin or optional module is
  `planned` (no proof case and no rendering story), or on any unexplained export. Add a story; never relabel.
- `pnpm catalog:test` — dedicated `node --test` suite: generation determinism, live inventory parity,
  adapter parity, package boundary). Also `--complete`, negative controls, host-dep hygiene.
  Negative controls mutate cloned sources and real temporary fixtures and assert specific
  diagnostics; there is no checker test hook or forced-failure path.
- `pnpm catalog:storybook` / `pnpm catalog:storybook:build` rebuild the compiled runtime first.
- `pnpm catalog:storybook:typecheck` includes Storybook configs and its CSF adapter.
- `pnpm catalog:browser:test` exercises the built Storybook with a config-owned
  static server (6197); see `apps/storybook/README.md`. The proof includes actual controls/readout, portals, native icons,
  held tab arrows, 393px document geometry and isolated Docs/source checks.

## Boundaries (must hold)

- The preview controller uses the **compiled package entrypoint** (`dist`), one explicit
  controller per preview document/app, `persist: false`, `app.onUnmount`-driven dispose; `catalog/preview`
  rejects the `fallbackController` module-global shortcut.
- Storybook deps live only in the private `apps/storybook` workspace (`storybook`,
  `@storybook/vue3-vite`, `@storybook/addon-docs` pinned exactly at 10.6.1).
- Storybook owns theme changes through toolbar globals only; the scaffold shows live body state.
