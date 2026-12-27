<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-cast-escape-hatches

`no-cast-escape-hatches`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-cast-escape-hatches.json)

`as never` and `as unknown as T` switch the type checker off at exactly the place that needed it (a Mongo filter, a tool argument). Type the helper (Filter<T>, OptionalUnlessRequiredId<T>) instead.

The rule it holds: [no-unsafe-assertions](../../rules/js-ts/no-unsafe-assertions.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bas\s+never\b|\bas\s+unknown\s+as\b
```

## Refused

```
await col.updateOne(filter as never, update as never);
const s = x as unknown as Source[];
```

## Passes

```
await col.updateOne(filter, update);
```
