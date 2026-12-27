<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# draft-on-the-server

`draft-on-the-server`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/draft-on-the-server.json)

A draft in localStorage is a second truth on one device. Keep it on the server, per user, so it follows them.

The rule it holds: [saves-are-patches](../../rules/dynamic-data/saves-are-patches.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags `i`.

```
\b(?:localStorage|sessionStorage)\.setItem\([^)\n]*(?:draft|unsaved|autosave|filters?)\b
```

## Refused

```
localStorage.setItem('draft:' + id, JSON.stringify(doc));
```

## Passes

```
await saveDraft(id, patch);
sessionStorage.setItem('tab', tab);
```
