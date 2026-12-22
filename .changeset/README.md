# Changesets

Run `pnpm changeset` to describe a change, then `pnpm changeset version` to release it. The workspace is in `alpha` pre mode (`pre.json`), so versions are `1.0.0-alpha.N`.

## Publishing

Publish `packages/core` first, then `packages/quasar`, which depends on that exact core version. Use a clean checkout of
the pushed commit with green CI, and run the command from inside the package directory:

```bash
cd packages/core
pnpm publish --tag alpha --access public --no-git-checks
```

- `pnpm -C packages/core publish …` fails with `EUSAGE`: it passes its arguments to npm wrongly.
- Use `pnpm publish`, not `npm publish`: npm would ship the Quasar package's `workspace:*` dependency as is.
- `--no-git-checks` is needed anywhere but on an up-to-date `master` branch.
- The first publish of a new package also points `latest` at it, whatever `--tag` says. Check with `npm view <package> dist-tags`.
