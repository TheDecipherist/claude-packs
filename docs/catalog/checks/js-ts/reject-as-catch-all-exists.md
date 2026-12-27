<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# reject-as-catch-all-exists

`reject-as-catch-all-exists`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/reject-as-catch-all-exists.json)

"Already exists" as a catch-all also hides auth failures and a dead service. Check the status, then swallow only that one.

The rule it holds: [errors-never-swallowed](../../rules/js-ts/errors-never-swallowed.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags `i`.

```
catch\s*\{\s*(?://|/\*)\s*[^\n]*(?:already exist|may already|may exist)
```

## Refused

```
try { await create(); } catch {
  // Volume may already exist
}
```

## Passes

```
try { await create(); } catch (err) { if (!isConflict(err)) throw err; }
```
