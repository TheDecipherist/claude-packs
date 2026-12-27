<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# err-text-stays-server-side

`err-text-stays-server-side`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/err-text-stays-server-side.json)

Driver and stack text tells an attacker what is behind the API.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/routes/**/*.ts`, `**/routes/**/*.js`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:error|message|detail|details)\s*:\s*(?:(?:err|error|e)\s+instanceof\s+Error\s*\?\s*)?\(?(?:err|error|e)(?:\s+as\s+Error\))?\.message\b
```

## Refused

```
return json({ error: 'x', detail: error instanceof Error ? error.message : String(error) });
```

## Passes

```
return json({ error: 'x' });
```
