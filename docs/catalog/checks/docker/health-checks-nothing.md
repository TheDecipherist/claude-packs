<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# health-checks-nothing

`health-checks-nothing`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/health-checks-nothing.json)

A health check that always says ok keeps a broken service in rotation.

The rule it holds: [compose-pinned-and-closed](../../rules/docker/compose-pinned-and-closed.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
res\.json\(\{\s*status:\s*'ok',\s*service\b
```

## Refused

```
res.json({ status: 'ok', service: name });
```

## Passes

```
const ok = await pingDb();
res.json({ status: ok ? 'ok' : 'degraded', service: name });
```
