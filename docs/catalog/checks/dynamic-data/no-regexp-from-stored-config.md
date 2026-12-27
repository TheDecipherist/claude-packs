<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-regexp-from-stored-config

`no-regexp-from-stored-config`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/no-regexp-from-stored-config.json)

A pattern from stored config runs in the regex engine with no boundary, and a bad one hangs the process. Declare validation as checked data, compiled into the schema.

The rule it holds: [every-dynamic-surface-has-a-boundary](../../rules/dynamic-data/every-dynamic-surface-has-a-boundary.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bnew\s+RegExp\s*\(\s*[\w.]*(?:config|field|definition|setting|rule|requirements?)\w*\.[\w.]*
```

## Refused

```
const re = new RegExp(field.config.requirements, "g");
```

## Passes

```
const schema = compileField(field);
const re = new RegExp(escapeRe(term));
```
