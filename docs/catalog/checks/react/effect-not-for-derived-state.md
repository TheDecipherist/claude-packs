<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# effect-not-for-derived-state

`effect-not-for-derived-state`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/effect-not-for-derived-state.json)

The screen shows data for the filter the user left, with no sign that it is wrong.

The rule it holds: [react-state-and-effects](../../rules/react/react-state-and-effects.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
useEffect\(\s*\(\)\s*=>\s*\{?\s*set[A-Z]\w*\([^;\n]*\)\s*;?\s*\}?\s*,\s*\[[^\]]+\]\s*\)
```

## Refused

```
useEffect(() => { setPage(1); }, [filter]);
```

## Passes

```
const onFilter = (f) => { setFilter(f); setPage(1); };
```
