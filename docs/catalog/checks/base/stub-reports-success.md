<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stub-reports-success

`stub-reports-success`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/stub-reports-success.json)

A control that reports success and does nothing is worse than none, because the team stops looking.

The rule it holds: [a-control-is-seen-to-fire](../../rules/base/a-control-is-seen-to-fire.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.py`, `**/*.go`, `**/*.cpp`, `**/*.h`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags `i`.

```
(?://|\*)\s*(?:for now|stub|placeholder|would (?:decrypt|connect|send|call))[^\n]*(?:\n[^\n]*){0,2}?\b(?:success:\s*true|return\s+true|connected:\s*true|ok:\s*true)
```

## Refused

```
// For now, return success
res.json({ success: true, data: { connected: true } });
```

## Passes

```
await probe(uri);
res.json({ success: true, data: { connected: true } });
```
