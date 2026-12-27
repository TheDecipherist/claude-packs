<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# async-callback-unguarded

`async-callback-unguarded`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/async-callback-unguarded.json)

An async function passed to a timer, an event handler or forEach is never awaited: its rejection is unhandled, and since Node 15 an unhandled rejection kills the process. Wrap it in guarded(fn, log, what) from lib/guarded.ts.

The rule it holds: [await-handled-at-a-boundary](../../rules/js-ts/await-handled-at-a-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test/**`, `.claude/**`, `**/.claude/**`, `**/lib/guarded.*`.

## The pattern

Flags ``.

```
\b(setTimeout|setInterval|setImmediate|queueMicrotask|forEach|addEventListener|on|once|prependListener)\s*\(\s*(?:'[^'\n]*'\s*,\s*|\"[^\"\n]*\"\s*,\s*)?async\b
```

## Refused

```
setInterval(async () => { await sweepExpired(db); }, 60_000);
emitter.on('message', async (m) => { await handle(m); });
users.forEach(async (u) => await notify(u));
```

## Passes

```
setInterval(guarded(() => sweepExpired(db), log, 'sweep'), 60_000);
emitter.on('message', guarded(handle, log, 'message'));
await Promise.all(users.map((u) => notify(u)));
const f = async () => { await x(); };
```
