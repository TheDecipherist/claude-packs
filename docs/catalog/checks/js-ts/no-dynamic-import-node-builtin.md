<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-dynamic-import-node-builtin

`no-dynamic-import-node-builtin`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-dynamic-import-node-builtin.json)

await import('node:…') in a handler re-resolves a built-in on every call. Built-ins are static imports at the top of the file.

The rule it holds: [ts-source-stays-plain](../../rules/js-ts/ts-source-stays-plain.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*_test.*`.

## The pattern

Flags ``.

```
\bimport\s*\(\s*['\"]node:
```

## Refused

```
const { createHash } = await import('node:crypto');
```

## Passes

```
import { createHash } from 'node:crypto';
```
