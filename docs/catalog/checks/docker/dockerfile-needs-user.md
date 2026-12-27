<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dockerfile-needs-user

`dockerfile-needs-user`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/dockerfile-needs-user.json)

A container running as root is a root shell one escape away. Add USER node (or another non-root user) before the entrypoint.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

, leaving out `**/fixtures/**`, `**/e2e/**`.

## The pattern

Flags `m`, mode `needs`.

```
^\s*(CMD|ENTRYPOINT)\s
```

## Refused

```
FROM node:24.11.0-slim
ENTRYPOINT ["node", "dist/index.js"]
```

## Passes

```
FROM node:24.11.0-slim
USER node
ENTRYPOINT ["node", "dist/index.js"]
```
