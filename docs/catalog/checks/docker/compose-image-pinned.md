<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-image-pinned

`compose-image-pinned`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-image-pinned.json)

A floating tag changes under a restart.

The rule it holds: [compose-pinned-and-closed](../../rules/docker/compose-pinned-and-closed.md).

It reads `**/*compose*.yml`, `**/*compose*.yaml`.

## The pattern

Flags `m`.

```
^\s*image:\s*(?:\S+:latest|[\w./-]+(?::\d+)?)\s*$
```

## Refused

```
    image: mongo:8
```

## Passes

```
    image: mongo:8.0.4
```
