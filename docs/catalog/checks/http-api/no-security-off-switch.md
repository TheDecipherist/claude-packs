<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-security-off-switch

`no-security-off-switch`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/no-security-off-switch.json)

Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
process\.env\.\w*(?:BYPASS|DISABLE_\w*(?:AUTH|RATE|LIMIT|CSRF)|SKIP_\w*(?:AUTH|VERIFY)|ALLOW_ALL|INSECURE)\w*
```

## Refused

```
if (process.env.DISABLE_RATE_LIMIT === 'true') return;
```

## Passes

```
if (isTest) return;
```
