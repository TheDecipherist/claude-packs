<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-swallowed-errors

`no-swallowed-errors`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-swallowed-errors.json)

An empty catch or a .catch that returns nothing hides the failure: the work silently didn't happen and nobody is told. Handle it, rethrow with context, or let the boundary catch it.

The rule it holds: [errors-never-swallowed](../../rules/js-ts/errors-never-swallowed.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
catch\s*(?:\([^)]*\))?\s*\{\s*\}|\.catch\s*\(\s*(?:\(\s*[\w$]*\s*\)|[\w$]+)?\s*=>\s*(?:\{\s*\}|\(\s*\{\s*\}\s*\)|\[\s*\]|null|undefined|void\s+0)\s*\)|\.catch\s*\(\s*(?:noop|_\.noop)\s*\)
```

## Refused

```
try { await save(x); } catch {}
await send(m).catch(() => {});
const v = await get(k).catch(() => null);
const v = await get(k).catch(() => ({}));
```

## Passes

```
try { await save(x); } catch (err: unknown) { throw new Error('save failed', { cause: err }); }
await send(m).catch((err: unknown) => log.warn({ err }, 'send failed'));
```
