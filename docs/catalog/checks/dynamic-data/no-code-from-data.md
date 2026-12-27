<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-code-from-data

`no-code-from-data`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/no-code-from-data.json)

Text run as code turns a stored value or a request into code execution. Conditions belong in a closed language that nothing executes.

The rule it holds: [every-dynamic-surface-has-a-boundary](../../rules/dynamic-data/every-dynamic-surface-has-a-boundary.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/data/**`.

## The pattern

Flags ``.

```
\bnew\s+Function\s*\(|(?<![\w.])eval\s*\(
```

## Refused

```
const filters = new Function("return [" + req.query.filters + "];")();
```

## Passes

```
const filters = FilterTree.parse(req.body.filters);
```
