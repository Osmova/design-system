# Releasing

The two packages share one version, `1.0.0-alpha.N` until 1.0.0.

## Before

1. Tell known consumers first, with the breaking changes and the version to pin.
2. Set the same version in `packages/core/package.json` and `packages/quasar/package.json`.
3. In both `CHANGELOG.md` files, move the `Unreleased` entries under the new version and its date.
4. Update the versions written in `packages/core/README.md` and `packages/core/docs`, and the tarball name in
   `apps/consumer-nuxt-zen/package.json`. Then refresh the lockfiles of the two Nuxt apps:

   ```bash
   pnpm consumer-nuxt:test --update-lock
   pnpm sandbox-nuxt:test --update-lock
   ```

   `pnpm -C packages/core test:docs` finds a version that was missed.
5. Push, and wait for green CI.

## Publish

Publish `packages/core` first, then `packages/quasar`, which depends on that exact core version. Use a clean checkout of
the pushed commit, and run the command from inside the package directory:

```bash
cd packages/core
pnpm publish --tag alpha --access public --no-git-checks
```

- Never publish a tarball by its path: npm stores that path in the public metadata, home directory included.
- `pnpm -C packages/core publish …` fails with `EUSAGE`: it passes its arguments to npm wrongly.
- Use `pnpm publish`, not `npm publish`: npm would ship the Quasar package's `workspace:*` dependency as is.
- `--no-git-checks` is needed anywhere but on an up-to-date `master` branch.
- `prepublishOnly` runs each package's checks first. The core ones need the npm registry and a Playwright Chromium.

## After

Until 1.0.0, move the `latest` tag of `@osmova/design-system` to each new alpha. It has no stable version, and the first
publish pointed `latest` at the first alpha. Leave `latest` of `@osmova/quasar-design-system` on 0.x.

```bash
npm dist-tag add @osmova/design-system@1.0.0-alpha.N latest
```

Then check both packages with `npm view <package> dist-tags`, and install them in an empty app.
