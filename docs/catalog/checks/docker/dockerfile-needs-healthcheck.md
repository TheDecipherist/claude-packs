<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dockerfile-needs-healthcheck

`dockerfile-needs-healthcheck`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/dockerfile-needs-healthcheck.json)

Without a HEALTHCHECK, rolling updates and rollback have nothing to decide on and a dead service stays in rotation.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`, mode `needs`.

```
^\s*(CMD|ENTRYPOINT)\s
```

## Refused

```
FROM node:24.11.0-slim
USER node
CMD ["node", "dist/index.js"]
```

## Passes

```
FROM node:24.11.0-slim
HEALTHCHECK --interval=30s CMD node dist/healthcheck.js
USER node
CMD ["node", "dist/index.js"]
```
