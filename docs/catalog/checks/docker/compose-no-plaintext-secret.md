<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compose-no-plaintext-secret

`compose-no-plaintext-secret`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/compose-no-plaintext-secret.json)

A password, token or key as a literal in compose `environment:` is readable in the file, in `docker inspect` and in the repo. Use ${VAR} substitution, env_file, or Docker secrets.

The rule it holds: [compose-swarm-safe](../../rules/docker/compose-swarm-safe.md).

## The pattern

Flags `m`.

```
^\s+-?\s*[A-Z0-9_]*(?:PASSWORD|PASSWD|SECRET|API_?KEY|TOKEN|PRIVATE_KEY|ACCESS_KEY|MONGODB_URI)[A-Z0-9_]*\s*[:=]\s*(?!\$\{?\w)(?!['\"]?\$)['\"]?[^\s'\"$][^\n]*
```

## Refused

```
      MONGO_INITDB_ROOT_PASSWORD: hunter2
      - API_TOKEN=abc123
```

## Passes

```
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_ROOT_PASSWORD}
      - API_TOKEN=${API_TOKEN:?set it}
    secrets: [mongo_root_password]
```
