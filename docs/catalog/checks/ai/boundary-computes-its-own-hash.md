<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# boundary-computes-its-own-hash

`boundary-computes-its-own-hash`, a lesson check of the `ai` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ai/checks/boundary-computes-its-own-hash.json)

wrapForPlanner(x, sha256Hex(x), from) at five call sites is the hash computed by the caller, which one day disagrees with the text. The helper hashes what it wraps.

The rule it holds: [ai-input-sha-boundary](../../rules/ai/ai-input-sha-boundary.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/boundary.*`.

## The pattern

Flags ``.

```
\bwrap\w*\(\s*([\w.]+)\s*,\s*sha256\w*\(\s*\1\s*\)
```

## Refused

```
wrapForPlanner(text, sha256Hex(text), 'activity')
```

## Passes

```
wrapBoundary(text, 'activity')
```
