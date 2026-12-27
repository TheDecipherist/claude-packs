<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-no-swarm-ignored-keys

`compose-no-swarm-ignored-keys`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-no-swarm-ignored-keys.json)

docker stack deploy silently ignores restart, container_name, depends_on, links and network_mode. Use deploy.restart_policy, service names, and retry-with-backoff in the app.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^\s{2,}(restart|container_name|depends_on|links|network_mode|ipv4_address):
```

## Refused

```
  api:
    restart: always
    depends_on: [mongo]
```

## Passes

```
  api:
    deploy:
      restart_policy:
        condition: on-failure
        max_attempts: 3
        window: 120s
```
