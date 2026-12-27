<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tmp-path-predictable

`tmp-path-predictable`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/tmp-path-predictable.json)

A fixed path in /tmp can be planted or read by another user.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
['"`]/tmp/[\w.${}-]+
```

## Refused

```
const keyFile = `/tmp/swk-${id}-key.pem`;
```

## Passes

```
const dir = await mkdtemp(join(tmpdir(), 'swk-'));
const keyFile = join(dir, 'key.pem');
```
