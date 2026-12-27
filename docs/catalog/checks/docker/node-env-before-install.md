<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# node-env-before-install

`node-env-before-install`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/node-env-before-install.json)

NODE_ENV=production set before npm ci skips devDependencies, so the TypeScript build in the same stage fails or ships untranspiled. Set it after the build, in the runtime stage.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*ENV\s+NODE_ENV[\s=]+production\b[\s\S]*?^\s*RUN\s+[^\n]*\bnpm\s+(?:ci|install)\b(?![^\n]*(?:--omit=dev|--production|--only=prod))
```

## Refused

```
ENV NODE_ENV=production
RUN npm ci
RUN npm run build
```

## Passes

```
RUN npm ci
RUN npm run build
FROM node:24.11.0-slim
ENV NODE_ENV=production
RUN npm ci --omit=dev
```
