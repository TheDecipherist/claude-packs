<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# npm-ci-not-install

`npm-ci-not-install`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/npm-ci-not-install.json)

npm install can rewrite the lockfile and resolve different versions per build. npm ci installs exactly the lockfile or fails.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*RUN\s+[^\n]*\bnpm\s+(?:install|i)\b(?![^\n]*-g\b)
```

## Refused

```
RUN npm install --production
```

## Passes

```
RUN npm ci --omit=dev
RUN npm install -g pnpm
```
