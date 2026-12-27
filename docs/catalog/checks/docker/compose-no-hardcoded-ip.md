<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-no-hardcoded-ip

`compose-no-hardcoded-ip`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-no-hardcoded-ip.json)

Container IPs change on every restart, scale and update. The service name is the identity.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags ``.

```
\b(?:10(?:\.\d{1,3}){3}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|192\.168(?:\.\d{1,3}){2})\b|\b127\.0\.0\.1:\d
```

## Refused

```
      MONGODB_URI: mongodb://10.0.1.12:27017/app
```

## Passes

```
      MONGODB_URI: mongodb://mongo:27017/app
```
