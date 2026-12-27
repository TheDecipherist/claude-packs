<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-regexp-from-input

`no-regexp-from-input`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/no-regexp-from-input.json)

new RegExp(input) is ReDoS and pattern injection. Escape with a helper, or anchor and length-cap the input before it becomes a pattern.

The rule it holds: [credentials-and-input](../../rules/fastify/credentials-and-input.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bnew\s+RegExp\s*\(\s*(?!['\"`/])(?!escapeRegExp|escapeRegex|escapeRe)\w
```

## Refused

```
const re = new RegExp(query.q);
```

## Passes

```
const re = new RegExp(escapeRegExp(query.q));
const fixed = new RegExp('^[a-z]+$');
```
