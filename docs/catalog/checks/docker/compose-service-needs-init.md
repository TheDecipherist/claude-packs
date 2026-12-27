<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-service-needs-init

`compose-service-needs-init`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-service-needs-init.json)

This service has no `init: true`: the app is PID 1 with no signal forwarding or zombie reaping, so docker stop waits 10 s then SIGKILLs it mid-request. Every service gets init: true.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^  [\w.-]+:[ \t]*\n(?:(?:    (?!init:\s*true\b)[^\n]*|[ \t]*)(?:\n|(?![\s\S])))*?    (?:image|build):[^\n]*(?:\n|(?![\s\S]))(?:(?:    (?!init:\s*true\b)[^\n]*|[ \t]*)(?:\n|(?![\s\S])))*(?=^  \S|(?![\s\S]))
```

## Refused

```
services:
  mongo:
    image: mongo:8.2.3
    init: true
  api:
    image: registry/api:1.2.3
    ports: ['3000']
```

## Passes

```
services:
  mongo:
    image: mongo:8.2.3
    init: true
  api:
    image: registry/api:1.2.3
    init: true
    stop_grace_period: 15s
    healthcheck:
      test: ["CMD", "true"]
```
