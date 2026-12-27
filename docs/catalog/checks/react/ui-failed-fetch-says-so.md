<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-failed-fetch-says-so

`ui-failed-fetch-says-so`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/ui-failed-fetch-says-so.json)

An empty screen after a failure tells the customer their data is gone, and nobody hears about it.

The rule it holds: [react-state-and-effects](../../rules/react/react-state-and-effects.md).

It reads `**/*.tsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
catch\s*(?:\(\s*\w*\s*\))?\s*\{\s*console\.\w+\([^;{}]*\);?\s*\}
```

## Refused

```
try { await load(); } catch (e) { console.error(e); }
```

## Passes

```
try { await load(); } catch (e) { setError(message(e)); }
```
