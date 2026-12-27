<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-no-browser-global-at-module-scope

`client-no-browser-global-at-module-scope`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/client-no-browser-global-at-module-scope.json)

window/document/localStorage at module scope runs during the server render and throws. Read them inside effects and handlers, or behind typeof window !== 'undefined'.

The rule it holds: [client-boundaries](../../rules/web/client-boundaries.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/public/**`.

## The pattern

Flags `m`.

```
^(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:window|document|localStorage|sessionStorage|navigator)\b
```

## Refused

```
const width = window.innerWidth;
```

## Passes

```
useEffect(() => { setWidth(window.innerWidth); }, []);
```
