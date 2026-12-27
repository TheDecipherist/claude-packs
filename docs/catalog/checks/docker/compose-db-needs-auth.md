<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-db-needs-auth

`compose-db-needs-auth`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-db-needs-auth.json)

A database with no auth belongs to every container on its network.

The rule it holds: [compose-pinned-and-closed](../../rules/docker/compose-pinned-and-closed.md).

It reads `**/*compose*.yml`, `**/*compose*.yaml`.

## The pattern

Flags ``.

```
--bind_ip_all(?![\s\S]*--auth)
```

## Refused

```
command: ["--replSet", "rs0", "--bind_ip_all"]
```

## Passes

```
command: ["--replSet", "rs0", "--bind_ip_all", "--auth", "--keyFile", "/run/secrets/k"]
```
