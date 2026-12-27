<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# failure-is-not-empty

`failure-is-not-empty`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/failure-is-not-empty.json)

A route that answers an empty 200 when its database is down tells every client there is no data. A failure and nothing to report must never look the same.

The rule it holds: [one-error-contract](../../rules/http-api/one-error-contract.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bif\s*\(\s*!\s*(?:db|client|conn|connection|pool)\s*\)\s*(?:\{\s*)?return\s+res\.(?:json|send)\(|\bcatch\b[^{]*\{\s*(?:return\s+)?res\.json\(\s*(?:\[\s*\]|\{\s*\w+\s*:\s*\[\s*\])
```

## Refused

```
if (!db) return res.json({ comments: [], total: 0 });
try { list(); } catch (e) { return res.json([]); }
```

## Passes

```
if (!db) return res.status(503).json({ code: 'unavailable' });
```
