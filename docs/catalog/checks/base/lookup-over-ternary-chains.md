<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# lookup-over-ternary-chains

`lookup-over-ternary-chains`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/lookup-over-ternary-chains.json)

A ternary chain is a lookup table written as control flow: adding a kind means finding every chain, and the compiler checks none of them.

The rule it holds: [lookup-over-if-chains](../../rules/base/lookup-over-if-chains.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/*.min.js`.

## The pattern

Flags ``.

```
\?(?:[^?:;,()\n]|::|\((?:[^()\n]|\([^()\n]*\))*\))*:(?:[^?:;,()\n]|::|\((?:[^()\n]|\([^()\n]*\))*\))*\?(?:[^?:;,()\n]|::|\((?:[^()\n]|\([^()\n]*\))*\))*:(?:[^?:;,()\n]|::|\((?:[^()\n]|\([^()\n]*\))*\))*\?
```

## Refused

```
const char* n = s == a ? "A" : s == b ? "B" : s == c ? "C" : "D";
```

## Passes

```
const auto f = g ? h : i ? j : k;
print (a ? "x" : "y", b ? "x" : "y", c ? "x" : "y");
```
