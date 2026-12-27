<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# switch-is-a-table

`switch-is-a-table`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/switch-is-a-table.json)

A switch with three or more cases on a kind is the if-chain in another costume: every new kind edits it. In JS/TS a Record<Kind, handler> is a compile error when a kind is missing.

The rule it holds: [lookup-over-if-chains](../../rules/base/lookup-over-if-chains.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bswitch\s*\([^)]*\)\s*\{\s*(?:case\b[^:\n]*:\s*(?:return\b[^;\n]*;|[\w.]+\s*=[^;\n]*;\s*break;)\s*){3,}
```

## Refused

```
switch (def.type) {
  case 'string': return s();
  case 'number': return n();
  case 'boolean': return b();
}
```

## Passes

```
const CONVERTERS = { string: s, number: n, boolean: b } satisfies Record<ZodType, Converter>;
return CONVERTERS[def.type](def);
```
