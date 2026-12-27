<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# copy-source-before-deps

`copy-source-before-deps`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/copy-source-before-deps.json)

COPY . . before the package-file copy means a one-line code change reinstalls every dependency. Copy package.json + lockfile, install, then copy source.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*COPY\s+(?:--\S+\s+)*\.\/?\s+\.\/?\s*$[\s\S]*?^\s*(?:COPY\s+[^\n]*package|RUN\s+[^\n]*npm\s+ci)
```

## Refused

```
COPY . .
RUN npm ci
```

## Passes

```
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
```
