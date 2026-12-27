<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# integrity-check-optional

`integrity-check-optional`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/integrity-check-optional.json)

An optional check is no check, and this one guards root on customers' hosts.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bif\s*\(\s*expected\w*\s*&&\s*\w+\s*!==\s*expected
```

## Refused

```
if (expectedSha256 && actual !== expectedSha256) return fail();
```

## Passes

```
if (!expectedSha256 || actual !== expectedSha256) return fail();
```
