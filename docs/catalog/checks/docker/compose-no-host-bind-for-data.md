<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-no-host-bind-for-data

`compose-no-host-bind-for-data`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-no-host-bind-for-data.json)

A host-path bind mount breaks the moment the container lands on another node. App data lives in a named volume; a bind mount is for a read-only config in dev.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

, leaving out `**/*dev*`, `**/*local*`, `**/*override*`.

## The pattern

Flags `m`.

```
^\s+-\s*['\"]?(?:\.{1,2}/|/(?!var/run/docker\.sock))[^:\n]*:/[^:\n]*['\"]?\s*$
```

## Refused

```
    volumes:
      - ./data:/data/db
```

## Passes

```
    volumes:
      - mongo-data:/data/db
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
```
