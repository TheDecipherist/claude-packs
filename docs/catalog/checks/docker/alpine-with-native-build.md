<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# alpine-with-native-build

`alpine-with-native-build`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/alpine-with-native-build.json)

Alpine (musl) plus native modules (bcrypt, sharp, canvas, better-sqlite3, node-gyp) means compiling in the image with build-base/python3 and prebuilt binaries that do not match. Use node:<version>-slim (Debian) instead.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*FROM\s+\S*alpine[\s\S]*?(?:node-gyp|npm\s+rebuild|apk\s+add[^\n]*\b(?:build-base|g\+\+|make|python3)\b)
```

## Refused

```
FROM node:24-alpine
RUN apk add --no-cache python3 make g++
RUN npm ci
```

## Passes

```
FROM node:24.11.0-slim
RUN npm ci
```
