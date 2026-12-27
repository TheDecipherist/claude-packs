<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# guard-does-its-job

`guard-does-its-job`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/guard-does-its-job.json)

A guard whose first line returns true lets everything through, with the real check left dead below it.

The rule it holds: [rules-live-in-the-engine](../../rules/dynamic-data/rules-live-in-the-engine.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:function\s+|(?:const|let)\s+)(?:check|can|allow|verify|authori[sz]e|validate|has[A-Z]|is[A-Z])\w*\s*(?:=\s*(?:async\s*)?)?\([^)]*\)[^{;]*\{\s*return\s+true\s*;
```

## Refused

```
function checkCollection(name) {
  return true;
  if (!ALLOWED.includes(name)) throw new Error(name);
}
```

## Passes

```
function checkCollection(name) {
  if (!ALLOWED.includes(name)) throw new Error(name);
  return true;
}
```
