<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-nested-ternary

`no-nested-ternary`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-nested-ternary.json)

A ternary inside a ternary is an if-chain in one line. Use a lookup table (lookup-over-if-chains) or a small function.

The rule it holds: [lookup-over-if-chains](../../rules/base/lookup-over-if-chains.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
\s\?\s[^:;\n]*\s\?\s[^:;\n]*\s:\s|\s\?\s[^:;\n{}(),]*\s:\s[^?;\n{}(),]*\s\?\s
```

## Refused

```
const label = w.status === 'ok' ? (w.fresh ? 'live' : 'stale') : 'dead';
const y = a ? b : c ? d : e;
```

## Passes

```
const label = LABELS[w.status];
const v = a?.b ?? c ? d : e;
const RE = /expect\(\s*([^()]+(?:\([^()]*\))?)\s*\)/;
const s = `${a ? 'x' : ''} ${b ? 'y' : ''}`;
```
