<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-overlay-not-bridge

`compose-overlay-not-bridge`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-overlay-not-bridge.json)

bridge networks are single-host; Swarm needs overlay. Write the compose file for the multi-node world from day one.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^\s+driver:\s*bridge\b
```

## Refused

```
networks:
  app:
    driver: bridge
```

## Passes

```
networks:
  app:
    driver: overlay
    attachable: true
```
