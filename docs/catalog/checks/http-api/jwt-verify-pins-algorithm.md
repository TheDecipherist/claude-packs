<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# jwt-verify-pins-algorithm

`jwt-verify-pins-algorithm`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/jwt-verify-pins-algorithm.json)

A token verified with no pinned algorithm lets the token choose how it is checked.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bjwt\.verify\(\s*[^,()]+(?:\(\))?\s*,\s*[^,()]+(?:\(\))?\s*\)
```

## Refused

```
jwt.verify(token, getSecret())
```

## Passes

```
jwt.verify(token, getSecret(), { algorithms: ['HS256'] })
```
