# Syncing token changes from 0.12.x

The token values in `tokens/*.tokens.json` were extracted from the 0.12 Sass modules. The modules themselves now
live in `scss/tokens/`; each literal value in them reads its generated copy (`gen.$name`) from
`scss/tokens/generated/`, which `build:tokens` writes from the JSON. Everything that is not a literal value
(functions, maps built from other variables) stays in the Sass module.

Commands below run from `packages/core`.

## Merging a 0.12.x release

1. Merge the release. Changes to functions and derived maps in files Git follows by rename (the themes,
   `_shadows.scss`, `variants/_shadcn.scss`) land in `scss/themes/` and `scss/tokens/`; step 4 covers the other
   modules. Changes to literal values usually conflict (modify/delete), because the value now lives in JSON.
2. For each conflicting token module, take the full upstream file from the release (renamed with
   `scripts/rename-map.json`) and apply it as an overlay, with the release itself as the source tree:

   ```sh
   node scripts/extract-012.mjs --ref <release tag> --src src/tokens --rename --overlay variants/_one.scss=/path/to/_one.scss
   ```

   `--ref`, `--src` and `--rename` make every module the overlay depends on come from the release you are merging;
   without them they come from the original baseline, which fails as soon as an earlier release added something the
   module now reads. An overlay is the whole upstream module: it replaces that module's JSON group. Always use the file from the
   release you are merging, never an older copy, or earlier changes to the same module are lost. Pass several
   `--overlay` options in one run when the release touches several modules (for example a variant and
   `variants/_index.scss`). Overlay paths must be one of the extraction modules.
3. If the command says a core module reads a `gen.$name` that the JSON no longer defines, upstream turned that
   value into a derived one: copy its upstream declaration back into the Sass module.
4. Port Sass changes by hand where rename detection does not follow the file. Git sees every token module except
   `_shadows.scss` and `variants/_shadcn.scss` as a deletion plus an addition, so an upstream edit
   to their functions or derived maps (for example `_neutral-semantic()` in `_default.scss`) is not merged into
   `scss/tokens/`. `check:sync` against the release (below) reports each such module as
   `sass differs scss/tokens/<module>`. For each one, show the upstream change and apply it to the core module:

   ```sh
   git diff <previous release tag> <release tag> -- src/tokens/<module>
   ```

   Rerun `check:sync` (below) until no `sass differs` line remains. The comparison ignores a comment that
   sits where whitespace already is, but not one placed directly against code (for example right after
   `map.get(`): a release that only adds such a comment is still reported, and is ported the same way.
5. Run `pnpm build:tokens`, then resolve the conflicts by deleting the old paths under
   `packages/quasar/src/tokens/`.

## Checking the result

```sh
pnpm check:sync --ref <release tag> --src src/tokens --rename
pnpm check:quasar-parity --token-reference <release tag>
```

`check:sync` compares the JSON values, their map order and key spelling, and the Sass outside the JSON against
the release; it must report 0 differences. The parity check compares the built token CSS against a build of the
release; gate (i) must pass.

## Intentional value changes and the frozen references

`scripts/frozen-quasar-artifacts.json` pins the 20 published Quasar CSS files (`reference`, gate ii) and the
release the token layers must match (`tokenReference`, gate i). After a sync that changes values on purpose:

1. Run `pnpm check:quasar-parity`. Gate (ii) fails on exactly the files the change affects; check that list.
2. Commit the sync, then set `reference` to that commit and `tokenReference` to the release tag in a follow-up
   commit, and rerun the parity check until both gates pass.
