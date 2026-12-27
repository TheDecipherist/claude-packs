<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-latest-base

`no-latest-base`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/no-latest-base.json)

An unpinned or :latest base image changes under you between builds. Pin the exact tag (latest-versions tells you which).

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*FROM\s+(?:--platform=\S+\s+)?(?!scratch\b)(?![\w./-]+:\S*\d)[\w./-]+(?::latest)?(?:\s+AS\s+\w+)?\s*$
```

## Refused

```
FROM node:latest
FROM node AS build
FROM --platform=linux/amd64 node:latest AS build
```

## Passes

```
FROM node:24.11.0-slim AS build
FROM scratch
```
