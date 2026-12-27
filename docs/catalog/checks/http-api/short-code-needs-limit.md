<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# short-code-needs-limit

`short-code-needs-limit`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/short-code-needs-limit.json)

A six-digit code with no per-account attempt limit is an open door.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
randomInt\(\s*\d[\d_]*\s*,\s*\d[\d_]*\s*\)\.toString\(\)
```

## Refused

```
const code = randomInt(100_000, 1_000_000).toString();
```

## Passes

```
const code = randomBytes(32).toString('base64url');
```
