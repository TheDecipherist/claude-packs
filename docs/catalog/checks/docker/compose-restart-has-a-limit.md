<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-restart-has-a-limit

`compose-restart-has-a-limit`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-restart-has-a-limit.json)

This restart_policy has no max_attempts, and Docker's default is unlimited retries: a service that is truly broken restarts forever, fills the logs and hides the fault. Set max_attempts with a window long enough to cover the start, so it gives up and shows as failed.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^([ \t]+)restart_policy:[ \t]*(?:\{(?![^}\n]*(?:max_attempts|condition:[ \t]*none\b))[^}\n]*\}|(?:#[^\n]*)?\n(?:(?!\1[ \t]+(?:max_attempts:|condition:[ \t]*none\b))\1[ \t]+[^\n]*(?:\n|(?![\s\S])))*(?!\1[ \t]))
```

## Refused

```
  api:
    deploy:
      restart_policy:
        condition: on-failure
        delay: 5s
      replicas: 2
```

## Passes

```
  api:
    deploy:
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
        window: 120s
      replicas: 2
  job:
    deploy:
      restart_policy:
        condition: none
  web:
    deploy:
      restart_policy: { condition: on-failure, max_attempts: 3, window: 120s }
```
