<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# lookup-over-if-chains

`lookup-over-if-chains`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/lookup-over-if-chains.json)

Three or more branches on one value (if/else if, or ifs in a row that each return) are a lookup table (JS/TS) or an object per kind (C++; an exhaustive switch over an enum class only in a hot inner loop): one place to add a case, and a missing case is a compile error. The chain hides a missing case and grows forever. A chain is in one function's body: the span stops at a line that closes a function.

The rule it holds: [lookup-over-if-chains](../../rules/base/lookup-over-if-chains.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/*.min.js`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*_test.*`.

## The pattern

Flags ``.

```
if\s*\(\s*(?![\w.]*\.length\b)([A-Za-z_][\w.]*(?:->\w+)*(?:\(\))?)\s*===?(?!=)(?!\s*(?:null|undefined|nullptr)\b)\s*[^)&|]+\)(?:(?!\n\})[\s\S]){0,600}?(?:else\s+)?if\s*\(\s*\1\s*===?(?!=)(?!\s*(?:null|undefined|nullptr)\b)\s*[^)&|]+\)(?:(?!\n\})[\s\S]){0,600}?(?:else\s+)?if\s*\(\s*\1\s*===?(?!=)(?!\s*(?:null|undefined|nullptr)\b)
```

## Refused

```
if (row.kind === 'turn') return `<div>${turn(row)}</div>`;
if (row.kind === 'system') return `<div>${note(row)}</div>`;
if (row.kind === 'bash') return detailed(row);
```

## Passes

```
const RENDER = { turn: (row) => `<div>${turn(row)}</div>`, system: (row) => `<div>${note(row)}</div>`, bash: detailed };
return (RENDER[row.kind] ?? unknownKind)(row);
switch (mode) {
    case Mode::line: return drawLine (ctx);
    case Mode::fill: return drawFill (ctx);
    case Mode::text: return drawText (ctx);
}
if (score > 90) a(); else if (score > 80) b(); else if (score > 70) c();
if (a == 1) x(); else if (b == 2) y(); else if (c == 3) z();
if (row.kind === 'turn') return t(row);
if (row.kind === 'system') return s(row);
if (x === null) return a;
if (x === undefined) return b;
if (x === '') return c;
```
