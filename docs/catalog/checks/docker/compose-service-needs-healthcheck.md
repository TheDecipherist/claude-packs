<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-service-needs-healthcheck

`compose-service-needs-healthcheck`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-service-needs-healthcheck.json)

This service has no healthcheck: it is 'healthy' while serving errors, and rolling update, rollback and restart_policy have nothing to decide on.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^  [\w.-]+:[ \t]*\n(?:(?:    (?!healthcheck:)[^\n]*|[ \t]*)(?:\n|(?![\s\S])))*?    (?:image|build):[^\n]*(?:\n|(?![\s\S]))(?:(?:    (?!healthcheck:)[^\n]*|[ \t]*)(?:\n|(?![\s\S])))*(?=^  \S|(?![\s\S]))
```

## Refused

```
services:
  mongo:
    image: mongo:8.2.3
    healthcheck:
      test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
  api:
    image: registry/api:1.2.3
    init: true
```

## Passes

```
services:
  api:
    image: registry/api:1.2.3
    init: true
    healthcheck:
      test: ["CMD", "node", "dist/healthcheck.js"]
      start_period: 20s
```
