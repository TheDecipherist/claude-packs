<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# copy-needs-chown-with-user

`copy-needs-chown-with-user`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/copy-needs-chown-with-user.json)

Files copied as root are unwritable by the USER the app runs as; the first write to a cache or temp dir fails with EACCES. COPY --chown=node:node when USER is set.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`, mode `needs`.

```
^\s*USER\s+(?!root\b)\S+
```

## Refused

```
COPY --from=build /app/dist ./dist
USER node
```

## Passes

```
COPY --chown=node:node --from=build /app/dist ./dist
USER node
```
