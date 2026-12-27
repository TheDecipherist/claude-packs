<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# query-cast-is-not-validation

`query-cast-is-not-validation`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/query-cast-is-not-validation.json)

A TypeScript type on a request body is a wish; only a runtime parse makes it true, and with Mongo the difference is operator injection.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\breq\.query\.\w+\s+as\s+\w+|\breq\.query\[[^\]]+\]\s+as\s+\w+
```

## Refused

```
const rule = req.query.rule as string;
```

## Passes

```
const { rule } = QuerySchema.parse(req.query);
```
