<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-ok-branch-has-an-else

`ui-ok-branch-has-an-else`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/ui-ok-branch-has-an-else.json)

An empty screen after a failure tells the customer their data is gone, and nobody hears about it.

The rule it holds: [react-state-and-effects](../../rules/react/react-state-and-effects.md).

It reads `**/*.tsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bif\s*\(\s*\w+\.ok\s*\)\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}\s*(?!else\b)(?=[\n}])
```

## Refused

```
if (res.ok) { setData(await res.json()); }
}
```

## Passes

```
if (!res.ok) { setError('x'); return; }
setData(await res.json());
```
